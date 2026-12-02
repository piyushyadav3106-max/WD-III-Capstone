import User from '../models/User.js';
import { ApiError, unauthorized } from '../utils/api.js';
import { verifyToken } from '../utils/token.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    throw unauthorized('Please log in to access this resource');
  }

  try {
    const decoded = verifyToken(token);
    if (!decoded.sub) throw new Error('Invalid token payload');
    const user = await User.findById(decoded.sub);
    if (!user) throw unauthorized('Account no longer exists');
    if (!user.isActive) throw unauthorized('This account has been deactivated');
    if (Number(decoded.tv || 0) !== user.tokenVersion) {
      throw unauthorized('Session has ended. Please log in again');
    }
    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    if (error.isOperational) throw error;
    if (error.name === 'TokenExpiredError') throw unauthorized('Session expired. Please log in again');
    throw unauthorized('Invalid authentication token');
  }
});

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(unauthorized());
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action'));
  }
  return next();
};
