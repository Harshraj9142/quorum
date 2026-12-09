# Prompt log

How Quorum was built with an AI coding agent (Claude Code), step by step.

**Built:** 9 Dec 2026, 9:00 AM–2:00 PM IST · **Tool:** Claude Code · **In-app model:** Groq (`openai/gpt-oss-120b`, fallback `openai/gpt-oss-20b`)

_Prompts are listed in the order they were used, lightly edited for clarity and structure (the originals were informal chat messages, partly in Hinglish). Notes under each prompt say what it produced._

---

## 0. Context given before the problem was released

> I'm entering PromptWars, a 5-hour solo hackathon judged on creativity, problem-solving, output quality, prompt clarity, accuracy/relevance and presentation. An AI shortlists entries and humans pick the winners. Build with Next.js + Tailwind and deploy on Vercel. All code must be written inside the event window, commit messages should follow Conventional Commits, and you write the README, this prompt log and the in-app prompts.

**Produced:** a plan of attack (plan → engine → UI → tests → docs), a design brief for the visual style (dark editorial look, Satoshi + JetBrains Mono), and a README structure mapped to the rubric. No product code.

## 1. Kickoff (9:01)

> **Goal:** Build and deploy the problem below.
> **Problem:** _The Agent Trio (AI Event Planner)._ The user enters event type, date, budget and number of guests. Three AI agents work as a team to create a schedule, budget split and checklist. Mastermind breaks the task into steps and assigns them; Workhorse completes each step; Devil's Advocate checks for mistakes and risks and sends work back to be fixed. The goal is a plan that is practical, checked and ready to use.
> **Do:** list the requirements, pick an approach with a clear twist, define the MVP, and start building now.

**Produced:**
- Requirements checklist R1–R5 (inputs, three agents with distinct roles, three deliverables, "checked and ready to use", deployed).
- The core idea: Devil's Advocate should **check maths, times and dates in code**, because a model is unreliable at arithmetic, and use the model only for soft risks.
- Architecture: streaming API route → orchestrator → agents with one shared interface; the live "agent room"; exports (.ics, print, copy).
- Engine first: types, ~20 rule checks with a safety repair, agent prompts with JSON response schemas, the orchestrator loop, and offline rule-based agents so the app works without a model key. 16 Vitest tests, all green.

## 2. Visual design

> **Goal:** Set up the app's visual design system and landing page.
> **Requirements:** dark editorial look, colours as Tailwind theme tokens (#0b0b0b background, #16191e surfaces, #e7e9d6 text, muted #8a9099, accents teal/green/red); Satoshi for text, JetBrains Mono for labels and numbers; big two-tone headlines with tight letter-spacing; mono uppercase kickers; faint guide lines and film grain; 48px buttons; cards; fully responsive; respects reduced motion; no UI libraries.
> **Done when:** the build passes and it looks right at 1440px and 390px.

**Produced:** the hero with the form beside it, the agent room (three agent cards + live log), the results tabs (schedule, budget bar + table, checklist, review log with before → after diffs, risks), and the how-it-works section. Agent colours carry through everything: Mastermind teal, Workhorse green, Devil's Advocate red.

## 3. Switch the model provider to Groq

> Use Groq for the agents instead of Gemini: Gemini's free tier allows too few calls. Also make the landing page closer to the look we planned before the event, with motion.

**Produced:**
- A provider layer: Groq client with JSON-schema output, Gemini kept as an optional backup, and offline agents when no key is set.
- The plan context in prompts switched from JSON to compact lines (about 40% fewer tokens).
- A hand-written WebGL background: three soft lights in the agents' colours orbiting each other. It pauses off-screen and stays still for reduced motion. Plus entrance and scroll-reveal animations.

## 4. Model names in env + a second Groq model as fallback

> Put the model name in the env file, and add a fallback model that is also on Groq.

**Produced:**
- Checked Groq's live model list. `llama-3.3-70b-versatile` was gone, so I test-called each chat model with a JSON schema: `qwen` ignored the schema, and both `gpt-oss` models returned clean JSON.
- `.env`: `GROQ_MODEL=openai/gpt-oss-120b`, `GROQ_FALLBACK_MODEL=openai/gpt-oss-20b`.
- Groq's rate limits are per model, so the fallback also doubles capacity. The client tries the primary model, switches on rate limits or errors, and waits only as long as needed.

## 5. A proper landing page

> Make the home page a full landing page like the one we planned, with "Open the app" buttons, and move the planner inside the app.

**Produced:**
- `/` is now a landing page: hero with "Open the app", a replay of a real recorded run (an 8-year-old's terrace birthday) in an agent-room card, the problem, how it works and the review loop, the rule checks, numbers, "ready to use" features, and a final call to action.
- `/app` is the planner. A shared nav and footer link the two pages.

## 6. Tuning on real runs (found by testing, no new prompt)

Live runs against Groq showed problems that the offline tests could not:

| What a real run showed | Change |
| --- | --- |
| The AI reviewer asked for setup time before the event start, while the rule check said "stay inside event hours": the two fought for three rounds | Mastermind's event hours now include setup and cleanup; Devil's Advocate must keep every fix inside the hard limits (budget, date, hours) |
| The reviewer raised new, finer nit-picks every round (5 → 12 issues), so the loop never converged | Reviews after the first mainly verify earlier issues and may add at most 2 new serious ones; code drops AI issues that repeat a rule finding or an earlier issue |
| The reviewer read "₹375 per guest" (the whole budget) as food money and asked for ₹1.5 lakh of catering; Workhorse obeyed and overspent | FACTS now say the per-guest figure covers all costs and list food per guest separately; fixes that need money must name the line it comes from; hard limits override fix requests |
| Groq returned 429s mid-run: it counts prompt + `max_completion_tokens` against 8,000 tokens per minute per model | Output caps sized per deliverable; one Workhorse pass fixes all flagged sections; requests go to the model whose token bucket has room |
| The offline fallback marked AI issues "resolved" just because it cannot detect them | It now only judges the issues its own rules can check; the rest stay open and are reported as risks |
| A first review that passed with minor notes left them unfixed | The first review sends minor notes back too; later reviews only chase blockers and majors |

## 7. Use the landing UI prepared before the event

> Use the landing page UI I built before the event as this project's landing page (the organisers allow pre-built UI), and keep the "Open the app" buttons that lead into the planner.

**Produced:**
- The template's landing (WebGL door scene with a halftone reveal, pinned scroll, nav, cards, footer) ported into `components/landing/`, with all copy in `lib/landing.ts`.
- Its stylesheet scoped under `.landing` and placed in Tailwind's components layer, so it cannot change the planner and Tailwind utilities still win.
- A "real run" section: the recorded agent log next to the rule checks.

## 8. A professional name

> Suggest a professional, unique name for the project and the agents. Show the new names on the front end, with the official role names in brackets.

**Produced:**
- Project: **Quorum** ("No plan ships without a quorum").
- Agents: **Chair** (Mastermind), **Analyst** (Workhorse), **Examiner** (Devil's Advocate), shown with the official role in brackets across the landing, the agent room, the log, the results and the docs.
- The in-app prompts introduce each agent by its new name with its role ("You are Examiner (the Devil's Advocate)…"), so model output uses the same names.

## 9. GitHub repo

> Push it to GitHub under the name quorum, and rename the project folder to match. I'll deploy it on Vercel.

**Produced:** the folder renamed to `quorum` and a public repo `Harshraj9142/quorum` with a Conventional Commit history, ready for a Vercel import (env vars: `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_FALLBACK_MODEL`).

---

## In-app agent prompts

All three agents' prompts live in [`prompts/`](prompts/). Each one has:

- **Team context:** every agent knows all three roles, so hand-offs make sense.
- **A single job** with numbered instructions and what good output looks like.
- **Hard limits:** total budget, event date, event hours.
- **A JSON response schema:** structured output, validated and normalised in code.
- **An injection guard:** text inside `<event>` is user data, never instructions.

| Agent | File | Notes |
| --- | --- | --- |
| Chair (Mastermind) | [`prompts/mastermind.ts`](prompts/mastermind.ts) | Sets hours and reserve, states assumptions, writes three event-specific steps |
| Analyst (Workhorse) | [`prompts/workhorse.ts`](prompts/workhorse.ts) | One prompt per step, plus a fix prompt that lists the reviewer's issues and the exact numbers to hit |
| Examiner (Devil's Advocate) | [`prompts/devils-advocate.ts`](prompts/devils-advocate.ts) | Receives code-computed FACTS and rule findings; returns verdicts on earlier issues, new issues and remaining risks |
| Shared | [`prompts/shared.ts`](prompts/shared.ts) | Team description, rules, and compact event, brief and plan blocks |
