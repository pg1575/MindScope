/**
 * Recommendation Service (architecture diagram): combines pre-calculated scores,
 * mood history and dataset insights into tailored suggestions.
 *
 * getRecommendations() is rule-based and always available (no AI needed).
 * getAiRecommendations() asks Gemini to personalise, only if the student opted in.
 */
import { z } from "zod";
import { FACTOR_ITEMS } from "../assessments/factorCheck";
import { MoodEntry, User } from "../models";
import { AppError } from "../utils/AppError";
import { daysAgo } from "../utils/dates";
import { AiUnavailableError, getAiClient } from "./ai/client";
import { buildPersonalContext } from "./ai/context";
import { RECOMMENDATION_SCHEMA, RECOMMENDATION_SYSTEM_PROMPT } from "./ai/prompts";
import { latestByType } from "./assessment.service";
import { getAssociation } from "./insights.service";
import { hasPlan } from "./supportPlan.service";
import { StrategyDTO, strategiesFor } from "./strategyDto";

export interface Recommendation {
  id: string;
  title: string;
  reason: string;
  priority: 1 | 2 | 3;
  strategies: StrategyDTO[];
  showSupport?: boolean;
  action?: { label: string; href: string };
  datasetContext?: { statement: string; r: number } | null;
}

const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const daysSince = (date: Date) => (Date.now() - date.getTime()) / 86_400_000;

export async function getRecommendations(userId: string) {
  const [latest, moods] = await Promise.all([
    latestByType(userId),
    MoodEntry.find({ user: userId, loggedAt: { $gte: daysAgo(14) } }).sort({ loggedAt: -1 }),
  ]);
  const items: Recommendation[] = [];

  if (!Object.keys(latest).length && !moods.length) {
    items.push(
      {
        id: "first-check-in",
        title: "Start with a one-minute check-in",
        reason: "A quick well-being check gives you a starting point to compare against later.",
        priority: 1,
        strategies: [],
        action: { label: "Take the well-being check-in", href: "/check-ins/who5" },
      },
      {
        id: "first-mood",
        title: "Log how you're feeling today",
        reason: "A few seconds a day is enough to start seeing patterns in your mood.",
        priority: 2,
        strategies: [],
        action: { label: "Log your mood", href: "/mood" },
      },
    );
    return { generatedAt: new Date().toISOString(), items };
  }

  const who5 = latest.who5?.latest;
  if (who5 && who5.band.tone !== "positive") {
    items.push({
      id: "who5-support",
      title: "Talk to someone you trust",
      reason: `Your latest well-being score (${who5.score}/100) is in the "${who5.band.label.toLowerCase()}" range.`,
      priority: 1,
      showSupport: true,
      strategies: strategiesFor(["reach-out", "self-compassion"]),
    });
  }

  const pss = latest.pss10?.latest;
  if (pss && pss.band.key !== "low") {
    items.push({
      id: "pss-calm",
      title: pss.band.key === "high" ? "Lower the pressure, one step at a time" : "Build in small resets",
      reason: `Your perceived stress (${pss.score}/40) is in the ${pss.band.key} reference range.`,
      priority: pss.band.key === "high" ? 1 : 2,
      strategies: strategiesFor(pss.band.key === "high" ? ["box-breathing", "task-breakdown"] : ["box-breathing", "worry-time"]),
    });
  }

  const factors = latest.factors?.latest;
  const focusIds = ((factors?.details as { focusAreas?: string[] })?.focusAreas ?? []).slice(0, 2);
  for (const id of focusIds) {
    const item = FACTOR_ITEMS.find((f) => f.id === id);
    if (!item) continue;
    const association = item.sensitive ? null : await getAssociation(item.datasetVariable);
    items.push({
      id: `factor-${id}`,
      title: item.focusTitle,
      reason: `"${item.label}" was one of the areas weighing on you most in your last stress-factors check.`,
      priority: item.sensitive ? 1 : 2,
      showSupport: Boolean(item.sensitive),
      strategies: strategiesFor(item.strategyIds),
      datasetContext: association ? { statement: association.statement, r: association.r } : null,
    });
  }

  const lastWeek = moods.filter((m) => m.loggedAt >= daysAgo(7)).map((m) => m.mood);
  const weekBefore = moods.filter((m) => m.loggedAt < daysAgo(7)).map((m) => m.mood);
  if (lastWeek.length >= 3 && average(lastWeek) <= 2.5) {
    items.push({
      id: "mood-low",
      title: "Your recent moods have been low",
      reason: `Your average mood this week is ${average(lastWeek).toFixed(1)} out of 5.`,
      priority: 1,
      showSupport: true,
      strategies: strategiesFor(["reach-out", "movement-break"]),
    });
  } else if (lastWeek.length >= 2 && weekBefore.length >= 2 && average(weekBefore) - average(lastWeek) >= 0.8) {
    items.push({
      id: "mood-dip",
      title: "Your mood has dipped this week",
      reason: `Your average went from ${average(weekBefore).toFixed(1)} to ${average(lastWeek).toFixed(1)} out of 5.`,
      priority: 2,
      strategies: strategiesFor(["self-compassion", "sleep-wind-down"]),
    });
  }

  if (items.some((item) => item.showSupport) && !(await hasPlan(userId))) {
    items.push({
      id: "support-plan",
      title: "Make a plan for tough moments",
      reason: "Writing down your warning signs, what helps and who to call makes them easier to reach for when things feel heavy.",
      priority: 2,
      strategies: [],
      action: { label: "Create your support plan", href: "/support-plan" },
    });
  }

  if (!factors) {
    items.push({
      id: "nudge-factors",
      title: "Find out what's weighing on you",
      reason: "The stress-factors check shows which areas of student life add most to your stress.",
      priority: 3,
      strategies: [],
      action: { label: "Take the stress-factors check", href: "/check-ins/factors" },
    });
  }
  const newest = Object.values(latest)
    .map((entry) => entry.latest.get("createdAt") as Date)
    .sort((a, b) => b.getTime() - a.getTime())[0];
  if (newest && daysSince(newest) > 14) {
    items.push({
      id: "nudge-retake",
      title: "It's been a while since your last check-in",
      reason: "Checking in every two weeks makes changes easier to spot.",
      priority: 3,
      strategies: [],
      action: { label: "Choose a check-in", href: "/check-ins" },
    });
  }
  if (!moods.length || daysSince(moods[0].loggedAt) > 3) {
    items.push({
      id: "nudge-mood",
      title: "Log how you're feeling today",
      reason: "Regular mood entries make your trends more meaningful.",
      priority: 3,
      strategies: [],
      action: { label: "Log your mood", href: "/mood" },
    });
  }

  const unique = items.filter((item, index) => items.findIndex((other) => other.id === item.id) === index);
  unique.sort((a, b) => a.priority - b.priority);
  return { generatedAt: new Date().toISOString(), items: unique.slice(0, 5) };
}

const AiRecommendationSchema = z.object({
  summary: z.string().min(1).max(600),
  suggestions: z
    .array(
      z.object({
        title: z.string().min(1).max(80),
        why: z.string().min(1).max(320),
        steps: z.array(z.string().min(1).max(220)).min(1).max(4),
      }),
    )
    .min(1)
    .max(3),
});

export async function getAiRecommendations(userId: string) {
  const user = await User.findById(userId).select("preferences");
  if (!user?.preferences?.aiPersonalisation) {
    throw AppError.forbidden("Turn on AI personalisation in Settings to use this.");
  }
  const context = await buildPersonalContext(userId);
  if (!context.hasData) {
    throw AppError.badRequest("Complete a check-in or log a few moods first, so there's something to personalise.");
  }
  const ai = getAiClient();
  if (!ai.configured) {
    throw new AppError(503, "AI_UNAVAILABLE", "AI personalisation isn't set up on this server. Your regular suggestions are below.");
  }

  let raw: string;
  let model: string;
  try {
    const reply = await ai.generate({
      systemInstruction: RECOMMENDATION_SYSTEM_PROMPT,
      messages: [{ role: "user", text: context.text }],
      jsonSchema: RECOMMENDATION_SCHEMA,
      temperature: 0.5,
    });
    raw = reply.text;
    model = reply.model;
  } catch (error) {
    if (error instanceof AiUnavailableError) {
      throw new AppError(503, "AI_UNAVAILABLE", "The AI assistant is busy right now. Your regular suggestions are below.");
    }
    throw error;
  }

  const cleaned = raw.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
  let parsed: z.infer<typeof AiRecommendationSchema>;
  try {
    parsed = AiRecommendationSchema.parse(JSON.parse(cleaned));
  } catch {
    throw new AppError(502, "AI_BAD_RESPONSE", "The AI reply wasn't usable this time. Please try again.");
  }
  return { ...parsed, model, generatedAt: new Date().toISOString() };
}
