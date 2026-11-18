/** Entry point: connect to MongoDB, load dataset insights, start listening. */
import { env } from "./config/env";
import { connectDatabase, disconnectDatabase } from "./config/db";
import { createApp } from "./app";
import { getAiClient } from "./services/ai/client";
import { ensureInsightsLoaded } from "./services/insights.service";
import { logger } from "./utils/logger";

async function main() {
  await connectDatabase(env.MONGODB_URI);
  await ensureInsightsLoaded();

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`MindScope API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
    logger.info(
      getAiClient().configured
        ? `Gemini enabled: ${env.GEMINI_MODEL} (fallback ${env.GEMINI_FALLBACK_MODEL})`
        : "Gemini not configured: the coping assistant will use the curated strategy library",
    );
  });

  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((error) => {
  logger.error("Failed to start the API", error);
  if (String(error?.message).includes("ECONNREFUSED") || error?.name === "MongooseServerSelectionError") {
    logger.error(`Could not reach MongoDB at ${env.MONGODB_URI}. Is MongoDB running? See README > Setup.`);
  }
  process.exit(1);
});
