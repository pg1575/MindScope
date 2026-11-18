import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

/**
 * State-changing requests that carry a body must be JSON. Browsers can't send a
 * cross-site JSON request without a CORS preflight, so this (plus SameSite
 * cookies) blocks classic CSRF form posts.
 */
export function requireJsonBody(req: Request, _res: Response, next: NextFunction): void {
  const hasBody = Number(req.headers["content-length"] ?? 0) > 0 || req.headers["transfer-encoding"] !== undefined;
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && hasBody && !req.is("application/json")) {
    throw new AppError(415, "UNSUPPORTED_MEDIA_TYPE", "Send the request body as JSON.");
  }
  next();
}

/** Strips keys that MongoDB could interpret as operators ($gt, a.b) from JSON bodies. */
export function sanitizeBody(req: Request, _res: Response, next: NextFunction): void {
  const clean = (value: unknown, depth = 0): unknown => {
    if (depth > 10 || value === null || typeof value !== "object") return value;
    if (Array.isArray(value)) return value.map((item) => clean(item, depth + 1));
    const out: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
      if (key.startsWith("$") || key.includes(".")) continue;
      out[key] = clean(inner, depth + 1);
    }
    return out;
  };
  if (req.body && typeof req.body === "object") req.body = clean(req.body);
  next();
}

/** Minimal access log (method, path, status, duration). No bodies, so no personal data is logged. */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const started = process.hrtime.bigint();
  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    // eslint-disable-next-line no-console
    console.log(`${req.method} ${req.originalUrl.split("?")[0]} ${res.statusCode} ${ms.toFixed(0)}ms`);
  });
  next();
}
