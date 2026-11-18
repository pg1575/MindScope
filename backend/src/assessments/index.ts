/**
 * Assessment registry. To add a new check-in:
 *   1. create a definition file like who5.ts (questions, bands, score, interpret)
 *   2. add its type to ASSESSMENT_TYPES in models/AssessmentResult.ts
 *   3. register it below. The API and the frontend pick it up automatically.
 * To switch a check-in off (e.g. if a licence lapses), remove it from ENABLED.
 */
import type { AssessmentType } from "../models";
import { factorCheck } from "./factorCheck";
import { pss10 } from "./pss10";
import type { AssessmentDefinition } from "./types";
import { who5 } from "./who5";

const REGISTRY: Record<AssessmentType, AssessmentDefinition> = {
  who5,
  pss10,
  factors: factorCheck,
};

const ENABLED: AssessmentType[] = ["who5", "pss10", "factors"];

export function listAssessments(): AssessmentDefinition[] {
  return ENABLED.map((type) => REGISTRY[type]);
}

export function getAssessment(type: string): AssessmentDefinition | undefined {
  return (ENABLED as string[]).includes(type) ? REGISTRY[type as AssessmentType] : undefined;
}

export type { AssessmentDefinition } from "./types";
