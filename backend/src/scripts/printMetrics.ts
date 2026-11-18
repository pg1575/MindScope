/** npm run metrics -> prints anonymous impact counters and feedback averages (for the SDG/impact section). */
import { env } from "../config/env";
import { connectDatabase, disconnectDatabase } from "../config/db";
import { feedbackSummary } from "../services/feedback.service";
import { summary } from "../services/metrics.service";

(async () => {
  await connectDatabase(env.MONGODB_URI);
  const rows = await summary();
  console.log("\nImpact metrics (anonymous counts)\n");
  if (!rows.length) console.log("  No activity recorded yet.");
  for (const row of rows) {
    const months = Object.entries(row.byPeriod).map(([period, count]) => `${period}: ${count}`).join(", ");
    console.log(`  ${row.key.padEnd(42)} ${String(row.total).padStart(6)}   (${months})`);
  }
  const feedback = await feedbackSummary();
  console.log(`\nUsability feedback: ${feedback.count} responses`);
  if (feedback.count) {
    console.log(`  Average usefulness:  ${feedback.averageUsefulness} / 5`);
    console.log(`  Average ease of use: ${feedback.averageEaseOfUse} / 5`);
    for (const c of feedback.recentComments) console.log(`  - "${c.comment}"${c.page ? ` (${c.page})` : ""}`);
  }
  console.log("");
  await disconnectDatabase();
})().catch(async (error) => {
  console.error(`✗ ${error.message}`);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
