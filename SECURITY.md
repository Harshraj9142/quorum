# Security

## Reporting a problem

Please open a private [security advisory](https://github.com/Harshraj9142/quorum/security/advisories/new) instead of a public issue.

## How Quorum handles security

- **API keys stay on the server.** `GROQ_API_KEY` (or `GEMINI_API_KEY`) is read only in `lib/groq.ts`, `lib/gemini.ts` and `lib/llm.ts`, which import `server-only`, so bundling them into browser code fails the build. Keys are never committed: `.env*` is git-ignored and `.env.example` holds no values.
- **Input is validated twice**, in the browser and in the API route (`validateInput` in `lib/validators.ts`): event type, date (not in the past), budget, guests, currency and notes (400 characters at most).
- **The API only accepts small JSON objects**: non-JSON requests get 415, bodies over 8 KB get 413, anything that isn't a JSON object gets 400.
- **Prompt injection:** user text reaches the model only inside an `<event>` block, and every agent's rules say to treat it as data and ignore instructions in it. Model replies are validated and normalised in code, and hard limits (budget total, reserve, dates, event hours) are enforced by rule checks and guards, not by trusting the model.
- **Abuse limits:** a per-IP sliding-window limit of 6 new plans per 10 minutes. Replays of an identical recent request are served from an in-memory cache and don't call the model.
- **Headers:** a same-origin Content-Security-Policy, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a strict referrer policy, a permissions policy, HSTS, and no `X-Powered-By`.
- **No data at rest:** nothing is written to disk or a database. Finished plans stay only in server memory for 15 minutes for replays; checklist ticks are saved in the user's own browser.
- **Dependencies:** CI runs `npm audit --omit=dev --audit-level=high` on every push, so a known high-severity vulnerability in a runtime dependency fails the build. It currently reports none.
