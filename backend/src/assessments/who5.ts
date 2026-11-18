/**
 * WHO-5 Well-Being Index (WHO Regional Office for Europe, 1998).
 * Free to use; no permission required. Raw score 0–25 is multiplied by 4 (0–100).
 * Interpretation follows Topp et al. (2015): ≤50 suggests reduced well-being and is
 * used as a screening cue; ≤28 is a stricter threshold. MindScope never diagnoses.
 */
import { AssessmentDefinition, Band, bandFor } from "./types";

const OPTIONS = [
  { value: 5, label: "All of the time" },
  { value: 4, label: "Most of the time" },
  { value: 3, label: "More than half of the time" },
  { value: 2, label: "Less than half of the time" },
  { value: 1, label: "Some of the time" },
  { value: 0, label: "At no time" },
];

const ITEMS = [
  "I have felt cheerful and in good spirits",
  "I have felt calm and relaxed",
  "I have felt active and vigorous",
  "I woke up feeling fresh and rested",
  "My daily life has been filled with things that interest me",
];

const BANDS: Band[] = [
  { key: "very-low", label: "Very low well-being", tone: "support", min: 0, max: 28 },
  { key: "low", label: "Low well-being", tone: "attention", min: 29, max: 50 },
  { key: "good", label: "Good well-being", tone: "positive", min: 51, max: 100 },
];

export const who5: AssessmentDefinition = {
  type: "who5",
  version: 1,
  title: "WHO-5 Well-Being Index",
  shortTitle: "Well-being",
  measures: "Well-being",
  description: "Five short statements about how you've been feeling. A widely used, positively worded well-being check.",
  timeframe: "Over the last two weeks",
  minutes: 1,
  instructions: "For each statement, choose the option closest to how you have been feeling over the last two weeks.",
  scoreLabel: "Well-being score (0–100, higher is better)",
  higherIsBetter: true,
  validated: true,
  attribution:
    "WHO-5 Well-Being Index © World Health Organization Regional Office for Europe (1998), maintained by the Psychiatric Centre North Zealand. Free to use without permission.",
  meaningfulChange: 10,
  bands: BANDS,
  questions: ITEMS.map((text, index) => ({ id: `who5_${index + 1}`, text, options: OPTIONS })),

  score(answers) {
    const raw = answers.reduce((sum, value) => sum + value, 0);
    const percentage = raw * 4;
    const band = bandFor(BANDS, percentage);
    return {
      score: percentage,
      maxScore: 100,
      band: { key: band.key, label: band.label, tone: band.tone },
      details: { raw, rawMax: 25 },
    };
  },

  interpret(outcome) {
    switch (outcome.band.key) {
      case "very-low":
        return {
          headline: "Your well-being has been very low lately",
          summary:
            "Your answers suggest the past two weeks have been really hard. This isn't a diagnosis, but it is a good reason to talk to someone: a counsellor, a doctor, or a person you trust.",
          points: [
            "WHO-5 scores of 28 or below are often used as a signal to check in with a professional.",
            "You don't have to wait until things get worse to ask for support.",
          ],
          showSupport: true,
          strategyIds: ["reach-out", "self-compassion", "movement-break"],
        };
      case "low":
        return {
          headline: "Your well-being has been lower than usual",
          summary:
            "You've had fewer good days than usual over the past two weeks. It may help to talk to someone you trust and to make room for things that recharge you.",
          points: [
            "Scores of 50 or below are commonly used as a cue to check in with a counsellor or doctor.",
            "For context, general-population averages are often around 70.",
          ],
          showSupport: true,
          strategyIds: ["reach-out", "movement-break", "sleep-wind-down"],
        };
      default:
        return {
          headline: "Your well-being looks good",
          summary: "You've been feeling okay or better for much of the past two weeks. Keep doing what's working.",
          points: ["Checking in every couple of weeks helps you notice changes early."],
          showSupport: false,
          strategyIds: ["movement-break", "self-compassion"],
        };
    }
  },
};
