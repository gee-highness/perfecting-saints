import type { NextFunction, Request, Response } from 'express';
import { User, type Role } from '../models.js';
import { forbidden, unauthorised, verifyAccess } from '../lib/util.js';

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) throw unauthorised();
    let payload;
    try {
      payload = verifyAccess(token);
    } catch {
      throw unauthorised('Your session has expired. Please sign in again.');
    }
    const user = await User.findById(payload.sub);
    if (!user) throw unauthorised('Account not found');
    if (user.status === 'inactive') throw forbidden('This account is inactive. Please contact the church office.');
    req.user = user as never;
    req.auth = payload;
    next();
  } catch (e) {
    next(e);
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) return next();
    try {
      const payload = verifyAccess(token);
      const user = await User.findById(payload.sub);
      if (user && user.status !== 'inactive') {
        req.user = user as never;
        req.auth = payload;
      }
    } catch {
      /* ignore bad token for optional auth */
    }
    next();
  } catch (e) {
    next(e);
  }
}

export const requireRole = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) => {
  const user = req.user;
  if (!user) return next(unauthorised());
  if (!roles.includes(user.role as Role)) return next(forbidden());
  next();
};

export const isStaff = (role?: string) => !!role && role !== 'member' && role !== 'visitor';

export function requireCareAccess(req: Request, _res: Response, next: NextFunction) {
  const u = req.user;
  if (!u) return next(unauthorised());
  const allowed = ['pastor', 'admin', 'leader', 'secretary'];
  if (!allowed.includes(u.role)) return next(forbidden('Care requests are only visible to pastors and the care team'));
  next();
}
