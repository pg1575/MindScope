/** npm run insights:refresh -> runs the Python pipeline, then imports its output into MongoDB. */
import { env } from "../config/env";
import { connectDatabase, disconnectDatabase } from "../config/db";
import { runPipelineAndImport } from "../services/insights.service";

(async () => {
  await connectDatabase(env.MONGODB_URI);
  console.log(`Running the data pipeline with "${env.pythonBin}"…`);
  const result = await runPipelineAndImport();
  console.log(`✓ Pipeline finished and insights imported (${result.rows} records).`);
  await disconnectDatabase();
})().catch(async (error) => {
  console.error(`✗ ${error.message}`);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
