/**
 * Perceived Stress Scale, 10-item version.
 * © Sheldon Cohen. Cohen, Kamarck & Mermelstein (1983); Cohen & Williamson (1988).
 * Free for non-profit academic and educational use; permission requests are free
 * through Mapi Research Trust (ePROVIDE). Items 4, 5, 7 and 8 are reverse-scored.
 * The PSS has no official cut-offs: the bands below are commonly used reference
 * ranges and are labelled as such in the app.
 */
import { AssessmentDefinition, Band, bandFor } from "./types";

const OPTIONS = [
  { value: 0, label: "Never" },
  { value: 1, label: "Almost never" },
  { value: 2, label: "Sometimes" },
  { value: 3, label: "Fairly often" },
  { value: 4, label: "Very often" },
];

const ITEMS = [
  "In the last month, how often have you been upset because of something that happened unexpectedly?",
  "In the last month, how often have you felt that you were unable to control the important things in your life?",
  "In the last month, how often have you felt nervous and stressed?",
  "In the last month, how often have you felt confident about your ability to handle your personal problems?",
  "In the last month, how often have you felt that things were going your way?",
  "In the last month, how often have you found that you could not cope with all the things that you had to do?",
  "In the last month, how often have you been able to control irritations in your life?",
  "In the last month, how often have you felt that you were on top of things?",
  "In the last month, how often have you been angered because of things that were outside of your control?",
  "In the last month, how often have you felt difficulties were piling up so high that you could not overcome them?",
];

/** Zero-based indexes of the positively worded items (4, 5, 7, 8). */
export const PSS_REVERSED = new Set([3, 4, 6, 7]);

const BANDS: Band[] = [
  { key: "low", label: "Low perceived stress", tone: "positive", min: 0, max: 13 },
  { key: "moderate", label: "Moderate perceived stress", tone: "neutral", min: 14, max: 26 },
  { key: "high", label: "High perceived stress", tone: "attention", min: 27, max: 40 },
];

const RANGE_NOTE =
  "These ranges are commonly used reference points, not diagnostic cut-offs. The scale's authors note it has no official cut-offs, so it's most useful for tracking your own changes over time.";

export const pss10: AssessmentDefinition = {
  type: "pss10",
  version: 1,
  title: "Perceived Stress Scale (PSS-10)",
  shortTitle: "Perceived stress",
  measures: "Perceived stress",
  description: "Ten questions about how unpredictable, uncontrollable and overloaded life has felt this month.",
  timeframe: "Over the last month",
  minutes: 3,
  instructions: "For each question, choose how often you have felt or thought this way during the last month.",
  scoreLabel: "Perceived stress (0–40, lower is calmer)",
  higherIsBetter: false,
  validated: true,
  attribution:
    "Perceived Stress Scale © Sheldon Cohen. Cohen, Kamarck & Mermelstein (1983); Cohen & Williamson (1988). Used for non-profit academic and educational purposes.",
  meaningfulChange: 5,
  bands: BANDS,
  questions: ITEMS.map((text, index) => ({ id: `pss_${index + 1}`, text, options: OPTIONS })),

  score(answers) {
    const scored = answers.map((value, index) => (PSS_REVERSED.has(index) ? 4 - value : value));
    const total = scored.reduce((sum, value) => sum + value, 0);
    const band = bandFor(BANDS, total);
    return {
      score: total,
      maxScore: 40,
      band: { key: band.key, label: band.label, tone: band.tone },
      details: { reversedItems: [4, 5, 7, 8] },
    };
  },

  interpret(outcome) {
    switch (outcome.band.key) {
      case "high":
        return {
          headline: "Your perceived stress is in the high range",
          summary:
            "You've often felt that things were out of your control or piling up this month. That's a lot to carry. Talking to someone and trying one or two of the strategies below could help.",
          points: [RANGE_NOTE],
          showSupport: true,
          strategyIds: ["box-breathing", "task-breakdown", "reach-out", "worry-time"],
        };
      case "moderate":
        return {
          headline: "Your perceived stress is in the moderate range",
          summary:
            "You've felt stretched at times this month. That's common during busy academic periods, and small changes to how you plan and recover can help.",
          points: [RANGE_NOTE],
          showSupport: false,
          strategyIds: ["task-breakdown", "box-breathing", "worry-time"],
        };
      default:
        return {
          headline: "Your perceived stress is in the low range",
          summary: "Over the last month you've mostly felt able to handle what came your way.",
          points: [RANGE_NOTE],
          showSupport: false,
          strategyIds: ["focus-sprints", "movement-break"],
        };
    }
  },
};
