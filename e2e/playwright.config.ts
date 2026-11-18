import { defineConfig, devices } from "@playwright/test";

/**
 * Start MindScope first (production build recommended: `npm run build && npm start` at the
 * repo root, with RATE_LIMITS=off in backend/.env so repeated sign-ups aren't throttled).
 * Then: cd e2e && npm install && npx playwright install chromium && npm test
 */
export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:3000",
    timezoneId: "Asia/Kolkata",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 900 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, grep: /@mobile/ },
  ],
});
