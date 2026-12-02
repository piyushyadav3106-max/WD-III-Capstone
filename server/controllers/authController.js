import User from '../models/User.js';
import { ApiError, badRequest, success } from '../utils/api.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signToken } from '../utils/token.js';
import { logActivity } from '../services/activityService.js';
import { notify } from '../services/notificationService.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const existing = await User.exists({ email: String(email).toLowerCase() });
  if (existing) throw new ApiError(409, 'An account with this email already exists');

  // Registration always creates a member. Elevated roles are assigned by an administrator.
  const user = await User.create({ name, email, password, role: 'member' });
  await logActivity({
    actor: user._id,
    actorName: user.name,
    action: 'USER_REGISTERED',
    entity: 'User',
    entityId: user._id,
    description: `${user.name} created an account`,
  });
  await notify(user._id, {
    title: 'Welcome to LibraTrack',
    message: 'Your account is ready. Browse the catalog and borrow your first book.',
    type: 'account',
    link: '/app/books',
  });

  return success(res, {
    status: 201,
    message: 'Account created successfully',
    data: { user, token: signToken(user) },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Incorrect email or password');
  }
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated. Contact the administrator.');

  user.lastLoginAt = new Date();
  await user.save();
  await logActivity({
    actor: user._id,
    actorName: user.name,
    action: 'USER_LOGIN',
    entity: 'User',
    entityId: user._id,
    description: `${user.name} signed in`,
  });

  return success(res, { message: 'Signed in successfully', data: { user, token: signToken(user) } });
});

export const logout = asyncHandler(async (req, res) => {
  // Incrementing tokenVersion invalidates every token issued before this moment.
  await req.user.invalidateTokens();
  await logActivity({
    actor: req.user._id,
    actorName: req.user.name,
    action: 'USER_LOGOUT',
    entity: 'User',
    entityId: req.user._id,
    description: `${req.user.name} signed out`,
  });
  return success(res, { message: 'Signed out successfully' });
});

export const me = asyncHandler(async (req, res) => success(res, { message: 'Profile retrieved', data: { user: req.user } }));

export const checkEmail = asyncHandler(async (req, res) => {
  const email = String(req.query.email || '').trim().toLowerCase();
  if (!email) throw badRequest('Email is required');
  const exists = await User.exists({ email });
  return success(res, { message: 'Email availability checked', data: { available: !exists } });
});
