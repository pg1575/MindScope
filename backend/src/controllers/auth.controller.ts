import type { Request, Response } from "express";
import { currentUserId, readToken } from "../middleware/auth";
import { User } from "../models";
import * as auth from "../services/auth.service";
import { getProfile } from "../services/user.service";
import { parseOrThrow } from "../utils/parse";
import { loginSchema, registerSchema } from "../validation/schemas";

function startSession(res: Response, userId: string) {
  res.cookie(auth.AUTH_COOKIE, auth.signToken(userId), auth.sessionCookieOptions());
}

export async function register(req: Request, res: Response) {
  const input = parseOrThrow(registerSchema, req.body);
  const user = await auth.registerUser(input);
  startSession(res, user.id);
  res.status(201).json({ user: auth.toPublicUser(user) });
}

export async function login(req: Request, res: Response) {
  const { email, password } = parseOrThrow(loginSchema, req.body);
  const user = await auth.authenticate(email, password);
  startSession(res, user.id);
  res.json({ user: auth.toPublicUser(user) });
}

export function logout(_req: Request, res: Response) {
  const { maxAge: _ignored, ...options } = auth.sessionCookieOptions();
  res.clearCookie(auth.AUTH_COOKIE, options);
  res.status(204).end();
}

export async function me(req: Request, res: Response) {
  res.json({ user: await getProfile(currentUserId(req)) });
}

/**
 * For the web app's "am I signed in?" check: always 200, with `user: null` when
 * signed out, so anonymous visits don't produce 401 errors in the browser console.
 * (GET /auth/me keeps returning 401 for API clients.)
 */
export async function session(req: Request, res: Response) {
  const token = readToken(req);
  const userId = token ? auth.verifyToken(token) : null;
  const user = userId ? await User.findById(userId) : null;
  res.setHeader("Cache-Control", "no-store");
  res.json({ user: user ? auth.toPublicUser(user) : null });
}
