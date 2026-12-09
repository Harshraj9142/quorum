import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { groqJSON, groqModels } from "@/lib/groq";
import type { Schema } from "@/lib/schema";

const schema: Schema = { type: "OBJECT", properties: { ok: { type: "BOOLEAN" } } };
const opts = { system: "Reply with JSON.", prompt: "Say ok.", schema, maxTokens: 50 };
const reply = (content: string) => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
const modelOf = (init?: RequestInit) => JSON.parse(String(init?.body)).model as string;

// Each test uses its own model names, because the client keeps per-model rate-limit state.
function useModels(primary: string, fallback: string) {
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.stubEnv("GROQ_MODEL", primary);
  vi.stubEnv("GROQ_FALLBACK_MODEL", fallback);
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
