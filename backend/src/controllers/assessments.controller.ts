import type { Request, Response } from "express";
import { currentUserId } from "../middleware/auth";
import * as assessments from "../services/assessment.service";
import { AppError } from "../utils/AppError";
import { parseOrThrow } from "../utils/parse";
import { objectId, resultsQuerySchema, submitAssessmentSchema } from "../validation/schemas";

const idFrom = (req: Request) => {
  const result = objectId.safeParse(req.params.id);
  if (!result.success) throw AppError.notFound("We couldn't find that check-in result.");
  return result.data;
};

export function listDefinitions(_req: Request, res: Response) {
  res.json({ items: assessments.listDefinitions() });
}

export function getDefinition(req: Request, res: Response) {
  res.json({ assessment: assessments.publicDefinition(assessments.requireDefinition(String(req.params.type))) });
}

export async function submit(req: Request, res: Response) {
  const { answers } = parseOrThrow(submitAssessmentSchema, req.body);
  const result = await assessments.submitAssessment(currentUserId(req), String(req.params.type), answers);
  res.status(201).json({ result });
}

export async function listResults(req: Request, res: Response) {
  const query = parseOrThrow(resultsQuerySchema, req.query);
  res.json({ items: await assessments.listResults(currentUserId(req), query) });
}

export async function getResult(req: Request, res: Response) {
  res.json({ result: await assessments.getResult(currentUserId(req), idFrom(req)) });
}

export async function deleteResult(req: Request, res: Response) {
  await assessments.deleteResult(currentUserId(req), idFrom(req));
  res.status(204).end();
}
