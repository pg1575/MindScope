import type { AssessmentType } from "../models";

export type Tone = "positive" | "neutral" | "attention" | "support";

export interface AnswerOption {
  value: number;
  label: string;
}

export interface Question {
  id: string;
  text: string;
  options: AnswerOption[];
  /** Factor check only: which category and dataset variable this question maps to. */
  category?: string;
  datasetVariable?: string;
}

export interface Band {
  key: string;
  label: string;
  tone: Tone;
  min: number;
  max: number;
}

export interface ScoreOutcome {
  score: number;
  maxScore: number;
  band: { key: string; label: string; tone: Tone };
  details: Record<string, unknown>;
}

export interface Interpretation {
  headline: string;
  summary: string;
  points: string[];
  showSupport: boolean;
  strategyIds: string[];
}

export interface AssessmentDefinition {
  type: AssessmentType;
  version: number;
  title: string;
  shortTitle: string;
  measures: string;
  description: string;
  timeframe: string;
  minutes: number;
  instructions: string;
  scoreLabel: string;
  higherIsBetter: boolean;
  validated: boolean;
  attribution: string;
  /** A change at least this big between two check-ins is described as meaningful. */
  meaningfulChange: number;
  bands: Band[];
  questions: Question[];
  score(answers: number[]): ScoreOutcome;
  interpret(outcome: ScoreOutcome): Interpretation;
}

export function bandFor(bands: Band[], score: number): Band {
  const band = bands.find((b) => score >= b.min && score <= b.max);
  if (!band) throw new Error(`No band covers score ${score}`);
  return band;
}
