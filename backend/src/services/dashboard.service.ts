import { listAssessments } from "../assessments";
import { MOOD_TAGS } from "../content/mood";
import { AssessmentResult, MoodEntry } from "../models";
import { currentStreak, daysAgo, localDateKey } from "../utils/dates";
import { latestByType, summariseResult } from "./assessment.service";

const round = (value: number, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;

/** Everything the personal dashboard needs in one request (FR-5). */
export async function getDashboard(userId: string, options: { days: number; timeZone: string }) {
  const { days, timeZone } = options;
  const now = new Date();
  const lookback = Math.max(days, 84); // streaks and the 12-week calendar can reach beyond the chart range

  const [latest, moods, checkInCount, moodCount] = await Promise.all([
    latestByType(userId),
    MoodEntry.find({ user: userId, loggedAt: { $gte: daysAgo(lookback, now) } }).sort({ loggedAt: 1 }),
    AssessmentResult.countDocuments({ user: userId }),
    MoodEntry.countDocuments({ user: userId }),
  ]);

  // Latest result per check-in type, with change since the previous one
  const latestResults = Object.fromEntries(
    Object.entries(latest).map(([type, { latest: doc, previous }]) => [
      type,
      { ...summariseResult(doc), previousScore: previous?.score ?? null },
    ]),
  );

  // Score history per type (oldest first, last 20)
  const trends: Record<string, { id: string; score: number; createdAt: string }[]> = {};
  for (const def of listAssessments()) {
    const docs = await AssessmentResult.find({ user: userId, type: def.type }).sort({ createdAt: -1 }).limit(20);
    trends[def.type] = docs.reverse().map((d) => ({
      id: d.id as string,
      score: d.score,
      createdAt: (d.get("createdAt") as Date).toISOString(),
    }));
  }

  // Mood series in the student's own time zone
  const rangeStart = daysAgo(days - 1, now);
  const inRange = moods.filter((m) => m.loggedAt >= new Date(localStartOfDay(rangeStart, timeZone)));
  const byDay = new Map<string, number[]>();
  for (const m of inRange) {
    const key = localDateKey(m.loggedAt, timeZone);
    byDay.set(key, [...(byDay.get(key) ?? []), m.mood]);
  }
  const daily: { date: string; average: number | null; count: number }[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const key = localDateKey(daysAgo(offset, now), timeZone);
    if (daily.length && daily[daily.length - 1].date === key) continue; // DST-safe de-duplication
    const values = byDay.get(key) ?? [];
    daily.push({
      date: key,
      average: values.length ? round(values.reduce((a, b) => a + b, 0) / values.length, 2) : null,
      count: values.length,
    });
  }

  // 12-week calendar (84 days, oldest first), independent of the chart range
  const allByDay = new Map<string, number[]>();
  for (const m of moods) {
    const key = localDateKey(m.loggedAt, timeZone);
    allByDay.set(key, [...(allByDay.get(key) ?? []), m.mood]);
  }
  const calendar: { date: string; average: number | null; count: number }[] = [];
  for (let offset = 83; offset >= 0; offset -= 1) {
    const key = localDateKey(daysAgo(offset, now), timeZone);
    if (calendar.length && calendar[calendar.length - 1].date === key) continue;
    const values = allByDay.get(key) ?? [];
    calendar.push({
      date: key,
      average: values.length ? round(values.reduce((a, b) => a + b, 0) / values.length, 2) : null,
      count: values.length,
    });
  }

  const distribution = [1, 2, 3, 4, 5].map((value) => inRange.filter((m) => m.mood === value).length);
  const tagCounts = new Map<string, number>();
  for (const m of inRange) for (const tag of m.tags) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
  const topTags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, count]) => ({ id, label: MOOD_TAGS.find((t) => t.id === id)?.label ?? id, count }));

  // Personal journal patterns: how mood differs on days with each tag (needs 3+ entries each way)
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
  const patterns = MOOD_TAGS.filter((tag) => tag.id !== "other")
    .map((tag) => {
      const withTag = moods.filter((m) => m.tags.includes(tag.id)).map((m) => m.mood);
      const without = moods.filter((m) => !m.tags.includes(tag.id)).map((m) => m.mood);
      if (withTag.length < 3 || without.length < 3) return null;
      const avgWith = mean(withTag);
      const avgWithout = mean(without);
      return {
        tag: tag.id,
        label: tag.label,
        count: withTag.length,
        avgWith: round(avgWith),
        avgWithout: round(avgWithout),
        difference: round(avgWith - avgWithout),
      };
    })
    .filter((p): p is NonNullable<typeof p> => p !== null && Math.abs(p.difference) >= 0.3)
    .sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference))
    .slice(0, 4);

  const average = inRange.length ? round(inRange.reduce((sum, m) => sum + m.mood, 0) / inRange.length, 2) : null;
  const streak = currentStreak(new Set(moods.map((m) => localDateKey(m.loggedAt, timeZone))), timeZone, now);
  const lastMood = moods.length ? moods[moods.length - 1] : null;

  return {
    range: { days, timeZone, from: daily[0]?.date ?? null, to: daily[daily.length - 1]?.date ?? null },
    latest: latestResults,
    trends,
    mood: {
      entries: inRange.length,
      average,
      daily,
      calendar,
      patterns,
      distribution,
      topTags,
      streak,
      lastLoggedAt: lastMood ? lastMood.loggedAt.toISOString() : null,
      loggedToday: lastMood ? localDateKey(lastMood.loggedAt, timeZone) === localDateKey(now, timeZone) : false,
    },
    totals: { checkIns: checkInCount, moodEntries: moodCount },
  };
}

/** Midnight (as an ISO instant) of the local day containing `date` in `timeZone`. */
function localStartOfDay(date: Date, timeZone: string): string {
  const key = localDateKey(date, timeZone); // YYYY-MM-DD in the student's zone
  // Find the UTC instant for local midnight by measuring the zone's offset at that date.
  const guess = new Date(`${key}T00:00:00Z`);
  const offsetMinutes = zoneOffsetMinutes(guess, timeZone);
  return new Date(guess.getTime() - offsetMinutes * 60_000).toISOString();
}

function zoneOffsetMinutes(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - date.getTime()) / 60_000);
}
