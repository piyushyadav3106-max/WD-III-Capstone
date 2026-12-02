import Loan from '../models/Loan.js';
import Book from '../models/Book.js';
import User from '../models/User.js';
import { ApiError, success } from '../utils/api.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertObjectId, parsePagination, paginationMeta } from '../utils/pagination.js';
import { acquireLock } from '../utils/lock.js';
import { serializeLoan } from '../utils/loan.js';
import { getSettings } from '../services/settingsService.js';
import { logActivity } from '../services/activityService.js';
import { notify } from '../services/notificationService.js';

const DAY = 86_400_000;
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listLoans = asyncHandler(async (req, res) => {
  const { page, limit, skip, sortBy, order } = parsePagination(req.query);
  const filter = {};
  if (req.user.role === 'member') filter.user = req.user._id;
  else if (req.query.userId) filter.user = assertObjectId(req.query.userId, 'userId');
  if (req.query.bookId) filter.book = assertObjectId(req.query.bookId, 'bookId');

  const status = String(req.query.status || '');
  if (status === 'overdue') {
    filter.status = 'active';
    filter.dueDate = { $lt: new Date() };
  } else if (status === 'active' || status === 'returned') {
    filter.status = status;
  }
  const q = String(req.query.q || '').trim();
  if (q) {
    filter.$or = [
      { bookTitle: { $regex: escapeRegex(q), $options: 'i' } },
      { userName: { $regex: escapeRegex(q), $options: 'i' } },
    ];
  }
  if (req.query.from || req.query.to) {
    const from = req.query.from ? new Date(req.query.from) : null;
    const to = req.query.to ? new Date(req.query.to) : null;
    if ((from && Number.isNaN(from.getTime())) || (to && Number.isNaN(to.getTime()))) {
      throw new ApiError(400, 'from and to must be valid dates', [{ field: 'from', message: 'Invalid date' }]);
    }
    filter.issuedAt = { ...(filter.issuedAt || {}), ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) };
  }

  const [loans, total] = await Promise.all([
    Loan.find(filter)
      .populate('book', 'title isbn coverColor shelf')
      .populate('user', 'name email')
      .sort({ [sortBy]: order })
      .skip(skip)
      .limit(limit),
    Loan.countDocuments(filter),
  ]);
  return success(res, {
    message: 'Loans retrieved',
    data: { loans: loans.map(serializeLoan) },
    meta: paginationMeta(page, limit, total),
  });
});

export const getLoan = asyncHandler(async (req, res) => {
  const loan = await Loan.findById(req.params.id).populate('book', 'title isbn coverColor').populate('user', 'name email');
  if (!loan) throw new ApiError(404, 'Loan not found');
  if (req.user.role === 'member' && loan.user._id.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only view your own loans');
  }
  return success(res, { message: 'Loan retrieved', data: { loan: serializeLoan(loan) } });
});

export const borrow = asyncHandler(async (req, res) => {
  const settings = await getSettings();
  const targetId = req.user.role === 'member' ? req.user._id : (req.body.userId || req.user._id);
  // Serialise checks and writes for this member so concurrent requests cannot
  // bypass the borrow limit or the duplicate-active-loan rule.
  const release = await acquireLock(`borrow:${targetId.toString()}`);
  let loan;
  let book;
  let target;
  try {
    target = await User.findById(targetId);
    if (!target) throw new ApiError(404, 'Member not found');
    if (!target.isActive) throw new ApiError(400, 'This member account is inactive');
    if (req.user.role !== 'member' && target.role !== 'member') {
      throw new ApiError(400, 'Loans can only be issued to member accounts');
    }

    book = await Book.findById(req.body.bookId);
    if (!book) throw new ApiError(404, 'Book not found');

    const [activeCount, duplicate] = await Promise.all([
      Loan.countDocuments({ user: target._id, status: 'active' }),
      Loan.findOne({ user: target._id, book: book._id, status: 'active' }),
    ]);
    if (activeCount >= settings.maxBooksPerMember) {
      throw new ApiError(409, `${target.name} has reached the limit of ${settings.maxBooksPerMember} borrowed books`);
    }
    if (duplicate) throw new ApiError(409, 'This book is already on loan to this member');

    // Atomic conditional decrement prevents two simultaneous borrows taking the last copy.
    const updatedBook = await Book.findOneAndUpdate(
      { _id: book._id, copiesAvailable: { $gt: 0 } },
      { $inc: { copiesAvailable: -1 } },
      { new: true },
    );
    if (!updatedBook) throw new ApiError(409, 'No copies are currently available');

    try {
      loan = await Loan.create({
        user: target._id,
        userName: target.name,
        book: book._id,
        bookTitle: book.title,
        dueDate: new Date(Date.now() + settings.loanPeriodDays * DAY),
        issuedBy: req.user.role === 'member' ? null : req.user._id,
        notes: req.body.notes || '',
      });
    } catch (error) {
      await Book.updateOne({ _id: book._id }, { $inc: { copiesAvailable: 1 } });
      if (error.code === 11000) throw new ApiError(409, 'This book is already on loan to this member');
      throw error;
    }
  } finally {
    release();
  }

  await notify(target._id, {
    title: 'Book borrowed',
    message: `"${book.title}" is due back on ${new Date(loan.dueDate).toLocaleDateString()}.`,
    type: 'loan',
    link: '/app/loans',
  });
  await logActivity({
    actor: req.user._id, actorName: req.user.name, action: 'BOOK_BORROWED', entity: 'Loan', entityId: loan._id,
    description: `${target.name} borrowed "${book.title}"`,
  });
  return success(res, { status: 201, message: 'Book borrowed successfully', data: { loan: serializeLoan(loan) } });
});

export const returnLoan = asyncHandler(async (req, res) => {
  const settings = await getSettings();
  const existing = await Loan.findById(req.params.id);
  if (!existing) throw new ApiError(404, 'Loan not found');

  const now = new Date();
  const overdueDays = existing.dueDate < now ? Math.ceil((now - new Date(existing.dueDate)) / DAY) : 0;
  const fine = Number((overdueDays * settings.finePerDay).toFixed(2));

  const changes = {
    status: 'returned',
    returnedAt: now,
    returnedBy: req.user._id,
    fineAmount: fine,
  };
  if (req.body?.notes) changes.notes = `${existing.notes || ''} Return note: ${req.body.notes}`.slice(0, 300);

  // Only one concurrent request can move this loan from active to returned.
  const loan = await Loan.findOneAndUpdate(
    { _id: existing._id, status: 'active' },
    { $set: changes },
    { new: true },
  );
  if (!loan) throw new ApiError(400, 'This book has already been returned');

  // Derive availability from active loans so retries or concurrent returns can
  // never increment copies past copiesTotal.
  const [bookDoc, activeLoans] = await Promise.all([
    Book.findById(loan.book),
    Loan.countDocuments({ book: loan.book, status: 'active' }),
  ]);
  if (bookDoc) {
    await Book.updateOne(
      { _id: loan.book },
      { $set: { copiesAvailable: Math.max(0, bookDoc.copiesTotal - activeLoans) } },
    );
  }

  await notify(loan.user, {
    title: fine > 0 ? 'Book returned with a fine' : 'Book returned',
    message: fine > 0
      ? `"${loan.bookTitle}" was returned ${overdueDays} day(s) late. Fine: ${fine.toFixed(2)}.`
      : `Thank you for returning "${loan.bookTitle}" on time.`,
    type: 'return',
    link: '/app/loans',
  });
  await logActivity({
    actor: req.user._id, actorName: req.user.name, action: 'BOOK_RETURNED', entity: 'Loan', entityId: loan._id,
    description: `Returned "${loan.bookTitle}" (fine ${fine.toFixed(2)})`,
  });
  return success(res, { message: 'Book returned successfully', data: { loan: serializeLoan(loan) } });
});

export const renewLoan = asyncHandler(async (req, res) => {
  const settings = await getSettings();
  const loan = await Loan.findById(req.params.id);
  if (!loan) throw new ApiError(404, 'Loan not found');
  if (req.user.role === 'member' && loan.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only renew your own loans');
  }
  if (loan.status !== 'active') throw new ApiError(400, 'Only active loans can be renewed');
  if (loan.dueDate < new Date()) throw new ApiError(409, 'Overdue loans cannot be renewed');
  if (loan.renewals >= settings.maxRenewals) {
    throw new ApiError(409, `The maximum number of renewals (${settings.maxRenewals}) has been reached`);
  }

  const base = loan.dueDate > new Date() ? new Date(loan.dueDate) : new Date();
  loan.dueDate = new Date(base.getTime() + settings.loanPeriodDays * DAY);
  loan.renewals += 1;
  await loan.save();
  await notify(loan.user, {
    title: 'Loan renewed',
    message: `"${loan.bookTitle}" is now due on ${loan.dueDate.toLocaleDateString()}.`,
    type: 'loan',
    link: '/app/loans',
  });
  await logActivity({
    actor: req.user._id, actorName: req.user.name, action: 'LOAN_RENEWED', entity: 'Loan', entityId: loan._id,
    description: `Renewed "${loan.bookTitle}" (renewal ${loan.renewals})`,
  });
  return success(res, { message: 'Loan renewed successfully', data: { loan: serializeLoan(loan) } });
});
