import Category from '../models/Category.js';
import Book from '../models/Book.js';
import { ApiError, success } from '../utils/api.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { logActivity } from '../services/activityService.js';

const withBookCount = async (categories) =>
  Promise.all(categories.map(async (category) => ({
    ...category,
    bookCount: await Book.countDocuments({ category: category._id }),
  })));

export const listCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find().sort({ name: 1 }).lean();
  return success(res, { message: 'Categories retrieved', data: { categories: await withBookCount(categories) } });
});

export const getCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id).lean();
  if (!category) throw new ApiError(404, 'Category not found');
  return success(res, {
    message: 'Category retrieved',
    data: { category: { ...category, bookCount: await Book.countDocuments({ category: category._id }) } },
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create({ ...req.body, createdBy: req.user._id });
  await logActivity({
    actor: req.user._id, actorName: req.user.name, action: 'CATEGORY_CREATED', entity: 'Category', entityId: category._id,
    description: `Created category "${category.name}"`,
  });
  return success(res, { status: 201, message: 'Category created', data: { category } });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  for (const field of ['name', 'description', 'color']) {
    if (req.body[field] !== undefined) category[field] = req.body[field];
  }
  await category.save();
  await logActivity({
    actor: req.user._id, actorName: req.user.name, action: 'CATEGORY_UPDATED', entity: 'Category', entityId: category._id,
    description: `Updated category "${category.name}"`,
  });
  return success(res, { message: 'Category updated', data: { category } });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  const books = await Book.countDocuments({ category: category._id });
  if (books) throw new ApiError(409, `This category still contains ${books} book(s)`);
  await category.deleteOne();
  await logActivity({
    actor: req.user._id, actorName: req.user.name, action: 'CATEGORY_DELETED', entity: 'Category', entityId: category._id,
    description: `Deleted category "${category.name}"`,
  });
  return success(res, { message: 'Category deleted' });
});
