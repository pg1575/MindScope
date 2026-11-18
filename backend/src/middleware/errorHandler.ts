import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { AppError } from "../utils/AppError";
import { logger } from "../utils/logger";

interface ErrorBody {
  error: { code: string; message: string; details?: Record<string, string> };
}

function send(res: Response, status: number, body: ErrorBody) {
  res.status(status).json(body);
}

/** Unknown /api routes. */
export function notFound(req: Request, res: Response): void {
  send(res, 404, { error: { code: "NOT_FOUND", message: `No API route for ${req.method} ${req.originalUrl}` } });
}

/**
 * The single place where errors become HTTP responses. Express 5 forwards
 * rejected promises from async handlers here automatically.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    send(res, err.status, { error: { code: err.code, message: err.message, details: err.details } });
    return;
  }

  // Body-parser errors (malformed JSON, oversized body)
  const bodyError = err as { type?: string; status?: number };
  if (bodyError?.type === "entity.parse.failed") {
    send(res, 400, { error: { code: "INVALID_JSON", message: "The request body is not valid JSON." } });
    return;
  }
  if (bodyError?.type === "entity.too.large") {
    send(res, 413, { error: { code: "PAYLOAD_TOO_LARGE", message: "The request body is too large." } });
    return;
  }

  // A malformed MongoDB id means "that record doesn't exist" from the user's point of view.
  // Any other cast error is a bug in our own code, so it falls through to a logged 500.
  if (err instanceof mongoose.Error.CastError && err.path === "_id") {
    send(res, 404, { error: { code: "NOT_FOUND", message: "We couldn't find that." } });
    return;
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.fromEntries(Object.entries(err.errors).map(([key, value]) => [key, value.message]));
    send(res, 400, { error: { code: "VALIDATION_ERROR", message: "Some fields are invalid.", details } });
    return;
  }
  if ((err as { code?: number })?.code === 11000) {
    send(res, 409, { error: { code: "CONFLICT", message: "That already exists." } });
    return;
  }

  logger.error(`Unhandled error on ${req.method} ${req.originalUrl}`, err);
  send(res, 500, { error: { code: "INTERNAL_ERROR", message: "Something went wrong on our side. Please try again." } });
}
