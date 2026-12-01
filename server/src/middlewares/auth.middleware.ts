import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Membership, OrgRole } from '../models/Membership';
import { AppError } from '../utils/AppError';
import { TokenPayload, verifyAccessToken } from '../utils/jwt';

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
      orgRole?: OrgRole;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required', 401);
  }

  const token = authHeader.slice(7);
  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    throw new AppError('Invalid or expired access token', 401);
  }
}

export function requireOrgRole(allowedRoles: OrgRole[]) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const rawOrgId = req.params.orgId;
    const orgId = Array.isArray(rawOrgId) ? rawOrgId[0] : rawOrgId;

    if (!orgId || !mongoose.isValidObjectId(orgId)) {
      throw new AppError('Valid organization ID is required', 400);
    }

    const membership = await Membership.findOne({
      userId: req.user.userId,
      organizationId: orgId,
    });

    if (!membership) {
      throw new AppError('You do not have access to this workspace', 403);
    }

    if (!allowedRoles.includes(membership.role)) {
      throw new AppError('Insufficient permissions for this action', 403);
    }

    req.orgRole = membership.role;
    next();
  };
}