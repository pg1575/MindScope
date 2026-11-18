import type { MoodEntry } from "./types";

export interface DayAverage {
  date: string;
  average: number | null;
  count: number;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** YYYY-MM-DD in the browser's own time zone. */
export function localKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** One entry per day for the last `days` days (oldest first), with the day's average mood. */
export function dailyAverages(entries: MoodEntry[], days: number): DayAverage[] {
  const byDay = new Map<string, number[]>();
  for (const entry of entries) {
    const key = localKey(new Date(entry.loggedAt));
    byDay.set(key, [...(byDay.get(key) ?? []), entry.mood]);
  }
  const today = new Date();
  const out: DayAverage[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const key = localKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset));
    const values = byDay.get(key) ?? [];
    out.push({
      date: key,
      average: values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100 : null,
      count: values.length,
    });
  }
  return out;
}

export function weekday(key: string, style: "short" | "long" = "short"): string {
  return new Intl.DateTimeFormat("en-IN", { weekday: style }).format(parseKey(key));
}
