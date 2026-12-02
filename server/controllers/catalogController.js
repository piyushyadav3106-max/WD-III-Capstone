import Book from '../models/Book.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import { success } from '../utils/api.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getSettings } from '../services/settingsService.js';

// Public landing-page data: real, non-sensitive aggregates from the database.
export const highlights = asyncHandler(async (_req, res) => {
  const [settings, books, titles, copies, categories, members] = await Promise.all([
    getSettings(),
    Book.find({ copiesAvailable: { $gt: 0 } }).populate('category', 'name color').sort({ createdAt: -1 }).limit(3).lean(),
    Book.countDocuments(),
    Book.aggregate([{ $group: { _id: null, total: { $sum: '$copiesTotal' } } }]),
    Category.countDocuments(),
    User.countDocuments({ role: 'member', isActive: true }),
  ]);
  return success(res, {
    message: 'Catalog highlights retrieved',
    data: {
      library: { name: settings.libraryName, description: settings.description, address: settings.address, phone: settings.phone, email: settings.email },
      featuredBooks: books,
      stats: { titles, copies: copies[0]?.total || 0, categories, members },
    },
  });
});
