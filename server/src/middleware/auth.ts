import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { HttpError } from "../lib/httpError.js";
import { User } from "../models/User.js";

export type AuthRole = "SuperAdmin" | "Admin" | "Mentor" | "Teacher" | "Student";

type JwtPayload = {
  sub: string;
  role: AuthRole;
};

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: AuthRole;
        name: string;
        email: string;
      };
    }
  }
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    next(new HttpError(401, "Authentication token is required"));
    return;
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    const user = await User.findById(payload.sub).select("name email role active").lean();

    if (!user || !user.active) {
      next(new HttpError(401, "User is not authorized"));
      return;
    }

    req.user = {
      id: user._id.toString(),
      role: user.role,
      name: user.name,
      email: user.email,
    };
    next();
  } catch {
    next(new HttpError(401, "Invalid or expired token"));
  }
}

export function requireRole(...roles: AuthRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const hasSuperAdminAccess = req.user?.role === "SuperAdmin" && roles.includes("Admin");

    if (!req.user || (!roles.includes(req.user.role) && !hasSuperAdminAccess)) {
      next(new HttpError(403, "You do not have permission to perform this action"));
      return;
    }

    next();
  };
}

export function requireSuperAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== "SuperAdmin") {
    next(new HttpError(403, "Super Admin permission is required"));
    return;
  }

  next();
}

export function signToken(user: { id: string; role: AuthRole }) {
  const options: SignOptions = {
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  };

  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    ...options,
  });
}
