/**
 * Builds the de-identified context shared with Gemini when a student opts in to
 * AI personalisation. Contains ONLY scores, bands, factor names and mood averages.
 * Never: name, email, mood notes, tags, timestamps or anything identifying.
 * A unit test asserts this (tests/ai.test.ts).
 */
import { FACTOR_ITEMS } from "../../assessments/factorCheck";
import { MoodEntry } from "../../models";
import { daysAgo } from "../../utils/dates";
import { latestByType } from "../assessment.service";
import { getAssociation } from "../insights.service";

export interface PersonalContext {
  text: string;
  hasData: boolean;
}

const ageInDays = (date: Date) => Math.max(0, Math.round((Date.now() - date.getTime()) / 86_400_000));

export async function buildPersonalContext(userId: string): Promise<PersonalContext> {
  const latest = await latestByType(userId);
  const lines: string[] = [];

  const who5 = latest.who5?.latest;
  if (who5) {
    lines.push(
      `- Well-being (WHO-5, 0–100, higher is better): ${who5.score}, "${who5.band.label}", taken ${ageInDays(who5.get("createdAt") as Date)} days ago.`,
    );
  }
  const pss = latest.pss10?.latest;
  if (pss) {
    lines.push(
      `- Perceived stress (PSS-10, 0–40, higher means more stress): ${pss.score}, "${pss.band.label}", taken ${ageInDays(pss.get("createdAt") as Date)} days ago.`,
    );
  }

  const datasetLines: string[] = [];
  const factors = latest.factors?.latest;
  if (factors) {
    const focusIds = ((factors.details as { focusAreas?: string[] })?.focusAreas ?? []).slice(0, 3);
    const labels = focusIds.map((id) => FACTOR_ITEMS.find((f) => f.id === id)?.label.toLowerCase()).filter(Boolean);
    lines.push(
      `- Stress-factor check: overall strain ${factors.score}/100 ("${factors.band.label}")${labels.length ? `; areas weighing most: ${labels.join(", ")}` : ""}.`,
    );
    for (const id of focusIds) {
      const item = FACTOR_ITEMS.find((f) => f.id === id);
      if (!item || item.sensitive) continue;
      const association = await getAssociation(item.datasetVariable);
      if (association) datasetLines.push(`- ${association.statement}`);
    }
  }

  const moods = await MoodEntry.find({ user: userId, loggedAt: { $gte: daysAgo(14) } }).select("mood loggedAt");
  if (moods.length) {
    const average = moods.reduce((sum, m) => sum + m.mood, 0) / moods.length;
    lines.push(`- Average mood over the last 14 days: ${average.toFixed(1)} out of 5 (${moods.length} entries).`);
  }

  if (!lines.length) return { text: "", hasData: false };

  let text = `Context about the student (shared with their consent; use it to tailor suggestions, don't repeat numbers back unless helpful, never diagnose):\n${lines.join("\n")}`;
  if (datasetLines.length) {
    text += `\n\nPatterns from a public dataset of student survey responses (aggregate, NOT about this student):\n${datasetLines.join("\n")}`;
  }
  return { text, hasData: true };
}
