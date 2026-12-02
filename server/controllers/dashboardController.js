import Book from '../models/Book.js';
import User from '../models/User.js';
import Loan from '../models/Loan.js';
import Category from '../models/Category.js';
import Notification from '../models/Notification.js';
import ActivityLog from '../models/ActivityLog.js';
import { success } from '../utils/api.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { serializeLoan } from '../utils/loan.js';
import { getSettings } from '../services/settingsService.js';

const DAY = 86_400_000;

function lastSevenDays(loans) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const buckets = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getTime() - (6 - index) * DAY);
    return { date: date.toISOString().slice(0, 10), count: 0 };
  });
  for (const loan of loans) {
    const key = new Date(loan.issuedAt).toISOString().slice(0, 10);
    const bucket = buckets.find((item) => item.date === key);
    if (bucket) bucket.count += 1;
  }
  return buckets;
}

export const getDashboard = asyncHandler(async (req, res) => {
  const settings = await getSettings();
  const isStaff = req.user.role !== 'member';
  const unreadNotifications = await Notification.countDocuments({ user: req.user._id, read: false });
  const soon = new Date(Date.now() + 3 * DAY);

  if (!isStaff) {
    const [active, overdue, returned, dueSoon, loans, fines] = await Promise.all([
      Loan.countDocuments({ user: req.user._id, status: 'active' }),
      Loan.countDocuments({ user: req.user._id, status: 'active', dueDate: { $lt: new Date() } }),
      Loan.countDocuments({ user: req.user._id, status: 'returned' }),
      Loan.find({ user: req.user._id, status: 'active', dueDate: { $gte: new Date(), $lte: soon } })
        .populate('book', 'title coverColor').sort({ dueDate: 1 }).limit(5).lean(),
      Loan.find({ user: req.user._id }).populate('book', 'title coverColor').sort({ issuedAt: -1 }).limit(6).lean(),
      Loan.aggregate([{ $match: { user: req.user._id } }, { $group: { _id: null, total: { $sum: '$fineAmount' } } }]),
    ]);
    const recommendations = await Book.find({ copiesAvailable: { $gt: 0 } })
      .populate('category', 'name color').sort({ createdAt: -1 }).limit(4).lean();

    return success(res, {
      message: 'Dashboard overview retrieved',
      data: {
        role: 'member',
        stats: {
          activeLoans: active,
          overdueLoans: overdue,
          returnedLoans: returned,
          totalFines: Number((fines[0]?.total || 0).toFixed(2)),
          borrowLimit: settings.maxBooksPerMember,
          loanPeriodDays: settings.loanPeriodDays,
        },
        dueSoon: dueSoon.map((loan) => ({ ...serializeLoan(loan), effectiveStatus: 'due-soon' })),
        recentLoans: loans.map(serializeLoan),
        recommendations,
        unreadNotifications,
        settings: { libraryName: settings.libraryName, loanPeriodDays: settings.loanPeriodDays, finePerDay: settings.finePerDay, maxRenewals: settings.maxRenewals },
      },
    });
  }

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const weekAgo = new Date(Date.now() - 7 * DAY);

  const [bookStats, members, activeLoans, overdueLoans, returnedThisMonth, categoriesCount, recentLoans, dueSoon,
    borrowTrendRaw, categoryStats, recentActivity, fineTotal] = await Promise.all([
    Book.aggregate([{ $group: { _id: null, titles: { $sum: 1 }, copies: { $sum: '$copiesTotal' }, available: { $sum: '$copiesAvailable' } } }]),
    User.countDocuments({ role: 'member' }),
    Loan.countDocuments({ status: 'active' }),
    Loan.countDocuments({ status: 'active', dueDate: { $lt: new Date() } }),
    Loan.countDocuments({ status: 'returned', returnedAt: { $gte: startOfMonth } }),
    Category.countDocuments(),
    Loan.find().populate('user', 'name').populate('book', 'title').sort({ issuedAt: -1 }).limit(7).lean(),
    Loan.find({ status: 'active', dueDate: { $gte: new Date(), $lte: soon } })
      .populate('user', 'name').populate('book', 'title').sort({ dueDate: 1 }).limit(6).lean(),
    Loan.find({ issuedAt: { $gte: weekAgo } }).select('issuedAt').lean(),
    Book.aggregate([
      { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'cat' } },
      { $group: { _id: { $ifNull: [{ $arrayElemAt: ['$cat.name', 0] }, 'Uncategorized'] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    ActivityLog.find().sort({ createdAt: -1 }).limit(7).lean(),
    Loan.aggregate([{ $group: { _id: null, total: { $sum: '$fineAmount' } } }]),
  ]);

  return success(res, {
    message: 'Dashboard overview retrieved',
    data: {
      role: req.user.role,
      stats: {
        totalTitles: bookStats[0]?.titles || 0,
        totalCopies: bookStats[0]?.copies || 0,
        availableCopies: bookStats[0]?.available || 0,
        totalMembers: members,
        categories: categoriesCount,
        activeLoans,
        overdueLoans,
        returnedThisMonth,
        totalFines: Number((fineTotal[0]?.total || 0).toFixed(2)),
      },
      borrowTrend: lastSevenDays(borrowTrendRaw),
      categoryStats: categoryStats.map((item) => ({ name: item._id, count: item.count })),
      recentLoans: recentLoans.map(serializeLoan),
      dueSoon: dueSoon.map((loan) => ({ ...serializeLoan(loan), effectiveStatus: 'due-soon' })),
      recentActivity,
      unreadNotifications,
    },
  });
});
