import Book from '../models/Book.js';
import Category from '../models/Category.js';
import Loan from '../models/Loan.js';
import { ApiError, success } from '../utils/api.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertObjectId, parsePagination, paginationMeta } from '../utils/pagination.js';
import { serializeLoan } from '../utils/loan.js';
import { logActivity } from '../services/activityService.js';

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listBooks = asyncHandler(async (req, res) => {
  const { page, limit, skip, sortBy, order } = parsePagination(req.query, 12);
  const filter = {};
  const q = String(req.query.q || '').trim();
  if (q) {
    filter.$or = ['title', 'author', 'isbn', 'description'].map((field) => ({
      [field]: { $regex: escapeRegex(q), $options: 'i' },
    }));
  }
  if (req.query.category) filter.category = assertObjectId(req.query.category, 'category');
  if (req.query.author) filter.author = { $regex: escapeRegex(req.query.author), $options: 'i' };
  if (req.query.available === 'true') filter.copiesAvailable = { $gt: 0 };
  if (req.query.available === 'false') filter.copiesAvailable = 0;
  for (const field of ['minYear', 'maxYear']) {
    if (req.query[field] === undefined) continue;
    const year = Number(req.query[field]);
    if (!Number.isInteger(year) || year < 1450 || year > 2100) {
      throw new ApiError(400, `${field} must be a year between 1450 and 2100`, [{ field, message: 'Invalid year' }]);
    }
    const operator = field === 'minYear' ? '$gte' : '$lte';
    filter.publishedYear = { ...(filter.publishedYear || {}), [operator]: year };
  }

  const [books, total] = await Promise.all([
    Book.find(filter)
      .populate('category', 'name color')
      .sort({ [sortBy]: order })
      .skip(skip)
      .limit(limit)
      .lean(),
    Book.countDocuments(filter),
  ]);
  return success(res, { message: 'Books retrieved', data: { books }, meta: paginationMeta(page, limit, total) });
});

export const getBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id).populate('category', 'name color').populate('addedBy', 'name').lean();
  if (!book) throw new ApiError(404, 'Book not found');
  const [activeLoans, totalLoans] = await Promise.all([
    Loan.countDocuments({ book: book._id, status: 'active' }),
    Loan.countDocuments({ book: book._id }),
  ]);
  return success(res, {
    message: 'Book retrieved',
    data: { book, stats: { activeLoans, totalLoans } },
  });
});

export const createBook = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.body.category);
  if (!category) throw new ApiError(400, 'Selected category does not exist', [{ field: 'category', message: 'Invalid category' }]);
  const book = await Book.create({
    ...req.body,
    copiesAvailable: req.body.copiesTotal,
    addedBy: req.user._id,
  });
  await logActivity({
    actor: req.user._id, actorName: req.user.name, action: 'BOOK_CREATED', entity: 'Book', entityId: book._id,
    description: `Added "${book.title}" to the catalog`,
  });
  return success(res, { status: 201, message: 'Book added to the catalog', data: { book } });
});

export const updateBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) throw new ApiError(404, 'Book not found');
  if (req.body.category) {
    const category = await Category.findById(req.body.category);
    if (!category) throw new ApiError(400, 'Selected category does not exist', [{ field: 'category', message: 'Invalid category' }]);
  }

  const previousTotal = book.copiesTotal;
  for (const field of ['title', 'author', 'isbn', 'category', 'description', 'publisher', 'publishedYear', 'shelf', 'coverColor']) {
    if (req.body[field] !== undefined) book[field] = req.body[field];
  }
  if (req.body.copiesTotal !== undefined) book.copiesTotal = req.body.copiesTotal;

  const activeLoans = await Loan.countDocuments({ book: book._id, status: 'active' });
  if (book.copiesTotal < activeLoans) {
    throw new ApiError(409, `Cannot reduce copies below ${activeLoans} currently on loan`);
  }
  book.copiesAvailable = book.copiesTotal - activeLoans;
  await book.save();
  await logActivity({
    actor: req.user._id, actorName: req.user.name, action: 'BOOK_UPDATED', entity: 'Book', entityId: book._id,
    description: `Updated "${book.title}" (copies ${previousTotal} -> ${book.copiesTotal})`,
  });
  return success(res, { message: 'Book updated', data: { book } });
});

export const deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) throw new ApiError(404, 'Book not found');
  const activeLoans = await Loan.countDocuments({ book: book._id, status: 'active' });
  if (activeLoans) throw new ApiError(409, 'This book has active loans and cannot be deleted');
  await book.deleteOne();
  await logActivity({
    actor: req.user._id, actorName: req.user.name, action: 'BOOK_DELETED', entity: 'Book', entityId: book._id,
    description: `Removed "${book.title}" from the catalog`,
  });
  return success(res, { message: 'Book deleted' });
});

export const getBookLoans = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) throw new ApiError(404, 'Book not found');
  const { page, limit, skip, sortBy, order } = parsePagination(req.query);
  const filter = { book: book._id };
  if (req.query.status === 'active') filter.status = 'active';
  if (req.query.status === 'returned') filter.status = 'returned';
  const [loans, total] = await Promise.all([
    Loan.find(filter).populate('user', 'name email').sort({ [sortBy]: order }).skip(skip).limit(limit).lean(),
    Loan.countDocuments(filter),
  ]);
  return success(res, { message: 'Loan history retrieved', data: { loans: loans.map(serializeLoan) }, meta: paginationMeta(page, limit, total) });
});
