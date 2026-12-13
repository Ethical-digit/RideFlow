import type { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { writeAuditLog } from "./settings";

export type UserRole = "STUDENT" | "DISPATCHER" | "CONDUCTOR" | "ADMIN";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  createdAt: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const AUTH_COOKIE_NAME = "rf_token";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET || process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET or SESSION_SECRET must be configured");
  }
  return secret;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signAuthToken(user: { id: string; role: string }): string {
  return jwt.sign({ sub: user.id, role: user.role }, getJwtSecret(), {
    expiresIn: "7d",
  });
}

export function setAuthCookie(res: Response, token: string): void {
  const isProd = process.env.NODE_ENV === "production";
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd || process.env.REPLIT_DEV_DOMAIN !== undefined,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, { path: "/" });
}

export async function attachUser(req: Request, _res: Response, next: NextFunction) {
  try {
    const token =
      req.cookies?.[AUTH_COOKIE_NAME] ||
      (req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.slice(7)
        : undefined);

    if (!token) {
      return next();
    }

    const decoded = jwt.verify(token, getJwtSecret()) as { sub?: string };
    if (!decoded?.sub) {
      return next();
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, decoded.sub))
      .limit(1);

    if (user) {
      req.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role as UserRole,
        createdAt: user.createdAt.toISOString(),
      };
    }
  } catch {
    // Invalid or expired token: treat as unauthenticated
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  next();
}

export function requireRole(...roles: UserRole[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }
    if (!roles.includes(req.user.role)) {
      await writeAuditLog({
        actorId: req.user.id,
        action: "ROLE_GUARD_DENIED",
        entity: "route",
        entityId: `${req.method} ${req.originalUrl}`,
        reason: `Role ${req.user.role} attempted to access endpoint requiring ${roles.join("/")}`,
        meta: { role: req.user.role, required: roles },
      }).catch(() => {});
      res.status(403).json({ error: "Insufficient permissions for this action" });
      return;
    }
    next();
  };
}
