import User from '../models/User.js';
import Loan from '../models/Loan.js';
import { ApiError, success } from '../utils/api.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parsePagination, paginationMeta } from '../utils/pagination.js';
import { signToken } from '../utils/token.js';
import { logActivity } from '../services/activityService.js';
import { notify } from '../services/notificationService.js';

export const getMe = asyncHandler(async (req, res) => success(res, { message: 'Profile retrieved', data: { user: req.user } }));

export const updateMe = asyncHandler(async (req, res) => {
  const allowed = ['name', 'phone'];
  for (const field of allowed) {
    if (req.body[field] !== undefined) req.user[field] = req.body[field];
  }
  await req.user.save();
  return success(res, { message: 'Profile updated', data: { user: req.user } });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  // Password is excluded from normal queries; load it explicitly for verification.
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect', [{ field: 'currentPassword', message: 'Incorrect password' }]);
  }
  if (await user.comparePassword(newPassword)) {
    throw new ApiError(400, 'New password must be different from the current password', [
      { field: 'newPassword', message: 'Choose a different password' },
    ]);
  }
  user.password = newPassword;
  user.tokenVersion += 1;
  await user.save();
  await notify(user._id, {
    title: 'Password updated',
    message: 'Your password was changed successfully.',
    type: 'account',
    link: '/app/profile',
  });
  return success(res, { message: 'Password updated. Please use your new session.', data: { token: signToken(user) } });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip, sortBy, order } = parsePagination(req.query);
  const filter = {};
  const q = String(req.query.q || '').trim();
  if (q) filter.$or = [
    { name: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
    { email: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
  ];
  if (req.query.role) {
    const role = String(req.query.role);
    if (!['member', 'librarian', 'admin'].includes(role)) {
      throw new ApiError(400, 'role must be member, librarian or admin', [{ field: 'role', message: 'Invalid role' }]);
    }
    filter.role = role;
  }
  // An empty value means "any status"; only explicit booleans filter.
  if (req.query.isActive === 'true' || req.query.isActive === 'false') filter.isActive = req.query.isActive === 'true';

  const [users, total] = await Promise.all([
    User.find(filter).select('-password -tokenVersion').sort({ [sortBy]: order }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  return success(res, {
    message: 'Members retrieved',
    data: { users },
    meta: paginationMeta(page, limit, total),
  });
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password -tokenVersion').lean();
  if (!user) throw new ApiError(404, 'Member not found');
  const loanStats = await Loan.aggregate([
    { $match: { user: user._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  return success(res, {
    message: 'Member retrieved',
    data: { user, loans: Object.fromEntries(loanStats.map((item) => [item._id, item.count])) },
  });
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Member not found');
  if (user._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'Use the profile page to update your own account');
  }
  const previous = { role: user.role, isActive: user.isActive };
  for (const field of ['name', 'phone', 'role', 'isActive']) {
    if (req.body[field] !== undefined) user[field] = req.body[field];
  }
  user.tokenVersion += 1;
  await user.save();
  await logActivity({
    actor: req.user._id,
    actorName: req.user.name,
    action: 'USER_UPDATED',
    entity: 'User',
    entityId: user._id,
    description: `${user.name} updated (role: ${previous.role} -> ${user.role}, active: ${user.isActive})`,
  });
  if (!user.isActive) {
    await notify(user._id, {
      title: 'Account deactivated',
      message: 'Your account was deactivated. Contact the administrator for details.',
      type: 'account',
    });
  }
  return success(res, { message: 'Member updated', data: { user } });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Member not found');
  if (user._id.toString() === req.user._id.toString()) throw new ApiError(400, 'You cannot delete your own account');
  const activeLoans = await Loan.countDocuments({ user: user._id, status: 'active' });
  if (activeLoans) throw new ApiError(409, 'This member has active loans and cannot be deleted');
  await user.deleteOne();
  await logActivity({
    actor: req.user._id,
    actorName: req.user.name,
    action: 'USER_DELETED',
    entity: 'User',
    entityId: user._id,
    description: `${user.name} was removed from the system`,
  });
  return success(res, { message: 'Member deleted' });
});
