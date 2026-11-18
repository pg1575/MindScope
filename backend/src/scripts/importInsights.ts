/** npm run insights:import -> loads data-science/output/insights.json into MongoDB. */
import { env } from "../config/env";
import { connectDatabase, disconnectDatabase } from "../config/db";
import { importInsights } from "../services/insights.service";

(async () => {
  await connectDatabase(env.MONGODB_URI);
  const result = await importInsights();
  console.log(`✓ Imported insights for ${result.rows} records (generated ${result.generatedAt}, sha ${result.sha256.slice(0, 12)}…)`);
  await disconnectDatabase();
})().catch(async (error) => {
  console.error(`✗ ${error.message}`);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
