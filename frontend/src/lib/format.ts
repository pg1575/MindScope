const locale = "en-IN";

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

export function formatDayLabel(dateKey: string): string {
  // dateKey is YYYY-MM-DD in the student's own time zone
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(new Date(y, m - 1, d));
}

export function relativeDay(iso: string): string {
  const then = new Date(iso);
  const today = new Date();
  const startOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const days = Math.round((startOf(today) - startOf(then)) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 14) return "last week";
  return formatDate(iso);
}

export function formatR(r: number): string {
  return r.toFixed(2).replace("-", "−");
}

export function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 5) return "Hello";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** "1 minute", "3 minutes", "1 entry", "5 entries" */
export function plural(count: number, word: string): string {
  if (count === 1) return `${count} ${word}`;
  const many = /[^aeiou]y$/i.test(word) ? `${word.slice(0, -1)}ies` : `${word}s`;
  return `${count} ${many}`;
}
