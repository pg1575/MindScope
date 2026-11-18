/**
 * npm run seed:demo -> creates (or resets) a demo account with ~6 weeks of history,
 * so the dashboard looks realistic in a presentation.
 *
 *   Email:    demo@example.com
 *   Password: MindScope2026
 *
 * Development only: refuses to run when NODE_ENV=production.
 */
import { Types } from "mongoose";
import { getAssessment } from "../assessments";
import { env } from "../config/env";
import { connectDatabase, disconnectDatabase } from "../config/db";
import { AssessmentResult, MoodEntry, SavedStrategy, User } from "../models";
import { hashPassword } from "../services/auth.service";
import { ensureInsightsLoaded } from "../services/insights.service";
import { daysAgo } from "../utils/dates";

const DEMO_EMAIL = "demo@example.com";
const DEMO_PASSWORD = "MindScope2026";

// Deterministic pseudo-random numbers so every reset produces the same demo data.
let seed = 42;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)];

async function addResult(userId: Types.ObjectId, type: "who5" | "pss10" | "factors", answers: number[], days: number) {
  const def = getAssessment(type)!;
  const outcome = def.score(answers);
  const doc = await AssessmentResult.create({
    user: userId,
    type,
    answers,
    score: outcome.score,
    maxScore: outcome.maxScore,
    band: outcome.band,
    details: outcome.details,
  });
  const takenAt = daysAgo(days);
  takenAt.setHours(19, 30, 0, 0);
  // createdAt is immutable in Mongoose, so back-date it through the native driver.
  await AssessmentResult.collection.updateOne({ _id: doc._id }, { $set: { createdAt: takenAt } });
}

(async () => {
  if (env.isProduction && !process.argv.includes("--force")) {
    throw new Error("Refusing to seed demo data in production (pass --force if you really mean it).");
  }
  await connectDatabase(env.MONGODB_URI);
  await ensureInsightsLoaded();

  const existing = await User.findOne({ email: DEMO_EMAIL });
  if (existing) {
    await Promise.all([
      AssessmentResult.deleteMany({ user: existing._id }),
      MoodEntry.deleteMany({ user: existing._id }),
      SavedStrategy.deleteMany({ user: existing._id }),
    ]);
    await existing.deleteOne();
  }

  const user = await User.create({
    name: "Asha",
    email: DEMO_EMAIL,
    passwordHash: await hashPassword(DEMO_PASSWORD),
    consentAcceptedAt: daysAgo(45),
    preferences: { aiPersonalisation: true },
  });

  // Mood: steady start, a dip during an exam fortnight (days 22-12 ago), then recovery.
  const notes = ["Long lab day.", "Revised two units.", "Good chat with my roommate.", "Couldn't sleep much.", "", "", ""];
  const moods = [];
  for (let day = 44; day >= 0; day -= 1) {
    if (random() < 0.18 && day > 1) continue; // some days are skipped, like real life
    const examWeeks = day <= 22 && day >= 12;
    const base = examWeeks ? 2.3 : day < 12 ? 3.7 : 3.4;
    const mood = Math.max(1, Math.min(5, Math.round(base + (random() - 0.5) * 2)));
    const tags = examWeeks
      ? [pick(["exams", "assignments"]), ...(random() < 0.5 ? [pick(["sleep", "career"])] : [])]
      : [pick(["friends", "hobbies", "exercise", "family", "assignments"])];
    const loggedAt = daysAgo(day);
    loggedAt.setHours(20 + Math.floor(random() * 3), Math.floor(random() * 60), 0, 0);
    moods.push({ user: user._id, mood, tags: [...new Set(tags)], note: pick(notes), loggedAt });
  }
  await MoodEntry.insertMany(moods);

  // Check-ins that tell the same story as the moods.
  await addResult(user._id, "who5", [3, 3, 3, 3, 3], 42); // 60
  await addResult(user._id, "who5", [2, 2, 2, 1, 3], 20); // 40, during exams
  await addResult(user._id, "who5", [3, 3, 3, 2, 3], 2); // 56, recovering
  await addResult(user._id, "pss10", [2, 2, 2, 2, 2, 2, 2, 2, 2, 2], 40); // 20
  await addResult(user._id, "pss10", [3, 3, 4, 1, 1, 3, 2, 1, 3, 3], 18); // 30
  await addResult(user._id, "pss10", [2, 2, 2, 2, 2, 2, 2, 3, 1, 2], 3); // 18
  await addResult(user._id, "factors", [1, 3, 4, 1, 2, 3, 3, 3, 0, 2, 4, 3, 2], 17);
  await addResult(user._id, "factors", [2, 2, 3, 2, 2, 3, 3, 2, 0, 2, 4, 3, 3], 3);

  await SavedStrategy.create([
    {
      user: user._id,
      kind: "library",
      strategyId: "box-breathing",
      title: "Box breathing",
      content: "Slow, even breaths in four equal counts.",
    },
    {
      user: user._id,
      kind: "library",
      strategyId: "sleep-wind-down",
      title: "Wind-down routine",
      content: "Build a buffer between studying and sleep.",
    },
  ]);

  console.log(`✓ Demo account ready: ${DEMO_EMAIL} / ${DEMO_PASSWORD} (${moods.length} mood entries, 8 check-ins)`);
  await disconnectDatabase();
})().catch(async (error) => {
  console.error(`✗ ${error.message}`);
  await disconnectDatabase().catch(() => undefined);
  process.exit(1);
});
