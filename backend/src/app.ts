/**
 * Builds the Express application (without starting it), so tests can create
 * an app instance and call it with supertest.
 */
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { errorHandler, notFound } from "./middleware/errorHandler";
import { createLimiters } from "./middleware/rateLimiters";
import { requestLogger, requireJsonBody, sanitizeBody } from "./middleware/security";
import { createApiRouter } from "./routes";

export interface AppOptions {
  rateLimits?: boolean;
}

export function createApp(options: AppOptions = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY); // so req.ip is the student's IP behind Next.js/hosting proxies

  app.use(helmet());
  app.use(cors({ origin: env.clientOrigins, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  if (!env.isTest) app.use(requestLogger);
  app.use(requireJsonBody);
  app.use(sanitizeBody);

  const limits = createLimiters(options.rateLimits ?? env.RATE_LIMITS === "on");
  app.use("/api", limits.api, createApiRouter(limits));
  app.use("/api", notFound);
  app.get("/", (_req, res) => {
    res.json({ name: "MindScope API", docs: "See README.md (API reference)", health: "/api/health" });
  });
  app.use(errorHandler);
  return app;
}
