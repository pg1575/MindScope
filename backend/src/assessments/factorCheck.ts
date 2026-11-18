/**
 * MindScope Stress Factors Check (original, not a validated clinical scale).
 *
 * Thirteen questions mirroring factors in the public dataset, so results can be
 * linked to dataset-level patterns (gap G5) while the two stay clearly separate
 * (gap G3). Each answer is 0–4; "protective" items are reversed so that a higher
 * strain always means "weighing on you more".
 */
import { AssessmentDefinition, Band, bandFor, Question } from "./types";

type Direction = "risk" | "protective";

export interface FactorItem {
  id: string;
  label: string;
  category: "psychological" | "physiological" | "academic" | "social" | "environmental";
  datasetVariable: string;
  direction: Direction;
  text: string;
  options: [string, string, string, string, string];
  focusTitle: string;
  strategyIds: string[];
  /** Areas where human support matters more than self-help tips. */
  sensitive?: boolean;
}

const FREQUENCY: FactorItem["options"] = ["Never", "Rarely", "Sometimes", "Often", "Very often"];
const AMOUNT: FactorItem["options"] = ["Not at all", "Slightly", "Somewhat", "Quite", "Very"];

export const FACTOR_ITEMS: FactorItem[] = [
  {
    id: "sleep_quality",
    label: "Sleep quality",
    category: "physiological",
    datasetVariable: "sleep_quality",
    direction: "protective",
    text: "How would you rate your sleep quality?",
    options: ["Very poor", "Poor", "Okay", "Good", "Very good"],
    focusTitle: "Protect your sleep",
    strategyIds: ["sleep-wind-down", "longer-exhale"],
  },
  {
    id: "headache",
    label: "Headaches and tension",
    category: "physiological",
    datasetVariable: "headache",
    direction: "risk",
    text: "How often have you had headaches or physical tension, like a tight neck or shoulders?",
    options: FREQUENCY,
    focusTitle: "Ease physical tension",
    strategyIds: ["muscle-release", "movement-break"],
  },
  {
    id: "study_load",
    label: "Study load",
    category: "academic",
    datasetVariable: "study_load",
    direction: "risk",
    text: "How heavy has your study load felt?",
    options: ["Very light", "Light", "Manageable", "Heavy", "Overwhelming"],
    focusTitle: "Make your workload manageable",
    strategyIds: ["task-breakdown", "focus-sprints"],
  },
  {
    id: "academic_performance",
    label: "Satisfaction with studies",
    category: "academic",
    datasetVariable: "academic_performance",
    direction: "protective",
    text: "How satisfied are you with how your studies are going?",
    options: ["Very dissatisfied", "Dissatisfied", "Neutral", "Satisfied", "Very satisfied"],
    focusTitle: "Get your studies back on track",
    strategyIds: ["task-breakdown", "ask-for-help"],
  },
  {
    id: "teacher_student_relationship",
    label: "Asking teachers for help",
    category: "academic",
    datasetVariable: "teacher_student_relationship",
    direction: "protective",
    text: "How comfortable do you feel asking your teachers or faculty for help?",
    options: AMOUNT,
    focusTitle: "Make it easier to ask for help",
    strategyIds: ["ask-for-help"],
  },
  {
    id: "future_career_concerns",
    label: "Career worries",
    category: "academic",
    datasetVariable: "future_career_concerns",
    direction: "risk",
    text: "How often do you worry about your future career?",
    options: FREQUENCY,
    focusTitle: "Turn career worry into action",
    strategyIds: ["career-next-step", "worry-time"],
  },
  {
    id: "social_support",
    label: "Support from others",
    category: "social",
    datasetVariable: "social_support",
    direction: "protective",
    text: "How supported do you feel by friends or family?",
    options: AMOUNT,
    focusTitle: "Lean on your people",
    strategyIds: ["reach-out", "self-compassion"],
  },
  {
    id: "peer_pressure",
    label: "Peer pressure",
    category: "social",
    datasetVariable: "peer_pressure",
    direction: "risk",
    text: "How much pressure do you feel to keep up with your peers?",
    options: ["None", "A little", "Some", "A lot", "An overwhelming amount"],
    focusTitle: "Ease the pressure to compare",
    strategyIds: ["comparison-reset", "self-compassion"],
  },
  {
    id: "bullying",
    label: "Bullying or ragging",
    category: "social",
    datasetVariable: "bullying",
    direction: "risk",
    text: "How often have you experienced bullying, ragging or being deliberately left out?",
    options: FREQUENCY,
    focusTitle: "You deserve to feel safe and respected",
    strategyIds: ["reach-out"],
    sensitive: true,
  },
  {
    id: "living_conditions",
    label: "Living and study space",
    category: "environmental",
    datasetVariable: "living_conditions",
    direction: "protective",
    text: "How suitable is the place where you live and study (space, noise, comfort)?",
    options: ["Very unsuitable", "Unsuitable", "Okay", "Suitable", "Very suitable"],
    focusTitle: "Improve your study space",
    strategyIds: ["study-space-reset", "focus-sprints"],
  },
  {
    id: "safety",
    label: "Feeling safe",
    category: "environmental",
    datasetVariable: "safety",
    direction: "protective",
    text: "How safe do you feel where you live and study?",
    options: AMOUNT,
    focusTitle: "Talk to someone about feeling unsafe",
    strategyIds: ["reach-out"],
    sensitive: true,
  },
  {
    id: "basic_needs",
    label: "Basic needs",
    category: "environmental",
    datasetVariable: "basic_needs",
    direction: "protective",
    text: "How well are your basic needs, like food, rest and money for essentials, being met?",
    options: ["Not at all", "Poorly", "Somewhat", "Well", "Very well"],
    focusTitle: "Get support with the basics",
    strategyIds: ["reach-out"],
    sensitive: true,
  },
  {
    id: "self_esteem",
    label: "Self-confidence",
    category: "psychological",
    datasetVariable: "self_esteem",
    direction: "protective",
    text: "How confident have you felt in yourself and your abilities lately?",
    options: AMOUNT,
    focusTitle: "Be kinder to yourself",
    strategyIds: ["self-compassion", "thought-reframe"],
  },
];

const BANDS: Band[] = [
  { key: "low", label: "Low strain", tone: "positive", min: 0, max: 33 },
  { key: "moderate", label: "Moderate strain", tone: "neutral", min: 34, max: 66 },
  { key: "high", label: "High strain", tone: "attention", min: 67, max: 100 },
];

const CATEGORY_LABELS: Record<FactorItem["category"], string> = {
  psychological: "Psychological",
  physiological: "Physiological",
  academic: "Academic",
  social: "Social",
  environmental: "Environmental",
};

export function strainFor(item: FactorItem, answer: number): number {
  return item.direction === "risk" ? answer : 4 - answer;
}

const questions: Question[] = FACTOR_ITEMS.map((item) => ({
  id: item.id,
  text: item.text,
  options: item.options.map((label, value) => ({ value, label })),
  category: item.category,
  datasetVariable: item.datasetVariable,
}));

export const factorCheck: AssessmentDefinition = {
  type: "factors",
  version: 1,
  title: "Stress Factors Check",
  shortTitle: "Stress factors",
  measures: "Sources of strain",
  description:
    "Thirteen quick questions about sleep, studies, people and your surroundings, the same kinds of factors found in the public student-stress dataset.",
  timeframe: "Over the last two weeks",
  minutes: 2,
  instructions: "Answer based on the last two weeks. There are no right or wrong answers.",
  scoreLabel: "Overall strain (0–100, lower is better)",
  higherIsBetter: false,
  validated: false,
  attribution:
    "Designed for MindScope (not a validated clinical scale). Questions mirror factor categories in the public Student Stress Level Dataset.",
  meaningfulChange: 15,
  bands: BANDS,
  questions,

  score(answers) {
    const factors = FACTOR_ITEMS.map((item, index) => ({
      id: item.id,
      label: item.label,
      category: item.category,
      datasetVariable: item.datasetVariable,
      answer: answers[index],
      strain: strainFor(item, answers[index]),
    }));
    const average = factors.reduce((sum, f) => sum + f.strain, 0) / factors.length;
    const score = Math.round((average / 4) * 100);
    const band = bandFor(BANDS, score);

    const categories = (Object.keys(CATEGORY_LABELS) as FactorItem["category"][]).map((key) => {
      const members = factors.filter((f) => f.category === key);
      const mean = members.reduce((sum, f) => sum + f.strain, 0) / members.length;
      return { key, label: CATEGORY_LABELS[key], strain: Math.round((mean / 4) * 100) };
    });

    // Areas weighing on the student most (strain 3 or 4), strongest first, max three.
    const focusAreas = factors
      .filter((f) => f.strain >= 3)
      .sort((a, b) => b.strain - a.strain)
      .slice(0, 3)
      .map((f) => f.id);
    const sensitiveFlags = FACTOR_ITEMS.filter((item, i) => item.sensitive && factors[i].strain >= 3).map((i) => i.id);

    return {
      score,
      maxScore: 100,
      band: { key: band.key, label: band.label, tone: band.tone },
      details: { factors, categories, focusAreas, sensitiveFlags },
    };
  },

  interpret(outcome) {
    const focusAreas = (outcome.details.focusAreas as string[]) ?? [];
    const sensitiveFlags = (outcome.details.sensitiveFlags as string[]) ?? [];
    const strategyIds = FACTOR_ITEMS.filter((item) => focusAreas.includes(item.id)).flatMap((i) => i.strategyIds);

    const headline =
      outcome.band.key === "high"
        ? "Several areas are weighing on you right now"
        : outcome.band.key === "moderate"
          ? "A few areas are adding to your stress"
          : "Most areas look manageable right now";
    const summary = focusAreas.length
      ? "The areas below scored highest for you. Each comes with a small step you can try this week."
      : "None of the areas stood out as a major source of strain. Keep an eye on them as the semester changes.";

    const points = [
      "This check-in was designed for MindScope and isn't a validated clinical scale. Use it to see which areas weigh on you most.",
    ];
    if (sensitiveFlags.length) {
      points.unshift(
        "Some of your answers (like feeling unsafe, bullying or unmet basic needs) are best talked through with a person who can help directly. The support contacts below are a good place to start.",
      );
    }

    return {
      headline,
      summary,
      points,
      showSupport: outcome.band.key === "high" || sensitiveFlags.length > 0,
      strategyIds: strategyIds.length ? strategyIds : ["movement-break", "focus-sprints"],
    };
  },
};
