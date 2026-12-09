# Quorum: an AI event planner with a built-in skeptic

> Three AI agents plan your college fest, workshop or birthday party. One plans, one builds, and one tries to break the plan. No plan ships without a quorum: they keep going until the schedule, budget split and checklist actually hold up.

**🔗 Live app:** LIVE_URL_TBD · **💻 Code:** [github.com/Harshraj9142/quorum](https://github.com/Harshraj9142/quorum) · **📝 Prompt log:** [PROMPTS.md](PROMPTS.md) · **🤖 Agent prompts:** [`prompts/`](prompts/) · **💼 LinkedIn post:** LINKEDIN_URL_TBD

## The challenge

Organising an event means deciding a schedule, splitting a limited budget and tracking many small tasks. Mistakes like overspending, clashing timings or forgotten items show up too late. A single AI can draft a plan quickly but may not catch its own mistakes.

**Build and deploy an AI Event Planner** where the user enters the event type, date, budget and number of guests, and three agents work as a team to create a schedule, budget split and checklist:

- **Mastermind** breaks the task into steps and assigns them.
- **Workhorse** completes each step.
- **Devil's Advocate** checks for mistakes and risks, and sends work back to be fixed.

The goal is a plan that is practical, checked and ready to use.

### The agents

In Quorum the three roles have names, and the UI always shows the official role in brackets:

| In Quorum | Official role | Job |
| --- | --- | --- |
| **Chair** | Mastermind | Sets the event hours, reserve and assumptions; assigns three steps |
| **Analyst** | Workhorse | Builds the schedule, budget split and checklist; fixes what comes back |
| **Examiner** | Devil's Advocate | Runs rule checks in code plus an AI risk review; sends work back |

### How Quorum covers every requirement

| Requirement | How Quorum handles it | Where to see it |
| --- | --- | --- |
| User enters event type, date, budget, guests | Form with examples, currency and optional notes. Past dates, zero guests and bad budgets are rejected on the client **and** the server | Live app → "Your event"; [`lib/validators.ts`](lib/validators.ts) `validateInput` |
| Mastermind breaks the task into steps and assigns them | Sets realistic event hours, a 5–15% contingency reserve and its assumptions, then writes three event-specific steps for Workhorse (S1 schedule, S2 budget, S3 checklist) | Agent room → "assigned"; [`prompts/mastermind.ts`](prompts/mastermind.ts) |
| Workhorse completes each step | Runs the steps in order; each step sees the earlier work, so the checklist books every budget line | Agent room → "delivered"; [`prompts/workhorse.ts`](prompts/workhorse.ts) |
| Devil's Advocate checks mistakes and risks | 60–120 **deterministic checks in code** per review (budget maths, reserve, time clashes, event hours, overdue or late tasks, unbooked budget lines) plus an **AI risk review** (realistic costs, missing essentials, safety, weather) | Review log tab; [`lib/validators.ts`](lib/validators.ts), [`prompts/devils-advocate.ts`](prompts/devils-advocate.ts) |
| …and sends work back to be fixed | Flagged sections go back to Workhorse with exact fix instructions; each fix is re-checked by code and verified by the reviewer, for up to 3 reviews | Agent room → "sent back" / "fixed"; [`lib/orchestrator.ts`](lib/orchestrator.ts) |
| Schedule, budget split, checklist | Timeline, budget bar and table that adds up exactly, checklist grouped by due date | Results tabs; [`components/Results.tsx`](components/Results.tsx) |
| Practical, checked, ready to use | The final plan has no hard rule failures (a safety repair guarantees it). Export to calendar (.ics), print/PDF, copy as text, tick tasks off (saved in the browser) | Results → action buttons; [`lib/export.ts`](lib/export.ts) |
| Deployed web app | Next.js on Vercel | LIVE_URL_TBD |

## Try it in 60 seconds

1. Open the live app, press **Open the app**, and click the **College tech fest** example (or type your own event).
2. Press **Plan my event** and watch the **agent room**: Chair (Mastermind) assigns steps, Analyst (Workhorse) delivers, Examiner (Devil's Advocate) flags problems and sends them back.
3. When it signs off, open **Review log** to see every issue caught, which round fixed it, and the before → after changes. Then **Add to calendar**.

## What makes it different

- **The skeptic does not trust the model with maths.** Arithmetic, clashing times and impossible dates are checked in plain code on every draft. The AI reviewer gets those computed numbers as facts and is asked only for what code cannot judge.
- **Real back-and-forth, not one big prompt.** Rule issues are re-verified by code, AI issues by the reviewer's own verdicts, and every issue ends as *fixed in round N* or *noted as a risk*. The first review sends back even minor notes; later reviews mainly verify, so the loop converges instead of nit-picking forever.
- **Hard limits are respected.** Fixes must stay inside the budget, the date and the event hours. If the agents run out of rounds, a deterministic safety repair fixes any hard failure before the plan reaches you.
- **It never leaves you with nothing.** A primary and a fallback Groq model (rate limits are per model), token-aware routing between them, and offline rule-based agents if the model API is unavailable. The UI always says which one ran.
- **Everything is visible.** A live agent log, issue severity and source (rule check vs AI review), and diffs of what each fix changed.

## How it works

```mermaid
flowchart LR
  U[Event form] -->|POST /api/plan| API[Route handler<br/>NDJSON stream]
  API --> M[Chair · Mastermind<br/>hours, reserve, 3 steps]
  M --> W[Analyst · Workhorse<br/>S1 schedule → S2 budget → S3 checklist]
  W --> D{Examiner · Devil's Advocate<br/>rule checks in code<br/>+ AI risk review}
  D -->|issues: send back| F[Analyst fix pass]
  F --> D
  D -->|passed or 3 reviews| S[Safety repair<br/>hard failures only]
  S --> R[Checked plan<br/>schedule · budget · checklist · risks]
  API -. events .-> UI[Live agent room]
```

- **Agents:** [`lib/orchestrator.ts`](lib/orchestrator.ts) runs the loop and streams each hand-off. The agents share one interface ([`lib/agents/types.ts`](lib/agents/types.ts)) with a model-backed implementation ([`lib/agents/llm.ts`](lib/agents/llm.ts)) and an offline one ([`lib/agents/offline.ts`](lib/agents/offline.ts)).
- **Model calls:** [`lib/groq.ts`](lib/groq.ts) requests JSON-schema output, reads Groq's rate-limit headers, routes each call to the model with room, and falls back to the second model on failure. [`lib/llm.ts`](lib/llm.ts) picks the provider (Gemini is an optional backup).
- **Prompts:** every agent prompt is in [`prompts/`](prompts/): role, team context, hard limits, output schema, and a guard that treats user notes as data, not instructions.

## Quality, safety and accessibility

- **Tests:** `npm test` runs Vitest suites covering input validation, every rule check (overspend, missing reserve, clashes, out-of-hours slots, late or overdue tasks, unbooked budget lines), the safety repair, the full agent loop and the brief sanitiser.
- **Security:** the API key stays on the server; inputs are validated twice; notes are wrapped as data in prompts (prompt-injection guard); per-IP rate limit on the API; nothing is stored server-side.
- **Accessibility:** labelled inputs, errors announced with `role="alert"`, keyboard-navigable tabs (arrow keys), an `aria-live` agent log, focus moved to the result, visible focus rings, reduced-motion support and a print stylesheet.

## How it was built (with AI)

Built during the event window (9 Dec 2026, 9:00 AM–2:00 PM IST) with **Claude Code**, prompted step by step. The full prompt log is in [PROMPTS.md](PROMPTS.md).

1. **Plan first:** the problem statement went in with the judging rubric. The first prompt asked for a requirement checklist, an approach with a clear twist, and a timed plan. That is where "check maths in code, not by the model" came from.
2. **Engine before UI:** types, deterministic validators, agent prompts, the orchestrator and a streaming API route were built and tested end to end with offline agents before any UI existed.
3. **Tuned on real runs:** after switching to Groq, live runs exposed real problems: the AI reviewer asked for things outside the hard limits, misread the per-guest budget as food money, and raised new nit-picks every round. The prompts were rewritten (respect limits, cite where money comes from, verify then converge), code now filters duplicate issues, and each call's token budget was sized to Groq's per-minute limits.

## What was built before the event

The **landing page design** (layout, styles, nav, the scroll-driven WebGL door scene and the motion) is adapted from a landing template prepared before the event. The organisers allowed pre-built UI. During the event it was scoped so it cannot affect the planner, and rewritten with Quorum's copy.

Everything else was built inside the event window: the agents, orchestrator, rule checks, prompts, Groq client, planner UI, exports, tests and these docs.

## Run it locally

```bash
git clone https://github.com/Harshraj9142/quorum.git
cd quorum
npm install
cp .env.example .env.local   # add your own GROQ_API_KEY (works without one, using offline agents)
npm run dev                  # http://localhost:3000
npm test
```

## Tech stack

Next.js 16 (App Router, streaming route handler) · React 19 · TypeScript · Tailwind CSS v4 · Groq (`openai/gpt-oss-120b`, fallback `openai/gpt-oss-20b`) · Vitest · GSAP ScrollTrigger + Lenis and a hand-written WebGL shader for the landing page

## Project structure

```
app/            landing page (/), the planner (/app), layout, styles (landing.css is scoped to the landing), /api/plan route (streams agent events)
components/     Planner (form + stream), AgentRoom (live log), Results (tabs, exports), ExampleRun, HeroField
components/landing/  Hero (WebGL door scroll scene), Nav, Footer, How-it-works cards, A real run (copy in lib/landing.ts)
public/brand/   landing photos
lib/            orchestrator, validators (rule checks + safety repair), groq/gemini clients, exports
lib/agents/     model-backed and offline implementations of the three agents
prompts/        Chair (Mastermind), Analyst (Workhorse) and Examiner (Devil's Advocate) prompts + response schemas
tests/          Vitest suites
```

## Status and limits

- ✅ Working: the full three-agent loop with live streaming, rule checks, AI review, send-back and re-verification, exports, offline fallback.
- ⚠️ Costs are model estimates, not live vendor quotes. Plans cover single-day events.
- ⏱️ On Groq's free tier a plan takes roughly 30–90 seconds because of per-minute token limits; the agent room shows progress throughout.
