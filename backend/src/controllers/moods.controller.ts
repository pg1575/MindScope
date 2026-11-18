import type { Request, Response } from "express";
import { currentUserId } from "../middleware/auth";
import * as moods from "../services/mood.service";
import { AppError } from "../utils/AppError";
import { parseOrThrow } from "../utils/parse";
import { createMoodSchema, moodQuerySchema, objectId, updateMoodSchema } from "../validation/schemas";

const idFrom = (req: Request) => {
  const result = objectId.safeParse(req.params.id);
  if (!result.success) throw AppError.notFound("We couldn't find that mood entry.");
  return result.data;
};

export function options(_req: Request, res: Response) {
  res.json(moods.moodOptions());
}

export async function list(req: Request, res: Response) {
  const query = parseOrThrow(moodQuerySchema, req.query);
  res.json({ items: await moods.listMoods(currentUserId(req), query) });
}

export async function create(req: Request, res: Response) {
  const input = parseOrThrow(createMoodSchema, req.body);
  res.status(201).json({ entry: await moods.createMood(currentUserId(req), input) });
}

export async function update(req: Request, res: Response) {
  const patch = parseOrThrow(updateMoodSchema, req.body);
  res.json({ entry: await moods.updateMood(currentUserId(req), idFrom(req), patch) });
}

export async function remove(req: Request, res: Response) {
  await moods.deleteMood(currentUserId(req), idFrom(req));
  res.status(204).end();
}
