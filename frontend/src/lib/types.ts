/**
 * Shapes of the API responses. These mirror the backend's DTOs
 * (backend/src/services/*.ts): if you change one side, update the other.
 */

export type Tone = "positive" | "neutral" | "attention" | "support";
export type AssessmentType = "who5" | "pss10" | "factors";

export interface User {
  id: string;
  name: string;
  email: string;
  preferences: { aiPersonalisation: boolean };
  createdAt: string;
}

export interface Band {
  key: string;
  label: string;
  tone: Tone;
  min: number;
  max: number;
}

export interface Question {
  id: string;
  text: string;
  options: { value: number; label: string }[];
  category?: string;
}

export interface AssessmentSummary {
  type: AssessmentType;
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
  meaningfulChange: number;
  bands: Band[];
  questionCount: number;
}

export interface AssessmentDefinition extends AssessmentSummary {
  questions: Question[];
}

export interface ResultSummary {
  id: string;
  type: AssessmentType;
  shortTitle: string;
  score: number;
  maxScore: number;
  band: { key: string; label: string; tone: Tone };
  createdAt: string;
}

export interface Strategy {
  id: string;
  title: string;
  category: string;
  minutes: number;
  summary: string;
  steps: string[];
  whyItHelps: string;
  interactive?: "breathing-box" | "breathing-exhale" | "grounding";
}

export interface FocusArea {
  id: string;
  label: string;
  title: string;
  strain: number | null;
  sensitive: boolean;
  strategies: Strategy[];
  datasetContext: { r: number; statement: string } | null;
}

export interface ResultView extends ResultSummary {
  title: string;
  scoreLabel: string;
  higherIsBetter: boolean;
  validated: boolean;
  attribution: string;
  bands: Band[];
  details: {
    raw?: number;
    factors?: { id: string; label: string; category: string; strain: number }[];
    categories?: { key: string; label: string; strain: number }[];
  };
  interpretation: { headline: string; summary: string; points: string[]; showSupport: boolean };
  change: { previousScore: number; previousAt: string; delta: number; meaningful: boolean; improved: boolean | null } | null;
  strategies: Strategy[];
  focusAreas: FocusArea[];
}

export interface MoodEntry {
  id: string;
  mood: number;
  tags: string[];
  note: string;
  loggedAt: string;
}

export interface MoodOptions {
  scale: { value: number; label: string; emoji: string }[];
  tags: { id: string; label: string }[];
  noteMax: number;
}

export interface Dashboard {
  range: { days: number; timeZone: string; from: string | null; to: string | null };
  latest: Partial<Record<AssessmentType, ResultSummary & { previousScore: number | null }>>;
  trends: Record<AssessmentType, { id: string; score: number; createdAt: string }[]>;
  mood: {
    entries: number;
    average: number | null;
    daily: { date: string; average: number | null; count: number }[];
    /** Last 84 days (12 weeks), oldest first, regardless of the selected range. */
    calendar: { date: string; average: number | null; count: number }[];
    /** How mood differs on days with each tag (own entries only, 3+ entries each way). */
    patterns: { tag: string; label: string; count: number; avgWith: number; avgWithout: number; difference: number }[];
    distribution: number[];
    topTags: { id: string; label: string; count: number }[];
    streak: number;
    lastLoggedAt: string | null;
    loggedToday: boolean;
  };
  totals: { checkIns: number; moodEntries: number };
}

export interface Recommendation {
  id: string;
  title: string;
  reason: string;
  priority: 1 | 2 | 3;
  strategies: Strategy[];
  showSupport?: boolean;
  action?: { label: string; href: string };
  datasetContext?: { statement: string; r: number } | null;
}

export interface AiRecommendations {
  summary: string;
  suggestions: { title: string; why: string; steps: string[] }[];
  model: string;
  generatedAt: string;
}

export interface Helpline {
  id: string;
  name: string;
  organisation: string;
  phone: string;
  altPhone?: string;
  email?: string;
  hours: string;
  description: string;
  website?: string;
  primary?: boolean;
}

export interface ResourcesResponse {
  campus: { id: string; name: string; description: string; showContact: boolean; phone: string; email: string; location: string };
  links: { id: string; title: string; source: string; url: string; description: string }[];
  strategyCategories: { id: string; label: string }[];
  strategies: Strategy[];
}

export interface SavedStrategy {
  id: string;
  kind: "library" | "assistant";
  strategyId: string | null;
  title: string;
  content: string;
  createdAt: string;
}

export type ChatReply =
  | { type: "ai"; text: string; model: string; personalised: boolean }
  | { type: "library"; reason: string; text: string; strategies: Strategy[] }
  | {
      type: "crisis";
      title: string;
      text: string;
      contacts: { id: string; name: string; phone: string; hours: string }[];
      footnote: string;
    };

export interface InsightVariable {
  name: string;
  label: string;
  category: string;
  description: string;
  binary: boolean;
  ambiguous: boolean;
  min: number;
  max: number;
  mean: number;
  median: number;
  std: number;
  rWithStress: number;
  spearmanWithStress: number;
  strength: string;
  direction: string;
}

export interface Insights {
  schemaVersion: number;
  meta: {
    datasetName: string;
    fileName: string;
    platform: string;
    owner: string;
    licence: string;
    sourceNote: string;
    rows: number;
    columns: number;
    featureCount: number;
    generatedAt: string;
    pipelineVersion: string;
  };
  validation: { passed: boolean; checks: { id: string; label: string; passed: boolean; detail: string }[] };
  categories: { key: string; label: string; variables: string[] }[];
  variables: InsightVariable[];
  stressLevels: { level: number; label: string; count: number; percent: number }[];
  correlations: {
    withStress: { variable: string; label: string; category: string; r: number; strength: string; direction: string }[];
    keyVariables: string[];
    keyMatrix: number[][];
    allVariables: string[];
    fullMatrix: number[][];
  };
  meansByLevel: { variable: string; label: string; category: string; min: number; max: number; means: number[]; normalised: number[] }[];
  categorySummary: { category: string; label: string; meanAbsR: number; strongestLabel: string; strongestR: number }[];
  explorer: Record<string, { label: string; values: number[]; counts: number[]; levelCounts: number[][]; levelShares: (number[] | null)[] }>;
  findings: { id: string; title: string; body: string; variables: string[] }[];
  limitations: string[];
}

export interface SupportPlan {
  warningSigns: string[];
  copingSteps: string[];
  distractions: string[];
  contacts: { name: string; phone: string }[];
  reasons: string[];
  updatedAt: string | null;
}
