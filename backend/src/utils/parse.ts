import type { z } from "zod";
import { AppError } from "./AppError";

/**
 * Validate untrusted input (body, query or params) against a Zod schema.
 * Returns typed data or throws a 400 with one message per invalid field.
 */
export function parseOrThrow<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;

  const details: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.length ? issue.path.join(".") : "_";
    if (!details[key]) details[key] = issue.message;
  }
  const first = Object.values(details)[0] ?? "Some fields are invalid.";
  throw AppError.badRequest(first, details);
}
