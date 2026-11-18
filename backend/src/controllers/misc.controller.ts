import type { Request, Response } from "express";
import { env } from "../config/env";
import { databaseState } from "../config/db";
import { CAMPUS_SUPPORT, HELPLINES, TRACKABLE_RESOURCE_IDS, TRUSTED_LINKS } from "../content/resources";
import { STRATEGIES, STRATEGY_CATEGORIES } from "../content/strategies";
import { currentUserId } from "../middleware/auth";
import { getAiClient } from "../services/ai/client";
import * as coping from "../services/coping.service";
import { getDashboard } from "../services/dashboard.service";
import { submitFeedback } from "../services/feedback.service";
import { getInsights, insightsStatus } from "../services/insights.service";
import { METRIC_KEYS, track } from "../services/metrics.service";
import { getAiRecommendations, getRecommendations } from "../services/recommendation.service";
import { toStrategyDTO } from "../services/strategyDto";
import { AppError } from "../utils/AppError";
import { parseOrThrow } from "../utils/parse";
import {
  chatSchema,
  dashboardQuerySchema,
  feedbackSchema,
  objectId,
  resourceClickSchema,
  saveStrategySchema,
} from "../validation/schemas";

export async function health(_req: Request, res: Response) {
  res.json({
    status: "ok",
    database: databaseState(),
    insights: await insightsStatus(),
    ai: { configured: getAiClient().configured, model: env.GEMINI_MODEL, fallbackModel: env.GEMINI_FALLBACK_MODEL },
    time: new Date().toISOString(),
  });
}

export async function dashboard(req: Request, res: Response) {
  const query = parseOrThrow(dashboardQuerySchema, req.query);
  res.json(await getDashboard(currentUserId(req), { days: query.days, timeZone: query.tz }));
}

export async function insights(_req: Request, res: Response) {
  res.setHeader("Cache-Control", "public, max-age=300");
  res.json(await getInsights());
}

export function resources(_req: Request, res: Response) {
  res.json({
    helplines: HELPLINES,
    campus: CAMPUS_SUPPORT,
    links: TRUSTED_LINKS,
    strategyCategories: STRATEGY_CATEGORIES,
    strategies: STRATEGIES.map(toStrategyDTO),
  });
}

export function resourceClick(req: Request, res: Response) {
  const { resourceId } = parseOrThrow(resourceClickSchema, req.body);
  if (TRACKABLE_RESOURCE_IDS.has(resourceId)) track(METRIC_KEYS.resourceClick(resourceId));
  res.status(204).end();
}

export async function recommendations(req: Request, res: Response) {
  res.json(await getRecommendations(currentUserId(req)));
}

export async function aiRecommendations(req: Request, res: Response) {
  res.json(await getAiRecommendations(currentUserId(req)));
}

export async function chat(req: Request, res: Response) {
  const input = parseOrThrow(chatSchema, req.body);
  res.json({ reply: await coping.chat(currentUserId(req), input) });
}

export async function listSaved(req: Request, res: Response) {
  res.json({ items: await coping.listSaved(currentUserId(req)) });
}

export async function saveStrategy(req: Request, res: Response) {
  const input = parseOrThrow(saveStrategySchema, req.body);
  const userId = currentUserId(req);
  const saved =
    "strategyId" in input
      ? await coping.saveLibraryStrategy(userId, input.strategyId)
      : await coping.saveAssistantReply(userId, input);
  res.status(201).json({ saved });
}

export async function deleteSaved(req: Request, res: Response) {
  const id = objectId.safeParse(req.params.id);
  if (!id.success) throw AppError.notFound("We couldn't find that saved strategy.");
  await coping.deleteSaved(currentUserId(req), id.data);
  res.status(204).end();
}

export async function feedback(req: Request, res: Response) {
  await submitFeedback(parseOrThrow(feedbackSchema, req.body));
  res.status(201).json({ ok: true });
}
