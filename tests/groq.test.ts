import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { groqJSON, groqModels, parseRetryHint } from "@/lib/groq";
import type { Schema } from "@/lib/schema";

const schema: Schema = { type: "OBJECT", properties: { ok: { type: "BOOLEAN" } } };
const opts = { system: "Reply with JSON.", prompt: "Say ok.", schema, maxTokens: 50 };
const reply = (content: string) => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
const modelOf = (init?: RequestInit) => JSON.parse(String(init?.body)).model as string;

// Each test uses its own model names, because the client keeps per-model rate-limit state.
function useModels(primary: string, fallback: string, extras = "") {
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.stubEnv("GROQ_MODEL", primary);
  vi.stubEnv("GROQ_FALLBACK_MODEL", fallback);
  vi.stubEnv("GROQ_EXTRA_MODELS", extras);
}

describe("Groq client", () => {
  beforeEach(() => vi.spyOn(console, "warn").mockImplementation(() => {}));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("reads the primary and fallback model from the environment", () => {
    useModels("model-a", "model-b");
    expect(groqModels()).toEqual(["model-a", "model-b"]);
    useModels("same", "same");
    expect(groqModels()).toEqual(["same"]);
  });

  it("builds the model chain: primary, comma-separated fallbacks, then extras, without repeats", () => {
    useModels("a", "b, c", "c,d");
    expect(groqModels()).toEqual(["a", "b", "c", "d"]);
    vi.stubEnv("GROQ_EXTRA_MODELS", undefined as unknown as string);
    delete process.env.GROQ_EXTRA_MODELS;
    expect(groqModels()).toEqual(["a", "b", "c", "qwen/qwen3.8-27b"]); // the default extra model
  });

  it("moves on to the extra model when both gpt-oss models hit their daily limit", async () => {
    useModels("p7", "f7", "x7");
    const daily = "Rate limit reached on tokens per day (TPD): Limit 200000, Used 199999, Requested 3000. Please try again in 9m1s.";
    const fetchMock = vi.fn(async (_url: string | URL | Request, init?: RequestInit) =>
      modelOf(init) === "x7" ? reply('{"ok":true}') : new Response(daily, { status: 429 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(groqJSON(opts)).resolves.toEqual({ ok: true });
    expect(fetchMock.mock.calls.map(([, init]) => modelOf(init))).toEqual(["p7", "f7", "x7"]);
  });

  it("returns parsed JSON from the primary model", async () => {
    useModels("p1", "f1");
    const fetchMock = vi.fn(async () => reply('{"ok":true}'));
    vi.stubGlobal("fetch", fetchMock);
    await expect(groqJSON(opts)).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to the second model when the first one is rate limited", async () => {
    useModels("p2", "f2");
    const fetchMock = vi.fn(async (_url: string | URL | Request, init?: RequestInit) =>
      modelOf(init) === "p2" ? new Response("Rate limit reached. Please try again in 30s.", { status: 429 }) : reply('{"ok":true}'),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(groqJSON(opts)).resolves.toEqual({ ok: true });
    expect(fetchMock.mock.calls.map(([, init]) => modelOf(init))).toEqual(["p2", "f2"]);
  });

  it("fails fast on a bad API key instead of retrying every model", async () => {
    useModels("p3", "f3");
    const fetchMock = vi.fn(async () => new Response("invalid api key", { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(groqJSON(opts)).rejects.toThrow(/401/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refuses to run without an API key", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    await expect(groqJSON(opts)).rejects.toThrow(/GROQ_API_KEY/);
  });
});

describe("Groq client: rate limits and request shape", () => {
  beforeEach(() => vi.spyOn(console, "warn").mockImplementation(() => {}));
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("parses per-minute and daily retry hints", () => {
    expect(parseRetryHint("Please try again in 2.5s.")).toBe(2500);
    expect(parseRetryHint("Please try again in 450ms.")).toBe(450);
    expect(parseRetryHint("Please try again in 7m26.4s.")).toBeCloseTo(446_400);
    expect(parseRetryHint("Please try again in 1h2m3s.")).toBe(3_723_000);
    expect(parseRetryHint("no hint here")).toBeNull();
  });

  it("fails fast when every model hits a daily limit, instead of retrying for minutes", async () => {
    useModels("p4", "f4");
    const daily =
      "Rate limit reached for model on tokens per day (TPD): Limit 200000, Used 199000, Requested 3000. Please try again in 7m26.4s.";
    const fetchMock = vi.fn(async () => new Response(daily, { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);
    const t0 = Date.now();
    await expect(groqJSON(opts)).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(2); // one try per model, then stop
    expect(Date.now() - t0).toBeLessThan(5000);
    await expect(groqJSON(opts)).rejects.toThrow(/rate limited/); // later calls don't even hit the network
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("asks gpt-oss models for low reasoning effort without the reasoning text", async () => {
    useModels("openai/gpt-oss-120b-test", "f5");
    let body: Record<string, unknown> = {};
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
        body = JSON.parse(String(init?.body));
        return reply('{"ok":true}');
      }),
    );
    await groqJSON(opts);
    expect(body).toMatchObject({ reasoning_effort: "low", include_reasoning: false, max_completion_tokens: 50 });
  });

  it("retries without include_reasoning if a model rejects it", async () => {
    useModels("openai/gpt-oss-20b-test", "f6");
    const bodies: Record<string, unknown>[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
        const b = JSON.parse(String(init?.body));
        bodies.push(b);
        return "include_reasoning" in b
          ? new Response("`include_reasoning` is not supported with this model", { status: 400 })
          : reply('{"ok":true}');
      }),
    );
    await expect(groqJSON(opts)).resolves.toEqual({ ok: true });
    expect(bodies.map((b) => "include_reasoning" in b)).toEqual([true, false]);
  });
});
