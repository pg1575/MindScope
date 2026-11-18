# MindScope end-to-end tests

Playwright tests that drive a real browser through MindScope, plus axe-core accessibility scans (WCAG 2.2 AA).

| File | Covers |
|---|---|
| `tests/journeys.spec.ts` | Sign-up from the landing-page mood picker, one-tap mood log, keyboard check-in, mood journal edit/delete, support-plan autosave |
| `tests/safety.spec.ts` | Helplines without an account, private-page redirects, crisis message → helplines with no AI call, offline helplines page |
| `tests/accessibility.spec.ts` | axe scans of public and signed-in pages, desktop and mobile |

## Run

```bash
# 1. In the repo root: start MindScope (set RATE_LIMITS=off in backend/.env so test sign-ups aren't throttled)
npm run build && npm start

# 2. In another terminal
cd e2e
npm install
npx playwright install chromium
npm test             # npm run report opens the HTML report
```

Set `BASE_URL` to test a deployed copy, e.g. `BASE_URL=https://mindscope.example.com npm test`.
The tests create throwaway accounts with `@example.com` emails and never call the Gemini API.
