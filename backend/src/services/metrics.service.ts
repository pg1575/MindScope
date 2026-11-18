import { MetricCounter } from "../models";
import { monthPeriod } from "../utils/dates";
import { logger } from "../utils/logger";

/**
 * Anonymous impact counters for the SDG table ("self-assessments completed",
 * "support resource visits"). Never stores who did what, only how many.
 */
export const METRIC_KEYS = {
  assessmentCompleted: (type: string) => `assessment.completed.${type}`,
  moodLogged: "mood.logged",
  resourceClick: (id: string) => `resource.click.${id}`,
  copingRequest: "coping.request",
  copingSafetyResponse: "coping.safety_response",
  aiFallback: "coping.ai_fallback",
  feedbackSubmitted: "feedback.submitted",
  supportPlanSaved: "support_plan.saved",
} as const;

export async function increment(key: string): Promise<void> {
  try {
    await MetricCounter.updateOne({ key, period: monthPeriod() }, { $inc: { count: 1 } }, { upsert: true });
  } catch (error) {
    logger.warn(`Could not record metric ${key}: ${(error as Error).message}`);
  }
}

/** Fire-and-forget version for request handlers: metrics must never slow down or break a response. */
export function track(key: string): void {
  void increment(key);
}

export async function summary(): Promise<{ key: string; total: number; byPeriod: Record<string, number> }[]> {
  const rows = await MetricCounter.find().sort({ key: 1, period: 1 }).lean();
  const grouped = new Map<string, { key: string; total: number; byPeriod: Record<string, number> }>();
  for (const row of rows) {
    const entry = grouped.get(row.key) ?? { key: row.key, total: 0, byPeriod: {} };
    entry.total += row.count;
    entry.byPeriod[row.period] = row.count;
    grouped.set(row.key, entry);
  }
  return [...grouped.values()];
}
