/** Date helpers that respect the student's own time zone (sent by the browser). */

export const DEFAULT_TIME_ZONE = "Asia/Kolkata";

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** 'YYYY-MM-DD' for the given instant in the given time zone. */
export function localDateKey(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function daysAgo(days: number, from: Date = new Date()): Date {
  return new Date(from.getTime() - days * 24 * 60 * 60 * 1000);
}

/** Consecutive local days, ending today or yesterday, that have at least one entry. */
export function currentStreak(dateKeys: Set<string>, timeZone: string, now: Date = new Date()): number {
  let streak = 0;
  let cursor = now;
  if (!dateKeys.has(localDateKey(cursor, timeZone))) cursor = daysAgo(1, cursor); // today not logged yet is fine
  while (dateKeys.has(localDateKey(cursor, timeZone))) {
    streak += 1;
    cursor = daysAgo(1, cursor);
  }
  return streak;
}

export function monthPeriod(date: Date = new Date()): string {
  return date.toISOString().slice(0, 7); // YYYY-MM (UTC)
}
