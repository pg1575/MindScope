import { Types } from "mongoose";
import { getAssessment, listAssessments, type AssessmentDefinition } from "../assessments";
import { FACTOR_ITEMS } from "../assessments/factorCheck";
import { AssessmentResult, AssessmentResultDocument, AssessmentType } from "../models";
import { AppError } from "../utils/AppError";
import { getAssociation } from "./insights.service";
import { METRIC_KEYS, track } from "./metrics.service";
import { strategiesFor } from "./strategyDto";

/** The definition without its scoring functions, safe to send to the browser. */
export function publicDefinition(def: AssessmentDefinition) {
  return {
    type: def.type,
    title: def.title,
    shortTitle: def.shortTitle,
    measures: def.measures,
    description: def.description,
    timeframe: def.timeframe,
    minutes: def.minutes,
    instructions: def.instructions,
    scoreLabel: def.scoreLabel,
    higherIsBetter: def.higherIsBetter,
    validated: def.validated,
    attribution: def.attribution,
    meaningfulChange: def.meaningfulChange,
    bands: def.bands,
    questionCount: def.questions.length,
    questions: def.questions,
  };
}

export function listDefinitions() {
  return listAssessments().map((def) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { questions, ...summary } = publicDefinition(def);
    return summary;
  });
}

export function requireDefinition(type: string): AssessmentDefinition {
  const def = getAssessment(type);
  if (!def) throw AppError.notFound("That check-in doesn't exist.");
  return def;
}

/** Every answer must be one of the options offered for its question. */
export function validateAnswers(def: AssessmentDefinition, answers: number[]): void {
  if (answers.length !== def.questions.length) {
    throw AppError.badRequest(`Please answer all ${def.questions.length} questions.`, {
      answers: `Expected ${def.questions.length} answers, received ${answers.length}.`,
    });
  }
  answers.forEach((answer, index) => {
    const allowed = def.questions[index].options.map((option) => option.value);
    if (!allowed.includes(answer)) {
      throw AppError.badRequest("One of the answers isn't a valid option.", {
        [`answers.${index}`]: `Must be one of ${allowed.join(", ")}.`,
      });
    }
  });
}

export function summariseResult(doc: AssessmentResultDocument) {
  const def = getAssessment(doc.type);
  return {
    id: doc.id as string,
    type: doc.type,
    shortTitle: def?.shortTitle ?? doc.type,
    score: doc.score,
    maxScore: doc.maxScore,
    band: { key: doc.band.key, label: doc.band.label, tone: doc.band.tone },
    createdAt: (doc.get("createdAt") as Date).toISOString(),
  };
}

export type ResultSummary = ReturnType<typeof summariseResult>;

async function buildResultView(doc: AssessmentResultDocument, previous: AssessmentResultDocument | null) {
  const def = requireDefinition(doc.type);
  const outcome = {
    score: doc.score,
    maxScore: doc.maxScore,
    band: { key: doc.band.key, label: doc.band.label, tone: doc.band.tone },
    details: (doc.details ?? {}) as Record<string, unknown>,
  };
  const interpretation = def.interpret(outcome);

  let change = null;
  if (previous) {
    const delta = doc.score - previous.score;
    change = {
      previousScore: previous.score,
      previousAt: (previous.get("createdAt") as Date).toISOString(),
      delta,
      meaningful: Math.abs(delta) >= def.meaningfulChange,
      improved: delta === 0 ? null : def.higherIsBetter ? delta > 0 : delta < 0,
    };
  }

  // Factor check: link each focus area to the matching dataset pattern (aggregate context, not about the student).
  const focusIds = (outcome.details.focusAreas as string[] | undefined) ?? [];
  const factorDetails = (outcome.details.factors as { id: string; strain: number }[] | undefined) ?? [];
  const focusAreas = await Promise.all(
    focusIds.map(async (id) => {
      const item = FACTOR_ITEMS.find((f) => f.id === id);
      if (!item) return null;
      const association = item.sensitive ? null : await getAssociation(item.datasetVariable);
      return {
        id: item.id,
        label: item.label,
        title: item.focusTitle,
        strain: factorDetails.find((f) => f.id === id)?.strain ?? null,
        sensitive: Boolean(item.sensitive),
        strategies: strategiesFor(item.strategyIds),
        datasetContext: association ? { r: association.r, statement: association.statement } : null,
      };
    }),
  );

  return {
    ...summariseResult(doc),
    title: def.title,
    scoreLabel: def.scoreLabel,
    higherIsBetter: def.higherIsBetter,
    validated: def.validated,
    attribution: def.attribution,
    bands: def.bands,
    details: outcome.details,
    interpretation,
    change,
    strategies: strategiesFor(interpretation.strategyIds),
    focusAreas: focusAreas.filter(Boolean),
  };
}

export type ResultView = Awaited<ReturnType<typeof buildResultView>>;

async function previousResult(userId: string, type: AssessmentType, before: Date) {
  return AssessmentResult.findOne({ user: userId, type, createdAt: { $lt: before } }).sort({ createdAt: -1 });
}

export async function submitAssessment(userId: string, type: string, answers: number[]): Promise<ResultView> {
  const def = requireDefinition(type);
  validateAnswers(def, answers);
  const outcome = def.score(answers);
  const doc = await AssessmentResult.create({
    user: new Types.ObjectId(userId),
    type: def.type,
    answers,
    score: outcome.score,
    maxScore: outcome.maxScore,
    band: outcome.band,
    details: outcome.details,
    definitionVersion: def.version,
  });
  track(METRIC_KEYS.assessmentCompleted(def.type));
  const previous = await previousResult(userId, def.type, doc.get("createdAt") as Date);
  return buildResultView(doc, previous);
}

export async function getResult(userId: string, resultId: string): Promise<ResultView> {
  const doc = await AssessmentResult.findOne({ _id: resultId, user: userId });
  if (!doc) throw AppError.notFound("We couldn't find that check-in result.");
  const previous = await previousResult(userId, doc.type, doc.get("createdAt") as Date);
  return buildResultView(doc, previous);
}

export async function listResults(userId: string, options: { type?: string; limit: number }) {
  const filter: Record<string, unknown> = { user: userId };
  if (options.type) filter.type = options.type;
  const docs = await AssessmentResult.find(filter).sort({ createdAt: -1 }).limit(options.limit);
  return docs.map(summariseResult);
}

export async function deleteResult(userId: string, resultId: string): Promise<void> {
  const { deletedCount } = await AssessmentResult.deleteOne({ _id: resultId, user: userId });
  if (!deletedCount) throw AppError.notFound("We couldn't find that check-in result.");
}

/** Latest result per type (plus the one before it), used by the dashboard and recommendations. */
export async function latestByType(userId: string) {
  const out: Record<string, { latest: AssessmentResultDocument; previous: AssessmentResultDocument | null }> = {};
  for (const def of listAssessments()) {
    const docs = await AssessmentResult.find({ user: userId, type: def.type }).sort({ createdAt: -1 }).limit(2);
    if (docs[0]) out[def.type] = { latest: docs[0], previous: docs[1] ?? null };
  }
  return out;
}
