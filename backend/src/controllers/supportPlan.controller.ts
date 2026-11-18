import type { Request, Response } from "express";
import { currentUserId } from "../middleware/auth";
import { getPlan, savePlan } from "../services/supportPlan.service";
import { parseOrThrow } from "../utils/parse";
import { supportPlanSchema } from "../validation/schemas";

export async function get(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store");
  res.json({ plan: await getPlan(currentUserId(req)) });
}

export async function save(req: Request, res: Response) {
  const input = parseOrThrow(supportPlanSchema, req.body);
  res.json({ plan: await savePlan(currentUserId(req), input) });
}
