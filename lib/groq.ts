// Groq client (OpenAI-compatible chat completions) with JSON-schema output.
// Server-only: reads GROQ_API_KEY, GROQ_MODEL, GROQ_FALLBACK_MODEL and GROQ_EXTRA_MODELS from the environment.
//
// Groq limits tokens per minute and per day for each model separately, and counts prompt +
// max_completion_tokens up front. So each request goes to whichever model in the chain has room right
// now (tracked from the rate-limit headers), the next model takes over on failure, and we only wait
// as long as a bucket needs to refill.

import "server-only"; // reads API keys: importing this from browser code fails the build

import { LLMError, parseJSON, toJsonSchema, type GenerateOptions } from "./schema";

const URL = "https://api.groq.com/openai/v1/chat/completions";
const MAX_ATTEMPTS = 6;
const MAX_WAIT_MS = 15_000;

/**
 * Extra models tried after the primary and fallback. Each has its own daily quota on Groq's free tier,
 * so the agents stay on a real model when the gpt-oss quotas run out. Set GROQ_EXTRA_MODELS="" to turn off.
 */
const DEFAULT_EXTRA_MODELS = "qwen/qwen3.8-27b";

const list = (value: string | undefined) =>
  (value ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

/** The model chain, in order: GROQ_MODEL, then GROQ_FALLBACK_MODEL (comma-separated), then the extras. */
export function groqModels(): string[] {
  const primary = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
  const fallbacks = list(process.env.GROQ_FALLBACK_MODEL || "openai/gpt-oss-20b");
  const extras = list(process.env.GROQ_EXTRA_MODELS ?? DEFAULT_EXTRA_MODELS);
  return [...new Set([primary, ...fallbacks, ...extras])];
}

export function groqModel(): string {
  return groqModels()[0];
}

/** Models that honour response_format json_schema (verified); others get JSON mode plus the schema in the prompt. */
const supportsJsonSchema = (model: string) => /gpt-oss|kimi-k2|llama-4|qwen3/.test(model);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- token buckets (per model)

interface Bucket {
  limit: number; // tokens per minute
  remaining: number;
  at: number; // when remaining was observed
  blockedUntil: number; // from an explicit "try again in" hint
}
const buckets = new Map<string, Bucket>();

function note(model: string, headers: Headers, hintMs = 0, detail = "") {
  const prev = buckets.get(model);
  let limit = Number(headers.get("x-ratelimit-limit-tokens"));
  let remaining = headers.has("x-ratelimit-remaining-tokens") ? Number(headers.get("x-ratelimit-remaining-tokens")) : NaN;
  // 429 bodies say e.g. "Limit 8000, Used 3225, Requested 4907": trust those numbers over stale headers.
  // Only per-minute errors describe the bucket tracked here; daily-limit numbers are handled by the retry hint.
  const m = /per day/i.test(detail) ? null : /Limit (\d+), Used (\d+)/.exec(detail);
  if (m) {
    limit = Number(m[1]);
    remaining = Number(m[1]) - Number(m[2]);
  }
  buckets.set(model, {
    limit: Number.isFinite(limit) && limit > 0 ? limit : (prev?.limit ?? 8000),
    remaining: Number.isFinite(remaining) ? remaining : (prev?.remaining ?? 8000),
    at: Date.now(),
    blockedUntil: hintMs ? Date.now() + hintMs : 0,
  });
}

/** How long until `model` can accept a request of `need` tokens (0 = now). Buckets refill linearly. */
function waitMs(model: string, need: number): number {
  const b = buckets.get(model);
  if (!b) return 0;
  const now = Date.now();
  const perMs = b.limit / 60_000;
  const available = Math.min(b.limit, b.remaining + (now - b.at) * perMs);
  const refill = available >= need ? 0 : (need - available) / perMs;
  return Math.max(refill, b.blockedUntil - now, 0);
}

/**
 * Parses Groq's "Please try again in …" hint into milliseconds. Per-minute limits say "2.5s" or "450ms";
 * daily limits say "7m26.4s" or "1h2m3s", which a seconds-only parser would misread as a short wait.
 */
export function parseRetryHint(detail: string): number | null {
  const m = /try again in ((?:\d+h)?(?:\d+m(?!s))?(?:[\d.]+s)?(?:[\d.]+ms)?)/i.exec(detail);
  if (!m?.[1]) return null;
  const hint = m[1];
  let ms = 0;
  const hours = /(\d+)h/.exec(hint);
  const minutes = /(\d+)m(?!s)/.exec(hint);
  const seconds = /([\d.]+)s/.exec(hint.replace(/[\d.]+ms/, "").replace(/\d+[hm]/g, ""));
  const millis = /([\d.]+)ms/.exec(hint);
  if (hours) ms += Number(hours[1]) * 3_600_000;
  if (minutes) ms += Number(minutes[1]) * 60_000;
  if (seconds) ms += Number(seconds[1]) * 1000;
  if (millis) ms += Number(millis[1]);
  return ms > 0 ? ms : null;
}

function hintFrom(detail: string, headers: Headers): number {
  const parsed = parseRetryHint(detail);
  if (parsed !== null) return parsed + 150;
  const h = Number(headers.get("retry-after"));
  return Number.isFinite(h) && h > 0 ? h * 1000 : 1500;
}

// ---------------------------------------------------------------- request

type Attempt<T> = { ok: true; data: T } | { ok: false; error: LLMError; limited?: boolean; fatal?: boolean };

/** Models that rejected include_reasoning: they get the plain request body from then on. */
const plainBody = new Set<string>();

function buildBody(model: string, opts: GenerateOptions) {
  const { system, prompt, schema, temperature = 0.4, maxTokens = 1500 } = opts;
  const jsonSchema = toJsonSchema(schema);
  const strict = supportsJsonSchema(model);
  const body: Record<string, unknown> = {
    model,
    temperature,
    max_completion_tokens: maxTokens,
    messages: [
      {
        role: "system",
        content: strict
          ? system
          : `${system}\n\nReturn one JSON object that matches this JSON Schema exactly:\n${JSON.stringify(jsonSchema)}`,
      },
      { role: "user", content: prompt },
    ],
    response_format: strict ? { type: "json_schema", json_schema: { name: "agent_output", schema: jsonSchema } } : { type: "json_object" },
  };
  if (/gpt-oss/.test(model)) {
    // Structured JSON with the arithmetic checked in code needs little thinking: low effort means
    // fewer reasoning tokens per call (they count against the per-minute and per-day limits).
    body.reasoning_effort = "low";
    // The app never reads the model's reasoning, so don't send it over the wire.
    if (!plainBody.has(model)) body.include_reasoning = false;
  }
  return body;
}

async function attempt<T>(model: string, key: string, opts: GenerateOptions): Promise<Attempt<T>> {
  try {
    const res = await fetch(URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify(buildBody(model, opts)),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 40_000),
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 400);
      const error = new LLMError(`Groq ${model} ${res.status}: ${detail}`, res.status);
      if (res.status === 429) {
        note(model, res.headers, hintFrom(detail, res.headers), detail);
        return { ok: false, error, limited: true };
      }
      if (res.status === 400 && /include_reasoning/i.test(detail) && !plainBody.has(model)) {
        plainBody.add(model);
        return attempt<T>(model, key, opts);
      }
      note(model, res.headers);
      return { ok: false, error, fatal: res.status === 401 || res.status === 403 }; // a bad key fails on every model
    }
    note(model, res.headers);
    const data = await res.json();
    const choice = data?.choices?.[0];
    const text: string | undefined = choice?.message?.content;
    if (!text) return { ok: false, error: new LLMError(`Groq ${model}: empty response (${choice?.finish_reason ?? "no choice"})`) };
    return { ok: true, data: parseJSON<T>(text) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof LLMError ? err : new LLMError(`Groq ${model}: ${err instanceof Error ? err.message : String(err)}`),
    };
  }
}

export async function groqJSON<T>(opts: GenerateOptions): Promise<T> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new LLMError("GROQ_API_KEY is not set");
  const models = groqModels();
  // Rough token estimate (≈3.5 chars per token) + the output cap Groq reserves up front.
  const need = Math.ceil((opts.system.length + opts.prompt.length) / 3.5) + (opts.maxTokens ?? 1500) + 150;
  const broken = new Set<string>(); // models that failed for a reason other than rate limits

  let lastError: LLMError | undefined;
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    // Fail fast when every model is rate limited for longer than we'd wait (e.g. a daily limit):
    // the caller falls back to the offline agent in seconds instead of retrying for minutes.
    const limitWaits = models.map((m) => waitMs(m, need));
    if (Math.min(...limitWaits) > MAX_WAIT_MS) {
      throw new LLMError(`Groq: every model is rate limited for about ${Math.ceil(Math.min(...limitWaits) / 60_000)} more min`, 429);
    }
    const ranked = models.map((m, j) => ({ m, wait: limitWaits[j] + (broken.has(m) ? 60_000 : 0) })).sort((a, b) => a.wait - b.wait);
    const { m, wait } = ranked[0];
    // Back off a little more on each retry: Groq's window does not refill perfectly linearly.
    const backoff = i === 0 ? 0 : 400 * 2 ** (i - 1);
    if (wait + backoff > 0) await sleep(Math.min(wait + backoff, MAX_WAIT_MS));
    const r = await attempt<T>(m, key, opts);
    if (r.ok) return r.data;
    lastError = r.error;
    console.warn(`[groq] ${r.error.message.slice(0, 220)}`);
    if (r.fatal) throw r.error;
    if (!r.limited) broken.add(m);
  }
  throw lastError ?? new LLMError("Groq request failed");
}
