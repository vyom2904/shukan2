import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Member } from '../models/Member.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

export function signToken(member) {
  return jwt.sign(
    { sub: member._id.toString(), adm: member.isAdmin === true },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function readToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return '';
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = readToken(req);
  if (!token) throw new ApiError(401, 'Sign in to continue');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Your session has expired. Please sign in again.');
  }

  const member = await Member.findById(payload.sub);
  if (!member) throw new ApiError(401, 'Account no longer exists');
  if (!member.isActive) throw new ApiError(403, 'This account has been deactivated by the committee');
  if (member.status === 'rejected') {
    throw new ApiError(403, 'Your registration was not approved. Please contact the committee.');
  }

  req.user = member;
  next();
});

export function requireAdmin(req, _res, next) {
  if (!req.user?.isAdmin) return next(new ApiError(403, 'Committee admin access required'));
  next();
}
