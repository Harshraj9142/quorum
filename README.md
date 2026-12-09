# Quorum: an AI event planner with a built-in skeptic

> Three AI agents plan your college fest, workshop, birthday or wedding. One plans, one builds, and one tries to break the plan. **No plan ships without a quorum**: the work goes back and forth until the schedule, budget split and checklist actually hold up.

<p>
  <a href="https://quorum-trio.vercel.app/app"><img alt="Live on Vercel" src="https://img.shields.io/badge/live-quorum--trio.vercel.app%2Fapp-111?logo=vercel&logoColor=white"></a>
  <a href="https://github.com/Harshraj9142/quorum/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Harshraj9142/quorum/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="68 tests passing" src="https://img.shields.io/badge/tests-68%20passing-2ea44f?logo=vitest&logoColor=white">
  <img alt="85% line coverage" src="https://img.shields.io/badge/coverage-85%25%20lines-2ea44f">
  <img alt="Lighthouse accessibility 100" src="https://img.shields.io/badge/a11y-Lighthouse%20100-2ea44f?logo=lighthouse&logoColor=white">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs&logoColor=white">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white">
  <img alt="Groq gpt-oss-120b" src="https://img.shields.io/badge/Groq-gpt--oss--120b-F55036">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
  <img alt="Built at PromptWars 2026" src="https://img.shields.io/badge/PromptWars-9%20Dec%202026-6f42c1">
</p>

**🔗 Live app: [quorum-trio.vercel.app/app](https://quorum-trio.vercel.app/app)** · **🏠 Landing page: [quorum-trio.vercel.app](https://quorum-trio.vercel.app/)** · **📝 Prompt log: [PROMPTS.md](PROMPTS.md)** · **🤖 Agent prompts: [`prompts/`](prompts/)** · **🔒 [SECURITY.md](SECURITY.md)** · **💼 [LinkedIn post](https://www.linkedin.com/feed/update/urn:li:activity:7536304002309873664/)**

![Live demo: a birthday party planned on the deployed app. Chair assigns, Analyst delivers, Examiner sends work back, the budget guard steps in, and the plan is signed off with schedule, budget and review log](docs/demo.gif)

<sub>Recorded on the live deployment: 35-guest birthday, ₹25,000 → 5 issues caught, 5 fixed, 237 rule checks, 2 review rounds, 7 model calls, 19.8 s.</sub>

## At a glance

| 3 agents | 237–383 | 7–9 | 100% | 68 · 85% | 100 |
| :-: | :-: | :-: | :-: | :-: | :-: |
| Chair, Analyst, Examiner, each with its official role | rule checks per plan, run in code (live runs) | model calls for a whole plan | of finished plans add up to the rupee with a ≥5% reserve | tests · line coverage, run in CI | Lighthouse accessibility, best practices and SEO |

---

**Contents:** [For reviewers](#for-reviewers) · [The challenge](#the-challenge) · [Meet the agents](#meet-the-agents) · [Try it](#try-it-in-60-seconds) · [How it works](#how-it-works) · [Requirement coverage](#requirement-coverage) · [What makes it different](#what-makes-it-different) · [A real run](#a-real-run) · [Performance](#performance-and-efficiency) · [Testing](#testing) · [Security](#security) · [Accessibility](#accessibility) · [How it was built](#how-it-was-built-with-ai) · [Run it locally](#run-it-locally) · [Project structure](#project-structure)

## For reviewers

**Judging criteria → where the evidence is**

| Criterion | What to look at | Where |
| --- | --- | --- |
| **Creativity & innovation** | The skeptic doesn't trust the model with maths: rule checks run in code and Examiner receives the results as facts. Named agents with a visible, traceable back-and-forth, and guards that stop a fix from breaking what already worked | [What makes it different](#what-makes-it-different) · [`lib/validators.ts`](lib/validators.ts) |
| **Problem-solving** | A review loop that is guaranteed to end (at most 3 reviews, narrower each round), budget and checklist guards after every fix, a safety repair, two-model fallback and offline agents | [Why the loop converges](#why-the-loop-converges) · [`lib/orchestrator.ts`](lib/orchestrator.ts) |
| **Output quality** | Every finished plan adds up to the rupee and keeps a reserve of at least 5% (settled in code before delivery), with no clashing slots and no task due after the event (the safety repair guarantees it). It exports to calendar, PDF, text or JSON | [Live app](https://quorum-trio.vercel.app/app) · [A real run](#a-real-run) |
| **Prompt clarity** | Every build step as a structured prompt (Goal / Requirements / Done when), the in-app prompts with the techniques used, and tests for every agent prompt | [PROMPTS.md](PROMPTS.md) · [`prompts/`](prompts/) · [`tests/prompts.test.ts`](tests/prompts.test.ts) |
| **Accuracy & relevance** | Each line of the brief mapped to a feature, with links to the code | [Requirement coverage](#requirement-coverage) |
| **Presentation** | A demo recorded on the live app, three Mermaid diagrams, screenshots, real numbers, and a disclosure of what was built before the event | This README · [landing page](https://quorum-trio.vercel.app/) |

**Engineering checks → where the evidence is**

| Area | Evidence |
| --- | --- |
| **Problem alignment** | All four inputs, all three roles with their official names, all three outputs, deployed: [Requirement coverage](#requirement-coverage) |
| **Code quality** | Strict TypeScript, ESLint, Prettier, small single-purpose modules (no file over ~310 lines): plan rules split into [`lib/rules/`](lib/rules/), stream parsing and log text in a pure, tested [`lib/plan-stream.ts`](lib/plan-stream.ts), one file per results tab, named limits, `npm run check`, green [CI](.github/workflows/ci.yml) on every push |
| **Security** | Server-only key handling, a same-origin CSP and security headers, request size and type limits, input validated twice, an injection guard on user text, rate limiting, `npm audit` in CI: [Security](#security) · [SECURITY.md](SECURITY.md) |
| **Efficiency** | Rule checks cost zero tokens, compact prompts, per-step output caps, one fix pass per round, token-aware model routing, a replay cache, a code-split UI: [Performance and efficiency](#performance-and-efficiency) |
| **Testing** | 68 tests in 10 suites (engine, prompts, API, model client, stream client and UI components), 85% line coverage, all in CI: [Testing](#testing) |
| **Accessibility** | Lighthouse 100 on both pages, automated axe checks on the UI components in the test suite (zero violations), labelled inputs, keyboard tabs, a live region for the agent log, reduced motion: [Accessibility](#accessibility) |

## The challenge

Organising an event means fixing a schedule, splitting a limited budget and tracking dozens of small tasks. Mistakes like overspending, clashing timings or forgotten bookings show up too late, usually on the day. A single AI can draft a plan in seconds, but it grades its own homework.

**The brief:** build and deploy an AI event planner. The user enters the **event type, date, budget and number of guests**. Three agents work as a team to produce a **schedule, budget split and checklist**: Mastermind breaks the task into steps and assigns them, Workhorse completes each step, and Devil's Advocate checks for mistakes and risks and sends work back to be fixed. The plan must be practical, checked and ready to use.

## Meet the agents

In Quorum the three roles have names. The app always shows the official role next to the name.

| | Agent | Official role | What it does |
| :-: | --- | --- | --- |
| 🔵 | **Chair** | Mastermind | Reads the brief, sets realistic event hours and a 5–15% contingency reserve, states its assumptions, and assigns three event-specific steps |
| 🟢 | **Analyst** | Workhorse | Builds the schedule, then the budget split, then the checklist (each step sees the earlier work), and fixes whatever comes back |
| 🔴 | **Examiner** | Devil's Advocate | Runs rule checks in code on every draft, adds an AI risk review, and sends flagged work back with exact fix instructions until it can sign off |

## Try it in 60 seconds

1. Open **[quorum-trio.vercel.app/app](https://quorum-trio.vercel.app/app)** (or start at the [landing page](https://quorum-trio.vercel.app/) and press **Open the app**).
2. Click an example such as **College tech fest**, or type your own event, then press **Plan my event**.
3. Watch the **agent room**: Chair assigns, Analyst delivers, Examiner flags problems and sends them back, Analyst fixes them.
4. When it signs off, open the **Review log** tab to see every issue, which round fixed it and the before → after change. Then press **Add to calendar**.

| Plan | Watch | Use |
| --- | --- | --- |
| ![Planner form](docs/screenshots/planner.jpg) | ![Agent room](docs/screenshots/agent-room.jpg) | ![Checked plan with exports](docs/screenshots/results.jpg) |

## How it works

### Architecture

```mermaid
flowchart TB
  subgraph browser["Browser"]
    form["Event form<br/>type · date · budget · guests"]
    room["Live agent room"]
    results["Checked plan<br/>schedule · budget · checklist · review log · risks"]
  end

  subgraph server["Next.js route handler: POST /api/plan"]
    guard["Validate input · size and type limits<br/>rate limit · replay cache"]
    orch["Orchestrator<br/>async generator, streams every hand-off"]
  end

  subgraph agents["The three agents"]
    chair["Chair · Mastermind"]
    analyst["Analyst · Workhorse"]
    examiner["Examiner · Devil's Advocate"]
  end

  rules["Rule checks in code<br/>budget maths · reserve · clashes · hours · dates · coverage"]
  hold["Budget + checklist guards, safety repair<br/>hard limits never break"]
  groq[("Groq<br/>gpt-oss-120b → gpt-oss-20b")]
  offline["Offline rule-based agents<br/>if the model is unavailable"]

  form -->|JSON| guard --> orch
  orch --> chair --> analyst --> examiner
  examiner --> rules
  examiner -->|send back| analyst
  orch --> hold
  chair & analyst & examiner -.-> groq
  groq -.->|unavailable| offline
  orch ==>|NDJSON event stream| room
  orch ==> results
```

### One plan, hand-off by hand-off

```mermaid
sequenceDiagram
  autonumber
  actor You
  participant C as Chair (Mastermind)
  participant A as Analyst (Workhorse)
  participant E as Examiner (Devil's Advocate)
  participant R as Rule checks (code)

  You->>C: event type, date, budget, guests, notes
  C->>A: brief: hours, reserve, assumptions + steps S1, S2, S3
  A->>A: S1 schedule → S2 budget → S3 checklist
  loop up to 3 reviews
    A->>E: draft plan
    E->>R: run every rule check
    R-->>E: rule issues + computed facts (totals, per-guest, clashes)
    E->>E: AI risk review + verdicts on earlier issues
    alt something to fix
      E->>A: send back with exact fix instructions
      A->>A: one fix pass for all flagged sections, then the budget and checklist guards
    else clean
      E-->>You: sign off
    end
  end
  Note over E,You: If hard failures remain after round 3, a deterministic safety repair fixes them before you see the plan
```

### Why the loop converges

```mermaid
stateDiagram-v2
  direction LR
  [*] --> R1
  R1 --> F1: issues
  F1 --> R2
  R2 --> F2: serious issues
  F2 --> R3
  R3 --> Repair: hard failures left
  R1 --> Done: clean
  R2 --> Done: clean
  R3 --> Done: clean
  Repair --> Done
  Done --> [*]

  R1: Review 1 · every issue goes back, minor included
  F1: Fix pass 1
  R2: Review 2 · verify fixes, at most 2 new serious issues
  F2: Fix pass 2
  R3: Review 3 · final verification
  Repair: Safety repair
  Done: Signed off
```

The first review sends everything back. Later reviews mainly verify earlier fixes, may add at most two new blocker/major issues, and code drops repeats. So the reviewer can't nit-pick forever, and every issue ends as **fixed in round N** or **noted as a risk**.

## Requirement coverage

| Requirement | How Quorum handles it | Where to see it |
| --- | --- | --- |
| User enters event type, date, budget, guests | Form with four examples, currency and optional notes. Past dates, zero guests and bad budgets are rejected in the browser **and** on the server | `/app` form · [`lib/validators.ts`](lib/validators.ts) `validateInput` |
| Mastermind breaks the task into steps and assigns them | **Chair** sets event hours (setup and cleanup included), a 5–15% reserve and up to 5 assumptions, then writes three event-specific steps | Agent room → "assigned" · [`prompts/mastermind.ts`](prompts/mastermind.ts) |
| Workhorse completes each step | **Analyst** runs S1 → S2 → S3 in order; each step sees the earlier work, so every paid budget line gets a booking task | Agent room → "delivered" · [`prompts/workhorse.ts`](prompts/workhorse.ts) |
| Devil's Advocate checks mistakes and risks | **Examiner** runs dozens of **deterministic checks in code** per review (76–104 in our test runs) plus an **AI risk review** (realistic costs, missing essentials, safety, weather, lead times) | Review log tab · [`lib/validators.ts`](lib/validators.ts) · [`prompts/devils-advocate.ts`](prompts/devils-advocate.ts) |
| …and sends work back to be fixed | Flagged sections go back with exact instructions; every fix is re-checked by code and verified by the reviewer, for up to 3 reviews | Agent room → "sent back" / "fixed" · [`lib/orchestrator.ts`](lib/orchestrator.ts) |
| Schedule, budget split, checklist | Timeline, a budget bar and table that add up to the rupee, and a checklist grouped by due date | Results tabs · [`components/results/`](components/results/) |
| Practical, checked, ready to use | No hard rule failures in a finished plan. Export to calendar (.ics), print/PDF, copy as text, download JSON, tick tasks off (saved in your browser) | Results → action buttons · [`lib/export.ts`](lib/export.ts) |
| Deployed | Next.js on Vercel, Groq key held on the server only | App: [quorum-trio.vercel.app/app](https://quorum-trio.vercel.app/app) · landing: [quorum-trio.vercel.app](https://quorum-trio.vercel.app/) |

## What makes it different

- **The skeptic doesn't trust the model with maths.** Totals, the reserve, clashing slots, event hours and impossible dates are checked in plain code on every draft. Examiner gets those numbers as FACTS and is asked only for what code can't judge.
- **Real back-and-forth, not one big prompt.** Rule issues are re-verified by code, AI issues by the reviewer's own verdicts. You can trace every issue from "flagged" to "fixed in round N".
- **Hard limits always hold.** A fix can move money between lines but can never drop the 5% reserve or go over the total: a budget guard runs after every fix, and once more before delivery so every plan adds up exactly. A fix can reword or add tasks but can't quietly drop one nobody flagged: a checklist guard puts it back. A safety repair runs before anything reaches you.
- **It never leaves you with nothing.** A chain of three Groq models with token-aware routing between them (rate limits are per model), automatic fallback, and offline rule-based agents if the model API is down. The UI always says which one ran.
- **Everything is visible.** A live log of every hand-off, the severity and source of each issue (rule check or AI review), and before → after diffs of every fix.

## A real run

**On the live deployment** (the GIF above): an 8-year-old's terrace birthday, 35 guests, ₹25,000.

| | Result |
| --- | --- |
| Issues caught / fixed | **5 / 5**, all fixed in round 2 |
| Rule checks run in code | **237** |
| Review rounds | **2** (signed off when every rule check and the risk review came back clean) |
| Model calls · time | **7** · **19.8 s** (Groq `gpt-oss-120b`) |
| Budget guard | The fix left ₹2,000 unallocated, so the guard put it into the reserve: lines + reserve = exactly ₹25,000 |

What Examiner caught, and what Analyst changed:

| Examiner flagged | Analyst fixed (before → after) |
| --- | --- |
| **Major** · food at ₹11,250 (45%) leaves little room beyond the reserve | Catering ₹11,250 → ₹9,000 (₹257 per guest) |
| Minor · the decorations line is below the ₹5,250 estimate for rentals | Decorations and rentals ₹5,000 → ₹5,250 |
| Minor · check that the magician's 1-hour show fits the schedule | Magician moved to 17:45–18:45, free play and music after it |
| Minor · a 45-minute setup is tight for 35 guests and food stations | Setup 15:00–15:45 → 15:00–16:00, with a buffer after it |
| Minor · the cleanup slot is tight | Cleanup 19:45–21:00 → 19:30–21:00 |
| *(budget guard, in code)* | Reserve ₹2,500 → ₹4,500 so lines + reserve stay at ₹25,000 |

**More live runs:**

| Event | Guests · budget | Issues caught → fixed | Rule checks | Reviews | Budget at the end |
| --- | --- | --- | --- | --- | --- |
| Wedding reception | 250 · ₹8,00,000 | 5 → 5 | 297 | 2 | exactly ₹8,00,000 |
| College tech fest | 400 · ₹1,50,000 | 10 → 8 (2 kept as noted risks) | 383 | 3 | exactly ₹1,50,000; the guard moved ₹5,000 into the reserve |
| College tech fest (re-run, final build) | 400 · ₹1,50,000 | 11 → 9 (2 kept as noted risks) | 315 | 3 | exactly ₹1,50,000 · 9 model calls · 43.5 s |
| AI workshop | 80 · ₹60,000 | 8 → 6 (2 kept as noted risks) | 377 | 3 | exactly ₹60,000 |

## Performance and efficiency

Model calls are the slow, rate-limited part, so most of the work goes into making fewer and smaller ones.

| Where | What it does | Why it matters |
| --- | --- | --- |
| Rule checks in code | Hundreds of checks per plan (237–383 in our live runs: totals, reserve, clashes, hours, dates, coverage) in plain TypeScript | Zero tokens, instant, and never wrong about arithmetic |
| Compact prompts | Plans go to the model as short pipe-separated tables, not JSON | Fewer input tokens per call |
| Output caps per step | Schedule 1,400, budget 1,000, checklist 1,800 tokens; a fix gets only the caps of the sections it touches | Groq counts the cap against the per-minute budget up front, so smaller caps mean less waiting |
| One fix pass per round | Every flagged section is fixed in a single call, not one call per section | 7–9 model calls for a whole plan |
| Early sign-off | The loop stops as soon as a review is clean; later reviews only verify and may add at most two new serious issues | No wasted rounds, guaranteed to end |
| Token-aware routing | Each call goes to whichever model in the chain (gpt-oss-120b → gpt-oss-20b → qwen3.8-27b) has room, from the rate-limit headers; it waits only as long as the bucket needs | Fewer 429s, shorter waits |
| A three-model chain | Groq's daily token quotas are per model, so a third model with its own quota takes over when both gpt-oss quotas are used up | With both gpt-oss models at their daily limit, a real run stayed fully on AI models (no offline fallback) in 26 s |
| Fail fast on long limits | Groq's retry hints are parsed in hours, minutes and seconds ("try again in 7m26s"); if every model is blocked for more than 15 s, that step falls back to the offline agent at once | Under an exhausted daily quota a test run took 35 s instead of 4.7 min of futile retries |
| Stop on disconnect | When the browser goes away (Stop button, closed tab), the agent loop ends at its next step and nothing more is sent | No model calls or quota spent on a plan nobody will see |
| Lean requests and responses | gpt-oss runs at low reasoning effort, and `include_reasoning: false` keeps the unused reasoning text out of every response (with an automatic retry without it if a model ever rejects the flag) | Fewer tokens counted per call, smaller responses |
| Replay cache | An identical request within 15 minutes is replayed from an in-memory LRU cache, without counting against the rate limit | Repeat demos cost no model calls |
| Client | The model badge is rendered on the server (no extra request on load), the results view is code-split and preloaded while the agents work, log rows are memoised, the hero image is preloaded, and the canvas animation pauses off screen or with reduced motion | Faster first load, no re-render of the whole log on each event |

A typical run on Groq's free tier takes 7–9 model calls and 20–60 seconds. Everything streams, so the agent room shows progress the whole time.

**Lighthouse on the live site** (mobile, 9 Dec 2026):

| Page | Performance | Accessibility | Best practices | SEO |
| --- | :-: | :-: | :-: | :-: |
| `/app` (planner) | 98 | 100 | 100 | 100 |
| `/` (landing) | 71 | 100 | 100 | 100 |

The landing page's performance score is held back by its intro animation, which delays the headline's first paint on purpose.

## Testing

`npm test` runs **68 tests in 10 suites**; `npm run test:coverage` reports **85% line coverage** of the engine, prompts, API and stream client (100% of the prompt builders). GitHub Actions runs them on every push.

| Suite | Tests | What it checks |
| --- | :-: | --- |
| [`validators.test.ts`](tests/validators.test.ts) | 17 | Input validation, every rule check, the safety repair, the budget guard (a replay of a live run where a fix deleted the reserve) and the checklist guard (modelled on a run where a fix lost the first-aid kit and rain tent) |
| [`prompts.test.ts`](tests/prompts.test.ts) | 7 | Every agent prompt: roles, the `<event>` injection guard, earlier work passed to later steps, exact totals and the minimum reserve in fix prompts, strict response schemas |
| [`ui.test.tsx`](tests/ui.test.tsx) | 4 | UI components in a simulated browser: the agent room's live region and role labels, results tabs with arrow keys and one visible panel, every export button, the model badge; each checked with axe-core for accessibility violations |
| [`helpers.test.ts`](tests/helpers.test.ts) | 6 | Model output parsing and export helpers |
| [`route.test.ts`](tests/route.test.ts) | 6 | `POST /api/plan`: 415 / 413 / 400 rejections, validation, NDJSON streaming, cache replay, the rate limit, a client disconnecting mid-stream |
| [`groq.test.ts`](tests/groq.test.ts) | 11 | The Groq client with a mocked network: the model chain, primary model, fallback on a rate limit, hand-off to the extra model on daily limits, fail fast on a bad key or a daily limit, retry-hint parsing, the request shape (low reasoning, no reasoning text) and its self-healing fallback |
| [`plan-stream.test.ts`](tests/plan-stream.test.ts) | 6 | The browser's stream reader (events split across chunks, multi-byte characters) and the agent-room text for every event |
| [`orchestrator.test.ts`](tests/orchestrator.test.ts) | 4 | The full agent loop in order, send-back and fix on a tight budget, an exact budget with a ≥5% reserve for three events, the brief sanitiser |
| [`cache.test.ts`](tests/cache.test.ts) | 4 | The replay cache (expiry, LRU eviction) and the sliding-window rate limiter |
| [`export.test.ts`](tests/export.test.ts) | 3 | The calendar file (RFC 5545 escaping and folding), the text export, before → after diffs |

**CI** ([`ci.yml`](.github/workflows/ci.yml)): `npm ci` → `npm audit` (runtime dependencies) → lint → typecheck → Prettier check → tests with coverage → production build, with no API key (the offline agents cover the tests and the build).

## Security

Full details in [SECURITY.md](SECURITY.md).

- **Keys stay on the server.** The modules that read `GROQ_API_KEY` import `server-only`, so bundling them into browser code fails the build. No secrets are committed.
- **Input is validated twice**, in the browser and in the API route. The API accepts only JSON objects under 8 KB (415 / 413 / 400 otherwise).
- **Prompt-injection guard.** User text reaches the model only inside an `<event>` block that every agent is told to treat as data. Model replies are validated and normalised in code, and hard limits are enforced by rule checks and guards, not by trusting the model.
- **Headers.** A same-origin Content-Security-Policy, `X-Frame-Options: DENY`, `nosniff`, strict referrer and permissions policies, HSTS, and no `X-Powered-By`.
- **Abuse limits.** A per-IP sliding-window limit of 6 new plans per 10 minutes; replays of an identical recent request don't call the model.
- **No data at rest.** Nothing is written to disk or a database. Finished plans stay only in server memory for 15 minutes for replays; checklist ticks are saved in your own browser.

## Accessibility

Lighthouse scores both pages **100** for accessibility, and the test suite runs **axe-core** on the agent room, results view and model badge (zero violations). Inputs are labelled, errors are announced with `role="alert"`, results tabs are keyboard-navigable with the arrow keys, the agent log is an `aria-live` region, focus moves to the result, focus rings are visible, a skip link jumps to the content, motion respects `prefers-reduced-motion`, and there's a print stylesheet for the plan.

## How it was built (with AI)

Built during the event window (9 Dec 2026, 9:00 AM–2:00 PM IST) with **Claude Code**, one structured prompt per step. Every step (0–23) is in [PROMPTS.md](PROMPTS.md).

1. **Plan first.** The problem statement went in together with the judging rubric. The first prompt asked for a requirement checklist, an approach with a twist, and a timed plan. "Check maths in code, not with the model" came from there.
2. **Engine before UI.** Types, rule checks, agent prompts, the orchestrator and a streaming API were built and tested end to end with offline agents before any screen existed.
3. **Tuned on real runs.** Live Groq runs exposed real problems. The reviewer asked for things outside the hard limits, misread the per-guest budget as food money, nit-picked every round, once a fix deleted the reserve and another dropped unflagged tasks. Each became a prompt change or a guard in code, with a test.
4. **Measured, then improved.** After the first AI evaluation (93.6/100), each weak area was improved against real measurements: Lighthouse on the live site, test coverage, and a production build checked for CSP violations.

## What was built before the event

The **landing page design** (layout, styles, nav, the scroll-driven WebGL door scene and the motion) is adapted from a landing template prepared before the event. The organisers allowed pre-built UI. During the event it was scoped so it cannot affect the planner, and rewritten with Quorum's copy.

Everything else was built inside the event window: the agents, orchestrator, rule checks, guards, prompts, Groq client, API, planner UI, exports, tests, CI and these docs.

## Run it locally

```bash
git clone https://github.com/Harshraj9142/quorum.git
cd quorum
npm install
cp .env.example .env.local   # add your own GROQ_API_KEY (without one it runs on the offline agents)
npm run dev                  # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` · `npm start` | Production build and server |
| `npm test` | 68 tests |
| `npm run test:coverage` | Tests with a coverage report |
| `npm run check` | Lint + typecheck + Prettier check + tests (what CI runs, minus the build) |
| `npm run format` | Format the code with Prettier |

| Variable | Default | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY` | none | Enables the AI agents (without it, offline agents run) |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Primary model |
| `GROQ_FALLBACK_MODEL` | `openai/gpt-oss-20b` | Fallback model(s), comma-separated; also extra rate-limit headroom |
| `GROQ_EXTRA_MODELS` | `qwen/qwen3.8-27b` | Models tried after the fallbacks, each with its own daily quota; set to an empty string to turn off |

## Tech stack

| Layer | Tools |
| --- | --- |
| App | Next.js 16 (App Router, streaming route handler), React 19, TypeScript (strict), Tailwind CSS v4 |
| AI | Groq `openai/gpt-oss-120b` → `openai/gpt-oss-20b` → `qwen/qwen3.8-27b`, JSON-schema output; offline rule-based agents as the last resort |
| Quality | Vitest with V8 coverage, React Testing Library + axe-core, ESLint, Prettier, GitHub Actions |
| Landing | GSAP ScrollTrigger, Lenis, a hand-written WebGL shader |
| Hosting | Vercel |

## Project structure

```
app/                 landing (/), planner (/app), error and 404 pages, robots, sitemap, /api/plan (streams agent events)
components/          Planner (form), AgentRoom (live log), Results (tabs, exports), ModeBadge, ExampleRun
components/results/  one file per results tab (schedule, budget, checklist, review log, risks)
components/landing/  hero (WebGL door scene), nav, footer, how-it-works, "a real run"
lib/                 orchestrator, plan-stream (stream reader + log text), Groq/Gemini clients, cache, exports, examples
lib/rules/           units, input validation, normalising model output, rule checks, guards, safety repair
lib/agents/          model-backed and offline versions of the three agents (one shared interface)
prompts/             Chair, Analyst and Examiner prompts + JSON response schemas
tests/               10 Vitest suites (including UI tests with axe-core)
docs/                demo.gif and screenshots used in this README
public/brand/        landing photos
```

## Status, limits and next steps

- ✅ **Working:** the full three-agent loop with live streaming, rule checks, AI review, send-back and re-verification, the budget and checklist guards, exports and the offline fallback.
- ⚠️ **Limits:** costs are model estimates, not live vendor quotes. Plans cover single-day events. On Groq's free tier a plan takes 20–90 seconds when many runs happen close together.
- 🔜 **Next:** multi-day events, editing a plan and re-running only the affected checks, and vendor price lookups for the budget lines.

## License

[MIT](LICENSE) © 2026 Harsh Raj. The landing page photos in `public/brand/` come from the pre-event template (see [What was built before the event](#what-was-built-before-the-event)) and are not covered by this license.

Built at **PromptWars** by Hack2skill × Syntax Squad.
