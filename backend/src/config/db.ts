import mongoose from "mongoose";
import { logger } from "../utils/logger";

// Injection protection lives at the edge, not here: every value used in a query
// is validated by a Zod schema first (src/validation/schemas.ts), ids must match
// a 24-hex pattern, and middleware/security.ts strips `$`/dotted keys from bodies.
// (Mongoose's global `sanitizeFilter` was tried and removed: it also neutralises
// the app's own `$gte`/`$lt` date-range queries.)
mongoose.set("strictQuery", true);

export async function connectDatabase(uri: string): Promise<void> {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  logger.info(`MongoDB connected (${mongoose.connection.name})`);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

export function databaseState(): "connected" | "disconnected" {
  return mongoose.connection.readyState === 1 ? "connected" : "disconnected";
}
