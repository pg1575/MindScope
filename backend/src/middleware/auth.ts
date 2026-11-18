import type { NextFunction, Request, Response } from "express";
import { User } from "../models";
import { AUTH_COOKIE, verifyToken } from "../services/auth.service";
import { AppError } from "../utils/AppError";

export function readToken(req: Request): string | undefined {
  const fromCookie = req.cookies?.[AUTH_COOKIE];
  if (typeof fromCookie === "string" && fromCookie) return fromCookie;
  // Also accept "Authorization: Bearer <token>" so the API can be tested with Postman/curl.
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7).trim();
  return undefined;
}

/** Rejects the request with 401 unless it carries a valid session for an existing user. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const token = readToken(req);
  if (!token) throw AppError.unauthenticated();

  const userId = verifyToken(token);
  if (!userId) throw AppError.unauthenticated("Your session has expired. Please log in again.");

  const exists = await User.exists({ _id: userId });
  if (!exists) throw AppError.unauthenticated("Your account no longer exists.");

  req.userId = userId;
  next();
}

/** Helper for controllers behind requireAuth. */
export function currentUserId(req: Request): string {
  if (!req.userId) throw AppError.unauthenticated();
  return req.userId;
}
