import bcrypt from "bcryptjs";
import type { CookieOptions } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { User, UserDocument } from "../models";
import { AppError } from "../utils/AppError";

export const AUTH_COOKIE = "ms_session";
const ISSUER = "mindscope";

// Compared against when an email isn't registered, so "unknown email" and
// "wrong password" take the same time and can't be told apart.
const DUMMY_HASH = bcrypt.hashSync("mindscope-timing-guard", 10);

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  preferences: { aiPersonalisation: boolean };
  createdAt: string;
}

export function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    preferences: { aiPersonalisation: Boolean(user.preferences?.aiPersonalisation) },
    createdAt: (user.get("createdAt") as Date).toISOString(),
  };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, env.BCRYPT_ROUNDS);
}

export async function registerUser(input: { name: string; email: string; password: string }): Promise<UserDocument> {
  const existing = await User.exists({ email: input.email });
  if (existing) throw AppError.conflict("An account with this email already exists. Try logging in instead.");
  return User.create({
    name: input.name,
    email: input.email,
    passwordHash: await hashPassword(input.password),
    consentAcceptedAt: new Date(),
    lastLoginAt: new Date(),
  });
}

export async function authenticate(email: string, password: string): Promise<UserDocument> {
  const user = await User.findOne({ email }).select("+passwordHash");
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new AppError(401, "INVALID_CREDENTIALS", "That email and password don't match.");
  user.lastLoginAt = new Date();
  await user.save();
  return user;
}

export async function verifyPassword(userId: string, password: string): Promise<boolean> {
  const user = await User.findById(userId).select("+passwordHash");
  return Boolean(user && (await bcrypt.compare(password, user.passwordHash)));
}

export function signToken(userId: string): string {
  return jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    issuer: ISSUER,
    algorithm: "HS256",
    expiresIn: `${env.JWT_EXPIRES_IN_DAYS}d`,
  });
}

/** Returns the user id, or null if the token is invalid or expired. */
export function verifyToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { issuer: ISSUER, algorithms: ["HS256"] });
    return typeof payload === "object" && typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export function sessionCookieOptions(): CookieOptions {
  return {
    httpOnly: true, // not readable from JavaScript, so XSS can't steal it
    sameSite: "lax", // not sent on cross-site POSTs (CSRF protection)
    secure: env.COOKIE_SECURE, // HTTPS-only in production
    maxAge: env.JWT_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
    path: "/",
  };
}
