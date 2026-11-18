/**
 * Environment configuration, validated once at startup.
 *
 * Every setting the backend reads lives here, so a missing or malformed value
 * fails fast with a readable message instead of surfacing as a runtime bug.
 * Documented in backend/.env.example and the README ("Environment variables").
 */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

const envFile = path.resolve(__dirname, "../../.env");
if (process.env.NODE_ENV !== "test" && fs.existsSync(envFile)) {
  process.loadEnvFile(envFile); // built into Node >= 20.12, no dotenv dependency needed
}

const bool = (fallback: "true" | "false") =>
  z
    .enum(["true", "false"])
    .default(fallback)
    .transform((value) => value === "true");

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1).default("mongodb://127.0.0.1:27017/mindscope"),
  JWT_SECRET: z
    .string({ error: "JWT_SECRET is missing. Copy backend/.env.example to backend/.env and set it." })
    .min(32, "JWT_SECRET must be at least 32 characters long."),
  JWT_EXPIRES_IN_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  CLIENT_ORIGIN: z.string().default("http://localhost:3000"),
  COOKIE_SECURE: bool("false"),
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(1),
  GEMINI_API_KEY: z.string().default(""),
  GEMINI_MODEL: z.string().min(1).default("gemini-flash-latest"),
  GEMINI_FALLBACK_MODEL: z.string().default("gemini-flash-lite-latest"),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().min(2000).max(120000).default(20000),
  INSIGHTS_PATH: z.string().default("../data-science/output/insights.json"),
  PYTHON_BIN: z.string().default(""),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
  RATE_LIMITS: z.enum(["on", "off"]).default("on"),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  const problems = parsed.error.issues.map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`);
  // eslint-disable-next-line no-console
  console.error(`\nInvalid backend configuration:\n${problems.join("\n")}\n`);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === "production",
  isTest: parsed.data.NODE_ENV === "test",
  clientOrigins: parsed.data.CLIENT_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean),
  insightsPath: path.resolve(__dirname, "../..", parsed.data.INSIGHTS_PATH),
  pythonBin: parsed.data.PYTHON_BIN || (process.platform === "win32" ? "python" : "python3"),
  aiConfigured: parsed.data.GEMINI_API_KEY.trim().length > 0,
};

export type Env = typeof env;
