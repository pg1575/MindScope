/* eslint-disable no-console */
// Tiny logger so the rest of the code never calls console directly (quiet during tests).
const silent = process.env.NODE_ENV === "test";
const stamp = () => new Date().toISOString();

export const logger = {
  info: (message: string) => !silent && console.log(`[${stamp()}] ${message}`),
  warn: (message: string) => !silent && console.warn(`[${stamp()}] WARN ${message}`),
  error: (message: string, error?: unknown) =>
    !silent && console.error(`[${stamp()}] ERROR ${message}`, error instanceof Error ? error.stack : error ?? ""),
};
