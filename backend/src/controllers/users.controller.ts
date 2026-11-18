import type { Request, Response } from "express";
import { currentUserId } from "../middleware/auth";
import { AUTH_COOKIE, sessionCookieOptions } from "../services/auth.service";
import * as users from "../services/user.service";
import { parseOrThrow } from "../utils/parse";
import { changePasswordSchema, deleteAccountSchema, updateProfileSchema } from "../validation/schemas";

export async function getMe(req: Request, res: Response) {
  res.json({ user: await users.getProfile(currentUserId(req)) });
}

export async function updateMe(req: Request, res: Response) {
  const input = parseOrThrow(updateProfileSchema, req.body);
  const user = await users.updateProfile(currentUserId(req), {
    name: input.name,
    aiPersonalisation: input.preferences?.aiPersonalisation,
  });
  res.json({ user });
}

export async function changePassword(req: Request, res: Response) {
  const input = parseOrThrow(changePasswordSchema, req.body);
  await users.changePassword(currentUserId(req), input.currentPassword, input.newPassword);
  res.status(204).end();
}

export async function exportMe(req: Request, res: Response) {
  const data = await users.exportData(currentUserId(req));
  const filename = `mindscope-export-${new Date().toISOString().slice(0, 10)}.json`;
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.setHeader("Cache-Control", "no-store");
  res.json(data);
}

export async function deleteMe(req: Request, res: Response) {
  const { password } = parseOrThrow(deleteAccountSchema, req.body);
  await users.deleteAccount(currentUserId(req), password);
  const { maxAge: _ignored, ...options } = sessionCookieOptions();
  res.clearCookie(AUTH_COOKIE, options);
  res.status(204).end();
}
