# MindScope

A web platform for student mental well-being and academic stress awareness. Students check in on their well-being and stress, keep a private mood journal, see their own trends, explore what a public student-stress dataset shows, and find coping strategies and support.

Capstone project (CSET400C), Bennett University, Group G417: Geetesh Dalal, Prakarsh Goel and Mehul Kataria, supervised by Dr. Nisha Ahuja. Supports SDG 3 (good health and well-being) and SDG 4 (quality education).

> MindScope supports awareness and self-reflection. It does not diagnose or treat any condition and is not an emergency service.

| Landing: the face morphs as you hover a mood | Dashboard | Check-in result |
|---|---|---|
| ![Landing page](docs/screenshots/landing.jpg) | ![Dashboard](docs/screenshots/dashboard.jpg) | ![Check-in result](docs/screenshots/checkin-result.jpg) |
| **Public-dataset insights** | **Coping assistant** | **Mood journal** |
| ![Insights](docs/screenshots/insights.jpg) | ![Coping assistant](docs/screenshots/coping-assistant.jpg) | ![Mood journal](docs/screenshots/mood-journal.jpg) |

More screenshots (mobile dark mode, the one-tap mood log, breathing exercises) are in [`docs/screenshots/`](docs/screenshots).

## Contents

1. [What it does](#1-what-it-does)
2. [Tech stack](#2-tech-stack)
3. [Architecture](#3-architecture)
4. [How requests flow](#4-how-requests-flow)
5. [Repository layout](#5-repository-layout)
6. [Getting started](#6-getting-started)
7. [Environment variables](#7-environment-variables)
8. [Scripts](#8-scripts)
9. [API reference](#9-api-reference)
10. [Data model](#10-data-model)
11. [Check-ins and scoring](#11-check-ins-and-scoring)
12. [Data-science pipeline](#12-data-science-pipeline)
13. [AI (Gemini) integration](#13-ai-gemini-integration)
14. [Security and privacy](#14-security-and-privacy)
15. [Evaluation against the APA App Evaluation Model](#15-evaluation-against-the-apa-app-evaluation-model)
16. [Testing](#16-testing)
17. [How to add, change or remove a feature](#17-how-to-add-change-or-remove-a-feature)
18. [Deployment](#18-deployment)
19. [Team ownership](#19-team-ownership)
20. [Notes for the final report](#20-notes-for-the-final-report)
21. [Licences and attributions](#21-licences-and-attributions)
22. [References](#22-references)

---

## 1. What it does

| Requirement (Milestone-1) | Where it lives |
|---|---|
| **FR-1** Authentication | Sign-up / log-in with bcrypt-hashed passwords and an httpOnly session cookie (JWT). `backend/src/services/auth.service.ts`, `frontend/src/app/login`, `register` |
| **FR-2** Self-assessments | Three check-ins scored on the server: WHO-5 (well-being), PSS-10 (perceived stress) and the MindScope Stress Factors Check. `backend/src/assessments/`, `frontend/src/app/check-ins` |
| **FR-3** Mood tracking | 5-point mood, up to 5 tags, private note, optional back-dating; edit and delete. `backend/src/services/mood.service.ts`, `frontend/src/app/mood` |
| **FR-4** Data analytics | Python pipeline (Pandas, NumPy, Matplotlib) validates and analyses `StressLevelDataset.csv`; the backend imports the results into MongoDB. `data-science/`, `backend/src/services/insights.service.ts` |
| **FR-5** Dashboard and visualisation | Latest results, mood trend and mix, check-in trends (Chart.js) plus suggestions. `frontend/src/app/dashboard`, `backend/src/services/dashboard.service.ts` |
| **FR-6** Resources | Verified Indian helplines, campus support, 16 coping strategies (with guided breathing and grounding exercises), short guides, and a Gemini coping assistant. `frontend/src/app/resources`, `coping` |
| Insights page (≥4 visualisations) | Six interactive charts with explanations, limitations and data tables. `frontend/src/app/insights` |
| SDG "measurable impact" | Anonymous counters (check-ins completed, resource visits) and in-app feedback. `npm run metrics` |
| My support plan | A private, printable plan for tough moments (warning signs, things that help, people to call, professional contacts), structured after safety-planning interventions. Linked from the crisis card. `frontend/src/app/support-plan`, `backend/src/services/supportPlan.service.ts` |
| Patterns in your journal | Personal insights from the student's own tags ("on days tagged Friends your mood averaged 4.2 vs 3.1"). Never mixed with the public dataset. `dashboard.service.ts` |
| Getting started | A five-step first-week checklist on the dashboard, because engagement with mental-health apps drops fastest in week one |
| Installable app, offline help | PWA manifest and icons; a service worker shows the helplines when there is no connection (`frontend/public/sw.js`, `offline.html`) |

### Design and interaction

- **A student's notebook.** Personal pages are ruled paper with a rose margin line and handwritten-style margin notes. The public-dataset Insights page is graph paper. The visual difference reinforces gap **G3**: your own records and the dataset's findings never look alike.
- **The MindScope face** (`components/mood/MoodFace.tsx`) is the signature element: a hand-drawn SVG face whose brows, eyes, mouth, cheeks and colour morph continuously from "very low" to "great". It previews moods as you hover, shows today's mood, fills the week strip, and acts as the coping assistant's avatar.
- **One-tap mood logging** from any page (the "Log mood" button in the header) and from the dashboard's "today" card. Open pages refresh automatically.
- **Animated, meaningful visuals:** score rings with trend sparklines, a speedometer gauge whose needle swings to your result, a radar chart of stress areas, a 12-week mood calendar with a summary, and six interactive dataset charts.
- **Calm interactions:** a focused one-question-at-a-time check-in with an intro screen and number-key shortcuts (press 1–6), box breathing as a dot travelling round a square, a growing and shrinking breathing orb, a typing indicator and follow-up chips in the coping chat, and a contents list in the Insights margin that highlights the section you're reading.
- **Installable and safe offline:** students can add MindScope to their home screen. If the connection drops, they see the helplines instead of an error, and nothing personal is stored on the device.
- **Quality floor:** responsive from 360 px phones to desktops, automatic dark mode, visible keyboard focus everywhere, screen-reader labels and data tables for every chart, and all animation switched off when the device asks for reduced motion.

## 2. Tech stack

Exactly the stack in Table 4.4 of the Milestone-1 report, plus small helper libraries.

| Layer | Technology | Helpers |
|---|---|---|
| Frontend | Next.js 16 (App Router) + TypeScript | CSS Modules, react-chartjs-2, self-hosted fonts (Literata, Atkinson Hyperlegible Next) |
| Backend | Node.js 22+, Express 5 + TypeScript | Mongoose 9, Zod 4, bcryptjs, jsonwebtoken, helmet, express-rate-limit |
| Database | MongoDB (Community Server locally, or Atlas) | |
| Data science | Python 3.10+, Pandas, NumPy, Matplotlib | pytest |
| Visualisation | Chart.js 4 | |
| AI | Gemini Flash via `@google/genai` | primary `gemini-flash-latest`, fallback `gemini-flash-lite-latest` |
| Tests | Node's built-in test runner, supertest, mongodb-memory-server, pytest, Playwright (manual E2E run) | |

## 3. Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["Next.js pages<br/>(React, Chart.js)"]
  end

  subgraph Frontend["frontend/ (Next.js server)"]
    P["src/proxy.ts<br/>redirects signed-out users"]
    RW["next.config.ts rewrite<br/>/api/* → BACKEND_URL"]
  end

  subgraph Backend["backend/ (Express API)"]
    R["routes/index.ts"]
    MW["middleware<br/>auth · validation · rate limits · errors"]
    C["controllers/"]
    S["services/<br/>auth · assessment · mood · dashboard<br/>insights (Data Processing) · recommendation<br/>coping · metrics"]
    AI["services/ai/<br/>safety · context · prompts · client"]
    M["models/ (Mongoose)"]
  end

  DB[("MongoDB<br/>personal collections<br/>+ insightsnapshots")]
  G["Google Gemini API"]

  subgraph DS["data-science/ (Python)"]
    CSV["data/StressLevelDataset.csv"]
    PL["pipeline.py<br/>validate → analyse → export"]
    OUT["output/insights.json<br/>figures/*.png · EDA_SUMMARY.md"]
  end

  UI --> P --> RW --> R --> MW --> C --> S --> M --> DB
  S --> AI --> G
  CSV --> PL --> OUT
  OUT -- "imported on start /<br/>npm run insights:import" --> S
```

Key decisions:

- **One origin for the browser.** The browser only talks to Next.js; `/api/*` is forwarded to Express by a rewrite. The session cookie is therefore first-party (`SameSite=Lax`), and no CORS setup is needed.
- **Layered backend.** `routes → controllers → services → models`. Controllers only parse input and shape responses; all logic lives in services, so it can be tested without HTTP.
- **Backend is the single source of truth** for check-in questions and scoring, mood tags, strategies and resources. The frontend fetches them, so adding a question never requires a frontend change. The one deliberate exception is `helplines.json`, which is also bundled into the frontend so "Get help now" works even if the API is down. A backend test fails if the two copies drift apart.
- **Descriptive analytics only.** As the report states (sections 2.1.5 and 2.3), there is no ML model and no prediction. The pipeline produces aggregate statistics.
- **Next.js naming note:** in Next.js 16, `middleware.ts` was renamed `proxy.ts`. MindScope's `src/proxy.ts` only handles page redirects. The API forwarding is the rewrite in `next.config.ts`.

## 4. How requests flow

### Sign-up and session

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Next.js
  participant E as Express
  participant D as MongoDB
  B->>N: POST /api/auth/register {name, email, password, acceptTerms, confirmAge}
  N->>E: forwarded (rewrite)
  E->>E: Zod validation, bcrypt hash
  E->>D: insert user
  E-->>B: 201 {user} + Set-Cookie ms_session (httpOnly, SameSite=Lax)
  B->>N: GET /dashboard
  N->>N: proxy.ts sees the cookie, so the page renders
  B->>E: GET /api/dashboard (cookie sent automatically)
  E->>E: requireAuth verifies JWT and that the user exists
  E-->>B: dashboard JSON
```

### Taking a check-in

1. `GET /api/assessments/:type` returns the questions (no scoring code is sent to the browser).
2. The student answers one question at a time; `POST /api/assessments/:type/submit {answers}`.
3. `assessment.service` checks every answer is a valid option, scores it with the definition's `score()` (e.g. PSS-10 reverse-scores items 4, 5, 7 and 8), saves the result, and builds the view: band, plain-language interpretation, change since last time, suggested strategies.
4. For the Stress Factors Check, each focus area is linked to the matching dataset variable via `insights.service.getAssociation()`. It is always labelled "From the public dataset, not about you".

### Coping assistant message

```mermaid
flowchart TD
  A["POST /api/coping/chat"] --> B{"crisis language?<br/>services/ai/safety.ts"}
  B -- yes --> C["Return helplines<br/>(no AI call)"]
  B -- no --> D{"Gemini configured?"}
  D -- no --> L["Curated strategies<br/>matched to the message"]
  D -- yes --> E{"Opted in to<br/>personalisation?"}
  E -- yes --> F["Add de-identified context<br/>scores, bands, flagged areas, 14-day mood average"]
  E -- no --> G
  F --> G["Redact emails, phones, links"]
  G --> H["gemini-flash-latest"]
  H -- "busy / timeout" --> I["gemini-flash-lite-latest<br/>(+1 retry after 1.5 s)"]
  H -- ok --> R["Reply"]
  I -- ok --> R
  I -- "still failing" --> L
```

### Dataset insights

`data-science/pipeline.py` → `output/insights.json` → on server start, `ensureInsightsLoaded()` imports it into the `insightsnapshots` collection if it isn't there → `GET /api/insights` (public, cached) → the Insights page draws six charts. After re-running the pipeline, run `npm run insights:import`, or `npm run insights:refresh` to do both.

## 5. Repository layout

```
mindscope/
├── package.json              npm workspaces + root scripts (dev, build, test…)
├── backend/
│   ├── src/
│   │   ├── server.ts         entry: connect DB, import insights, listen
│   │   ├── app.ts            Express app factory (used by tests)
│   │   ├── config/           env.ts (validated settings), db.ts
│   │   ├── routes/index.ts   every API route in one place
│   │   ├── controllers/      parse input → call a service → send JSON
│   │   ├── services/         business logic (one file per feature)
│   │   │   └── ai/           safety.ts, context.ts, prompts.ts, client.ts (Gemini)
│   │   ├── assessments/      who5.ts, pss10.ts, factorCheck.ts, index.ts (registry)
│   │   ├── content/          strategies.ts, helplines.json, resources.ts, mood.ts
│   │   ├── models/           Mongoose schemas
│   │   ├── middleware/       auth, errors, security, rate limits
│   │   ├── validation/       Zod request schemas
│   │   ├── utils/            AppError, dates, parse, logger
│   │   └── scripts/          seedDemo, importInsights, refreshInsights, printMetrics
│   └── tests/                57 API and unit tests (node:test + supertest)
├── frontend/
│   ├── next.config.ts        /api rewrite, security headers
│   └── src/
│       ├── proxy.ts          route protection + Content-Security-Policy nonce per request
│       ├── app/manifest.ts   installable-app manifest (icons in public/icons, service worker public/sw.js)
│       ├── app/              one folder per page (page.tsx + *View.tsx + *.module.css)
│       ├── components/       ui/ (buttons, fields, switch, toasts), layout/ (header, quick mood log),
│       │                     mood/ (MoodFace, picker), charts/ (gauges, calendar, Chart.js charts),
│       │                     coping/, resources/ (helplines, strategy cards, breathing exercises), auth/
│       ├── content/          helplines.json (offline copy), guides.ts
│       └── lib/              api.ts, auth.tsx, hooks.ts, types.ts, chartTheme.ts, format.ts
├── data-science/
│   ├── data/                 StressLevelDataset.csv (+ README with source and SHA-256)
│   ├── mindscope_analytics/  config, validate, analysis, figures, pipeline
│   ├── tests/                16 pytest checks
│   ├── output/               insights.json, data_dictionary.csv, EDA_SUMMARY.md, figures/
│   └── pipeline.py           CLI entry point
├── e2e/                      Playwright end-to-end + axe accessibility tests (separate install)
└── docs/
    ├── TESTING.md            test plan, usability-study protocol, results templates
    └── screenshots/
```

Each frontend page follows the same pattern: `page.tsx` (server component: page title, URL params) renders `SomethingView.tsx` (client component: data fetching and UI) styled by a `*.module.css` next to it. Design tokens and shared building blocks (buttons, sheets, fields) live in `frontend/src/app/globals.css`.

## 6. Getting started

### Prerequisites

- **Node.js 22 or newer** (LTS) and npm 10+. Check with `node -v`.
- **MongoDB**: [Community Server](https://www.mongodb.com/try/download/community) running locally on port 27017, or a MongoDB Atlas connection string.
- **Python 3.10+**, only if you want to re-run the data pipeline or its tests (its output is already committed).

### First run

```bash
npm install                                   # installs backend + frontend (workspaces)

cp backend/.env.example backend/.env          # Windows: copy backend\.env.example backend\.env
# then edit backend/.env:
#   JWT_SECRET  -> node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
#   GEMINI_API_KEY -> your key from Google AI Studio (optional; leave empty to use the strategy library)

npm run dev                                    # web: http://localhost:3000   API: http://localhost:4000
npm run seed:demo                              # optional demo account (in a second terminal)
```

The demo account is `demo@example.com` / `MindScope2026`, with six weeks of moods and eight check-ins. Run `npm run seed:demo` again at any time to reset it.

On first start the API imports `data-science/output/insights.json` into MongoDB automatically. `GET http://localhost:4000/api/health` should report `database: connected` and `insights: loaded`.

### Data pipeline (optional)

```bash
cd data-science
python -m venv .venv
source .venv/bin/activate                      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python pipeline.py                             # writes output/ (insights.json, figures, summary)
python -m pytest                               # 16 checks, including "matches the Milestone-1 report"
cd .. && npm run insights:import               # load the new output into MongoDB
```

### Production build

```bash
npm run build      # compiles backend/dist and the Next.js app
npm start          # runs both (set NODE_ENV=production and COOKIE_SECURE=true behind HTTPS)
```

## 7. Environment variables

**`backend/.env`** (template: `backend/.env.example`). Validated at start-up by `backend/src/config/env.ts`; a missing or bad value stops the server with a clear message.

| Variable | Default | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | `production` in deployment |
| `PORT` | `4000` | API port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/mindscope` | Database connection |
| `JWT_SECRET` | none, **required** | Signs session tokens (32+ characters) |
| `JWT_EXPIRES_IN_DAYS` | `7` | Session length |
| `CLIENT_ORIGIN` | `http://localhost:3000` | Allowed browser origin(s), comma-separated |
| `COOKIE_SECURE` | `false` | `true` when served over HTTPS |
| `TRUST_PROXY` | `1` | Number of proxies in front of the API (for correct client IPs) |
| `GEMINI_API_KEY` | empty | Google AI Studio key. Empty means the assistant uses the strategy library |
| `GEMINI_MODEL` | `gemini-flash-latest` | Primary model |
| `GEMINI_FALLBACK_MODEL` | `gemini-flash-lite-latest` | Used when the primary is busy or times out |
| `GEMINI_TIMEOUT_MS` | `20000` | Per-model timeout |
| `INSIGHTS_PATH` | `../data-science/output/insights.json` | Pipeline output, relative to `backend/` |
| `PYTHON_BIN` | `python3` (`python` on Windows) | Used by `npm run insights:refresh` |
| `BCRYPT_ROUNDS` | `12` | Password hashing cost |
| `RATE_LIMITS` | `on` | Set `off` only for local load testing |

**`frontend/.env.local`** (template: `frontend/.env.example`)

| Variable | Default | Purpose |
|---|---|---|
| `BACKEND_URL` | `http://localhost:4000` | Where `/api/*` is forwarded. Read at **build time**, so rebuild after changing it. |

Never commit `backend/.env` or `frontend/.env.local`; both are in `.gitignore`.

## 8. Scripts

Run from the repository root.

| Command | What it does |
|---|---|
| `npm run dev` | API (tsx watch) + web (next dev) together |
| `npm run build` / `npm start` | Production build / run |
| `npm test` | Backend test suite (first run downloads a MongoDB binary, about 100 MB) |
| `npm run typecheck` | TypeScript checks for backend and frontend |
| `npm run seed:demo` | Create or reset the demo account |
| `npm run insights:import` | Load `data-science/output/insights.json` into MongoDB |
| `npm run insights:refresh` | Run the Python pipeline, then import |
| `npm run metrics` | Print anonymous impact counters and feedback averages |
| `npm run format` | Prettier on all TypeScript and CSS |

## 9. API reference

All routes are in `backend/src/routes/index.ts`. Responses are JSON. Errors look like `{ "error": { "code", "message", "details?" } }`. ✓ means a session is required.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/health` | | Database, insights and AI status |
| POST | `/api/auth/register` | | Create an account and start a session (rate-limited) |
| POST | `/api/auth/login` | | Log in (rate-limited per IP + email) |
| POST | `/api/auth/logout` | | Clear the session cookie |
| GET | `/api/auth/me` | ✓ | Current user (401 when signed out) |
| GET | `/api/auth/session` | | Current user or `null` (used by the web app; never 401) |
| GET | `/api/users/me` | ✓ | Profile |
| PATCH | `/api/users/me` | ✓ | Update name or `preferences.aiPersonalisation` |
| PATCH | `/api/users/me/password` | ✓ | Change password |
| GET | `/api/users/me/export` | ✓ | Download everything stored about the student (JSON) |
| DELETE | `/api/users/me` | ✓ | Delete the account and all personal data (body: `{ password }`) |
| GET | `/api/assessments` | | Check-in summaries |
| GET | `/api/assessments/:type` | | One check-in with questions (`who5`, `pss10`, `factors`) |
| POST | `/api/assessments/:type/submit` | ✓ | `{ answers: number[] }` → scored result with interpretation |
| GET | `/api/assessments/results` | ✓ | Own results (`?type=`, `?limit=`) |
| GET | `/api/assessments/results/:id` | ✓ | One result with interpretation and change |
| DELETE | `/api/assessments/results/:id` | ✓ | Delete a result |
| GET | `/api/moods/options` | | Mood scale and tags |
| GET | `/api/moods` | ✓ | Own entries (`?days=`, `?limit=`) |
| POST | `/api/moods` | ✓ | `{ mood, tags?, note?, loggedAt? }` |
| PATCH | `/api/moods/:id` | ✓ | Edit an entry |
| DELETE | `/api/moods/:id` | ✓ | Delete an entry |
| GET | `/api/dashboard` | ✓ | `?days=7..90&tz=Asia/Kolkata`: latest results, trends, mood series and a 12-week calendar |
| GET | `/api/recommendations` | ✓ | Rule-based suggestions (always available) |
| POST | `/api/recommendations/ai` | ✓ | Gemini-personalised suggestions (opt-in, rate-limited) |
| GET | `/api/insights` | | Public-dataset insights |
| GET | `/api/resources` | | Helplines, campus support, links, strategy library |
| POST | `/api/coping/chat` | ✓ | `{ messages: [{role, text}], personalise }` → `crisis`, `ai` or `library` reply |
| GET | `/api/coping/saved` | ✓ | Saved strategies |
| POST | `/api/coping/saved` | ✓ | `{ strategyId }` or `{ title, content }` |
| DELETE | `/api/coping/saved/:id` | ✓ | Remove a saved strategy |
| GET | `/api/support-plan` | ✓ | The student's support plan (empty sections if none yet) |
| PUT | `/api/support-plan` | ✓ | Replace the plan: `{ warningSigns, copingSteps, distractions, contacts: [{name, phone}], reasons }` |
| POST | `/api/metrics/resource-click` | | `{ resourceId }`: anonymous counter |
| POST | `/api/feedback` | ✓ | `{ usefulness, easeOfUse, comment?, page? }`: stored without a user id |

To try the API with Postman or curl, log in, copy the `ms_session` cookie value, and send it as `Authorization: Bearer <token>`.

## 10. Data model

Personal data (each document references its owner's `user` id, and every query filters by it):

| Collection | Model file | Key fields |
|---|---|---|
| `users` | `User.ts` | `name`, `email` (unique, lowercase), `passwordHash` (never selected by default), `preferences.aiPersonalisation`, `consentAcceptedAt` |
| `assessmentresults` | `AssessmentResult.ts` | `type`, `answers[]`, `score`, `maxScore`, `band {key,label,tone}`, `details`, `createdAt` |
| `moodentries` | `MoodEntry.ts` | `mood` (1–5), `tags[]`, `note` (private, max 500), `loggedAt` |
| `savedstrategies` | `SavedStrategy.ts` | `kind` (`library`/`assistant`), `strategyId?`, `title`, `content` |
| `supportplans` | `SupportPlan.ts` | one per student: `warningSigns[]`, `copingSteps[]`, `distractions[]`, `contacts[{name, phone}]`, `reasons[]` |

Aggregate and anonymous data (no user ids):

| Collection | Model file | Purpose |
|---|---|---|
| `insightsnapshots` | `InsightSnapshot.ts` | The imported `insights.json` (the "Analytics Data" box in Figure 4.1) |
| `metriccounters` | `MetricCounter.ts` | Monthly counts per `key` (e.g. `assessment.completed.who5`, `resource.click.tele-manas`) |
| `feedbacks` | `Feedback.ts` | Usability ratings and comments |

Deleting an account removes every personal document. Metrics and feedback are anonymous by design.

## 11. Check-ins and scoring

All scoring happens on the server (`backend/src/assessments/`), so results can't be tampered with in the browser.

| Check-in | Items | Score | Bands (labelled as non-diagnostic) |
|---|---|---|---|
| **WHO-5 Well-Being Index** (`who5.ts`) | 5, past two weeks, 0–5 each | raw × 4 = 0–100, higher is better | ≤28 very low, 29–50 low, 51–100 good (Topp et al., 2015). A change of ≥10 points counts as meaningful |
| **Perceived Stress Scale, PSS-10** (`pss10.ts`) | 10, past month, 0–4 each; items 4, 5, 7 and 8 reverse-scored | 0–40, higher is more stress | 0–13 low, 14–26 moderate, 27–40 high: *commonly used reference ranges*. The authors state the PSS has no official cut-offs, and the app says so |
| **Stress Factors Check** (`factorCheck.ts`, original) | 13, past two weeks, 0–4 each; "protective" items reversed | Mean strain → 0–100, higher is more strain | 0–33 low, 34–66 moderate, 67–100 high (MindScope-defined, not validated) |

The Stress Factors Check mirrors variables in the dataset (sleep quality, study load, peer pressure and so on), so the results page can show "in the dataset, poorer sleep went with higher stress (r = −0.75)" next to the student's own answer, clearly marked as dataset context. Answers about bullying, safety or basic needs are treated as sensitive: they show support contacts rather than dataset statistics.

## 12. Data-science pipeline

`python pipeline.py` runs `mindscope_analytics/pipeline.py`:

1. **Validate** (`validate.py`): 21 expected columns, no missing values, duplicates reported and dropped, integer types, `stress_level ∈ {0,1,2}`, no negatives, no constant columns. Blocking failures stop the pipeline.
2. **Analyse** (`analysis.py`): stress-level distribution, descriptive statistics, Pearson and Spearman correlations with stress level, full correlation matrix, factor means per level (also normalised to 0–100% of each factor's range), category summaries, a value-by-level "explorer" table, and auto-written findings and limitations.
3. **Export**: `output/insights.json` (read by the app), `data_dictionary.csv`, `EDA_SUMMARY.md` (ready to paste into the report) and seven figures in `output/figures/`.

Correlations are rounded once, from unrounded values, to the two decimals the app shows. The tests check that `insights.json` reproduces **every cell of the report's Figure 4.4** and the 373/358/369 split in Figure 4.3, and that every number equals an independent recalculation from the raw CSV.

## 13. AI (Gemini) integration

- **Code**: `backend/src/services/ai/`, following the official quickstart (`new GoogleGenAI(...)`, `ai.models.generateContent`).
- **Models**: `gemini-flash-latest`. If it is busy, rate-limited or slow, MindScope tries `gemini-flash-lite-latest`, then retries it once after 1.5 s. If all of that fails, students get matching strategies from the curated library, so the feature never dead-ends.
- **Two uses**: the coping assistant (`coping.service.ts`) and "Personalise with AI" suggestions on the dashboard (`recommendation.service.ts`, JSON output validated with Zod).
- **Safety first** (`safety.ts`): every message is checked for suicide, self-harm, abuse and danger language (English and common Hinglish) *before* any AI call. A match returns helplines immediately. System prompts (`prompts.ts`) forbid diagnosis, medication advice, self-harm content and pain-based coping techniques, and Gemini's safety filters are set to block dangerous content.
- **Privacy**: personalisation is **opt-in** (Settings). The context (`context.ts`) contains only scores, bands, flagged area names and a 14-day mood average: never name, email, notes, tags or dates. Emails, phone numbers and links are removed from typed messages. Conversations are not stored unless the student saves a reply.
- **Free tier**: Google's terms say free-tier prompts may be used to improve its products and that sensitive or personal information shouldn't be sent there. For anything beyond the academic demo, enable billing on the Google Cloud project (paid-tier prompts aren't used that way). The same terms bar apps aimed at under-18s, which is why sign-up asks students to confirm they are 18 or older.

To change the model or wording, edit `GEMINI_MODEL` / `GEMINI_FALLBACK_MODEL` in `.env`, or the prompts in `prompts.ts`.

## 14. Security and privacy

- Passwords hashed with bcrypt (cost 12). Login errors are identical for unknown emails and wrong passwords, with matched timing.
- Session = JWT in an **httpOnly, SameSite=Lax** cookie (`Secure` in production). The API also accepts `Authorization: Bearer`.
- **Every** personal query filters by the logged-in user's id. Tests prove one student can't read, change or delete another's data.
- All input is validated with Zod schemas. Bodies are stripped of `$`/dotted keys (NoSQL injection), state-changing requests must be JSON (CSRF hardening), and bodies are capped at 100 kB.
- `helmet` security headers on the API. The web app sends a strict **Content-Security-Policy with a fresh nonce on every request** (`src/proxy.ts`): only scripts Next.js marks with that nonce can run, which blocks injected scripts (XSS). It also sends HSTS, `X-Frame-Options: DENY`, `nosniff`, `Cross-Origin-Opener-Policy`, and referrer and permissions policies. Nonces need dynamic rendering, which is why every page shows as `ƒ` in the build output.
- The service worker only handles page navigations and serves `offline.html`. It never caches API responses or personal data.
- Rate limits: login (10 per 15 min per IP + email), sign-up, AI endpoints (15 per 10 min per student), anonymous metrics.
- A central error handler means no stack traces leak. Unexpected errors are logged and reported as a generic 500.
- Data rights: export everything as JSON, or delete the account and every personal record.
- Helpline numbers were verified on 18 November 2026 (`content/helplines.json`). Re-check them before each release.

## 15. Evaluation against the APA App Evaluation Model

The American Psychiatric Association's App Evaluation Model (Torous et al., 2018; operationalised as the 105-question MIND database by Lagan et al., 2020) asks five questions in order. Here is how MindScope answers them, including what it doesn't yet do. This table can go straight into the final report.

| Level | What it asks | How MindScope addresses it | Gaps and next steps |
|---|---|---|---|
| 1. Access and background | Who made it, what does it cost, who can use it? | Free; built by a student team under faculty supervision; works in any modern browser and installs as an app; responsive down to 360 px; offline helplines; no ads | English only (Hindi and regional languages would widen access) |
| 2. Privacy and security | What data is collected, who sees it, can users leave? | Collects only what features need; httpOnly sessions, CSP, HTTPS, access control proven by tests; export everything; delete everything; AI is opt-in and de-identified; free-tier Gemini data use is explained in Settings | No standalone privacy-policy page yet; encryption at rest depends on the database host (MongoDB Atlas encrypts by default) |
| 3. Clinical foundation | Is it evidence-based? Is it safe? | Published scales (WHO-5, PSS-10) scored by their published rules; coping strategies drawn from established techniques; a support plan structured after safety planning (Nuij et al., 2021); crisis language routed to helplines before any AI; non-diagnostic wording throughout | Not clinically validated as a whole; the usability study (docs/TESTING.md) is a first step, and outcome measurement would be needed for any effectiveness claim |
| 4. Engagement and usability | Is it easy and worth coming back to? | One-tap logging, a getting-started checklist, personal journal patterns, follow-up chips, WCAG 2.2 AA (axe: 0 violations; Lighthouse accessibility 100) | No reminders or notifications yet (a privacy-friendly calendar reminder would be a small next step) |
| 5. Data integration towards a therapeutic goal | Can the data support care? | Full JSON export, and a printable support plan a student can take to a counsellor | No direct sharing with counsellors, deliberately out of scope for a self-help tool |

## 16. Testing

| Suite | Command | Count | Covers |
|---|---|---|---|
| Backend API and unit tests | `npm test` | 57 | Auth, scoring rules, validation, access control, mood CRUD, dashboard, recommendations, crisis detection, PII redaction, AI fallback and consent, insights import, data export and deletion, security headers, rate limits |
| Data pipeline | `cd data-science && python -m pytest` | 16 | Dataset matches the report; every exported number equals an independent recalculation; validation rejects broken data |
| End-to-end + accessibility | `cd e2e && npm test` (app running) | 13 | Sign-up from a mood, one-tap logging, keyboard check-in, journal edit/delete, support plan, helplines without an account, private-page redirects, crisis card without AI, offline helplines, **axe-core WCAG 2.2 AA scans of every page on desktop and mobile** |

Latest results (18 November 2026): all 63 backend, 16 pipeline and 13 end-to-end tests pass. axe-core reports **zero WCAG 2.2 AA violations** across 16 page states. Lighthouse (simulated mid-range phone) scores **100 for accessibility, best practices and SEO** on the landing, Insights and Help pages. Performance is 73–81 there, with the largest content painted in about 1 s and no layout shift. Its blocking-time penalty comes mostly from the simulated 4× CPU slowdown.

The full test plan, the manual checklist mapped to each requirement, and the **5-student usability study protocol** (success criterion 4) are in [`docs/TESTING.md`](docs/TESTING.md).

## 17. How to add, change or remove a feature

### Add a new check-in

1. Create `backend/src/assessments/yourCheck.ts` exporting an `AssessmentDefinition`: questions, bands, `score()` and `interpret()`. Copy `who5.ts` as a starting point.
2. Add its type to `ASSESSMENT_TYPES` in `backend/src/models/AssessmentResult.ts`.
3. Register it in `backend/src/assessments/index.ts` (`REGISTRY` and `ENABLED`).
4. Add `"yourCheck"` to `AssessmentType` in `frontend/src/lib/types.ts`, and to `TYPES` in `frontend/src/app/dashboard/DashboardView.tsx` if it should appear on the dashboard.
5. Add scoring tests to `backend/tests/assessments.test.ts`.

The check-ins page, question stepper and results page pick it up automatically.

### Switch a check-in off

Remove its type from `ENABLED` in `backend/src/assessments/index.ts`. Past results stay in the database.

### Add an API endpoint

1. Validation schema → `backend/src/validation/schemas.ts`
2. Logic → a function in `backend/src/services/<feature>.service.ts`
3. Controller → `backend/src/controllers/<feature>.controller.ts` (`parseOrThrow` → service → `res.json`)
4. Route → `backend/src/routes/index.ts` (add `requireAuth` if it touches personal data)
5. Test → `backend/tests/<feature>.test.ts`, and add the route to the 401 list in `accessControl.test.ts`
6. Response type → `frontend/src/lib/types.ts`, then call it with `api<Type>("/path")` or `useApi<Type>("/path")`

### Add a page

1. Create `frontend/src/app/your-page/page.tsx` (metadata) + `YourPageView.tsx` (`"use client"`) + `your-page.module.css`.
2. If it needs login, add the path to `PRIVATE_PREFIXES` and `config.matcher` in `frontend/src/proxy.ts`.
3. Add it to the navigation arrays in `frontend/src/components/layout/SiteHeader.tsx`.
4. Use the shared building blocks: `PageHeader`, `MarginNote`, `Loading`, `ErrorState`, `.sheet`, `.btn`, `.field`.

### Add a chart to the Insights page

1. Compute the numbers in `data-science/mindscope_analytics/analysis.py` and add them to the dict in `pipeline.py`.
2. Add a pytest check in `data-science/tests/test_pipeline.py` comparing them with a recalculation from the raw CSV.
3. Run `python pipeline.py`, then `npm run insights:import`.
4. If the app relies on the new field, add it to `InsightsSchema` in `backend/src/services/insights.service.ts` and to `Insights` in `frontend/src/lib/types.ts`.
5. Draw it in `frontend/src/components/charts/InsightCharts.tsx` and place it in `InsightsView.tsx` inside a `ChartFrame` (title, what it shows, how to read it, caveat, data table).

If you change the *shape* of existing fields, bump `SCHEMA_VERSION` in `data-science/mindscope_analytics/config.py` and `SUPPORTED_SCHEMA_VERSION` in the backend.

### Edit content

| Content | File(s) |
|---|---|
| Coping strategies | `backend/src/content/strategies.ts` (keep the `keywords`; they drive the offline fallback) |
| Helplines | **Both** `backend/src/content/helplines.json` and `frontend/src/content/helplines.json` (a test checks they match) |
| Campus counselling contact | `CAMPUS_SUPPORT` in `backend/src/content/resources.ts` (set `showContact: true`) |
| Short guides | `frontend/src/content/guides.ts` |
| Mood tags | `backend/src/content/mood.ts` |
| Check-in interpretation text | The `interpret()` function in each `backend/src/assessments/*.ts` |
| AI wording and rules | `backend/src/services/ai/prompts.ts` |
| Crisis keywords | `backend/src/services/ai/safety.ts` (add a test case in `coping.test.ts`) |
| Support-plan sections and hints | `SECTIONS` in `frontend/src/app/support-plan/SupportPlanView.tsx` (to add a stored section, also extend `SupportPlan.ts` and `supportPlanSchema`) |
| Offline helplines page | `frontend/public/offline.html` (a backend test checks it lists every number in `helplines.json`) |

### Change the look

Colours, fonts, spacing and the notebook motifs are design tokens at the top of `frontend/src/app/globals.css`, with a dark-mode block below them. Charts read their colours from the same tokens (`frontend/src/lib/chartTheme.ts`). The face's colours are `FILLS` in `frontend/src/components/mood/MoodFace.tsx`; keep them in step with the `--mood-1` … `--mood-5` tokens so charts and faces match. Animations go through `useTween` in `frontend/src/lib/motion.ts`, which already respects reduced-motion settings.

### Use a different dataset

Replace the CSV, update `VARIABLES`, `CATEGORIES`, `KEY_VARIABLES` and `REPORT_REFERENCE` in `data-science/mindscope_analytics/config.py`, re-run the pipeline and tests, and update the `datasetVariable` mapping in `backend/src/assessments/factorCheck.ts`.

## 18. Deployment

A free-tier setup that matches the architecture:

1. **Database: MongoDB Atlas.** Create a free cluster and a database user, allow network access from your API host, and copy the connection string.
2. **API: Render or Railway** (Node web service from this repo).
   - Build: `npm ci && npm run build -w backend`. Start: `npm run start -w backend`.
   - Environment: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `COOKIE_SECURE=true`, `CLIENT_ORIGIN=https://<your-frontend-domain>`, and `TRUST_PROXY` set to the number of proxies in front of the API (2 when Vercel forwards to Render).
   - The pipeline output in `data-science/output/` is part of the repo, so insights import automatically on the first start.
3. **Web: Vercel.** Import the repo with **root directory `frontend`**, and set `BACKEND_URL=https://<your-api-host>` *before* building (it is baked into the rewrite).
4. Visit `https://<frontend>/api/health` to confirm the forwarding, database and insights. Then run the manual checklist in `docs/TESTING.md`.

Keep the Gemini key only in the API host's environment settings. If a key has ever been shared in chat, email or a document, create a new one in Google AI Studio and delete the old one.

## 19. Team ownership

Following Table 5.2 of the Milestone-1 report:

| Member | Role | Main folders |
|---|---|---|
| Geetesh Dalal | Lead development, integration | `frontend/`, `backend/src/` |
| Prakarsh Goel | Data preprocessing, EDA, insights | `data-science/`, `frontend/src/app/insights/` |
| Mehul Kataria | Testing and validation | `backend/tests/`, `data-science/tests/`, `e2e/`, `docs/TESTING.md` |

## 20. Notes for the final report

Things found while building that are worth reflecting in the final report:

- **Figure 4.1** shows "feature scaling" and "train/test split" in the pipeline, but sections 2.1.5 and 2.3 rule out ML. The implementation follows the text (descriptive analytics only). The same figure still has the placeholder "(verify on Kaggle)" next to the licence.
- **Chapter 5** describes four phases (Table 5.1), while Figure 4.2 shows seven. **Table 5.4** links to objectives O1–O4, which don't match the seven objectives in section 1.4, and Objective 6 (coping/resources) has no success criterion.
- **Dataset provenance:** the same file is also published on Kaggle as *Student Stress Factors: A Comprehensive Analysis*. Confirm the licence on the exact page you cite (see `data-science/data/README.md`).
- **Dataset caveat:** 19 of the 20 factors correlate with stress level at |r| ≥ 0.5, which is unusually uniform for survey data. The app presents the patterns as illustrative, not as population estimates.
- **A non-linear finding:** blood pressure has the weakest correlation (r = 0.39), but Level 1 has the *lowest* average, so a straight-line measure understates the group differences.
- **PSS-10 permission:** free for academic use. The current route is a no-cost request through Mapi Research Trust (ePROVIDE); submit it before the final demo. WHO-5 needs no permission.
- **Gemini terms:** 18+ confirmation at sign-up, opt-in personalisation and redaction were added because of the API's terms (no apps aimed at minors, no medical advice, free-tier prompts may be used for product improvement).
- **Beyond Milestone-1 scope (worth presenting as extensions):** the support plan, personal journal patterns, the installable/offline app, the CSP, and the automated accessibility testing, all motivated in section 15.

## 21. Licences and attributions

- **Dataset:** Student Stress Level Dataset (`StressLevelDataset.csv`), Kaggle, Sultanul Ovi, Apache License 2.0 (per the Milestone-1 report).
- **WHO-5 Well-Being Index:** WHO Regional Office for Europe (1998). Free to use without permission.
- **Perceived Stress Scale:** © Sheldon Cohen. Cohen, Kamarck & Mermelstein (1983); Cohen & Williamson (1988). Used for non-profit academic and educational purposes.
- **Fonts:** Literata and Atkinson Hyperlegible Next (SIL Open Font License), self-hosted via Fontsource.
- **Coping strategies, guides, Stress Factors Check and all interface copy:** original MindScope content.

## 22. References

- Cohen, S., Kamarck, T., & Mermelstein, R. (1983). A global measure of perceived stress. *Journal of Health and Social Behavior, 24*(4), 385–396.
- Cohen, S., & Williamson, G. (1988). Perceived stress in a probability sample of the United States. In S. Spacapan & S. Oskamp (Eds.), *The Social Psychology of Health*. Sage.
- Lagan, S., Aquino, P., Emerson, M. R., Fortuna, K., Walker, R., & Torous, J. (2020). Actionable health app evaluation: translating expert frameworks into objective metrics. *npj Digital Medicine, 3*, 100.
- Nuij, C., van Ballegooijen, W., de Beurs, D., et al. (2021). Safety planning-type interventions for suicide prevention: meta-analysis. *British Journal of Psychiatry, 219*(2), 419–426.
- Stanley, B., & Brown, G. K. (2012). Safety Planning Intervention: a brief intervention to mitigate suicide risk. *Cognitive and Behavioral Practice, 19*(2), 256–264.
- Topp, C. W., Østergaard, S. D., Søndergaard, S., & Bech, P. (2015). The WHO-5 Well-Being Index: a systematic review of the literature. *Psychotherapy and Psychosomatics, 84*(3), 167–176.
- Torous, J. B., Chan, S. R., Gipson, S. Y. M. T., et al. (2018). A hierarchical framework for evaluation and informed decision making regarding smartphone apps for clinical care. *Psychiatric Services, 69*(5), 498–500.
- W3C (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*. W3C Recommendation.
