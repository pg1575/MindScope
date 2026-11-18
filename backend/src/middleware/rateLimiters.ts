import type { Request, RequestHandler } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

const message = (text: string) => ({ error: { code: "RATE_LIMITED", message: text } });
const ip = (req: Request) => ipKeyGenerator(req.ip ?? "unknown");

export interface Limiters {
  api: RequestHandler;
  login: RequestHandler;
  register: RequestHandler;
  ai: RequestHandler;
  publicWrite: RequestHandler;
}

const passThrough: RequestHandler = (_req, _res, next) => next();

/** Rate limits protect against brute force (auth) and runaway AI costs. Disabled in most tests. */
export function createLimiters(enabled: boolean): Limiters {
  if (!enabled) {
    return { api: passThrough, login: passThrough, register: passThrough, ai: passThrough, publicWrite: passThrough };
  }
  const common = { standardHeaders: "draft-8" as const, legacyHeaders: false };
  return {
    api: rateLimit({
      ...common,
      windowMs: 15 * 60 * 1000,
      limit: 600,
      keyGenerator: ip,
      message: message("Too many requests. Please wait a few minutes."),
    }),
    // Keyed by IP + email so one person can't lock everyone out, but guessing one account is slowed.
    login: rateLimit({
      ...common,
      windowMs: 15 * 60 * 1000,
      limit: 10,
      keyGenerator: (req) => `${ip(req)}:${String(req.body?.email ?? "").toLowerCase()}`,
      message: message("Too many login attempts. Please wait 15 minutes and try again."),
    }),
    register: rateLimit({
      ...common,
      windowMs: 60 * 60 * 1000,
      limit: 20,
      keyGenerator: ip,
      message: message("Too many sign-ups from this network. Please try again later."),
    }),
    // Per logged-in user: keeps Gemini usage inside free-tier quotas.
    ai: rateLimit({
      ...common,
      windowMs: 10 * 60 * 1000,
      limit: 15,
      keyGenerator: (req) => req.userId ?? ip(req),
      message: message("You've sent a lot of messages. Take a short break and try again in a few minutes."),
    }),
    publicWrite: rateLimit({
      ...common,
      windowMs: 10 * 60 * 1000,
      limit: 60,
      keyGenerator: ip,
      message: message("Too many requests."),
    }),
  };
}
