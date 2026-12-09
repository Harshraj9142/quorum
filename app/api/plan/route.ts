import { connection } from "next/server";
import { createRateLimiter, TtlCache } from "@/lib/cache";
import { activeModel, activeProvider, modelLabel } from "@/lib/llm";
import { runTrio } from "@/lib/orchestrator";
import type { AgentEvent } from "@/lib/types";
import { daysBetween, isValidDate, validateInput } from "@/lib/validators";

// Up to ~13 model calls per plan (Groq is fast, but retries on rate limits add time); give the run room to finish.
export const maxDuration = 300;

// Best-effort, per-instance limits (see lib/cache.ts).
const RATE_LIMIT = 6; // new plans per IP...
const RATE_WINDOW_MS = 10 * 60_000; // ...per 10 minutes
const REPLAY_TTL_MS = 15 * 60_000; // an identical request within 15 minutes is replayed, not re-run
const REPLAY_MAX_ENTRIES = 50;
const REPLAY_GAP_MS = 120; // keeps a replay watchable in the agent room (~2 s for a whole run)
const MAX_BODY_BYTES = 8 * 1024; // a valid request is well under 1 KB (notes are capped at 400 characters)

const isRateLimited = createRateLimiter(RATE_LIMIT, RATE_WINDOW_MS);
const replays = new TtlCache<AgentEvent[]>(REPLAY_MAX_ENTRIES, REPLAY_TTL_MS);
const encoder = new TextEncoder();
const line = (event: AgentEvent) => encoder.encode(JSON.stringify(event) + "\n");
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const tooLarge = () => Response.json({ error: "That request is too large." }, { status: 413 });

/** Use the browser's local date (so "today" matches the user), if it is within a day of the server's. */
function pickToday(clientToday: unknown): string {
  const server = new Date().toISOString().slice(0, 10);
  const c = String(clientToday ?? "");
  return isValidDate(c) && Math.abs(daysBetween(server, c)) <= 1 ? c : server;
}

export async function GET() {
  await connection();
  const provider = activeProvider();
  return Response.json({ mode: provider ? "ai" : "offline", provider, model: activeModel(), models: modelLabel() });
}

export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return Response.json({ error: "Send the event details as JSON." }, { status: 415 });
  }
  // Reject oversized bodies before parsing them (Content-Length can be missing, so check the text too).
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return tooLarge();
  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) return tooLarge();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Send the event details as JSON." }, { status: 400 });
  }

  const today = pickToday(body?.today);
  const checked = validateInput(body, today);
  if (!checked.ok) return Response.json({ error: checked.error }, { status: 400 });

  const forceOffline = body?.offline === true;
  const key = JSON.stringify([checked.input, today, forceOffline]);
  const cached = replays.get(key);

  // Replays cost no model calls, so only new runs count against the rate limit.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!cached && isRateLimited(ip))
    return Response.json({ error: "Too many plans in a short time. Try again in a few minutes." }, { status: 429 });

  // Set when the browser goes away (Stop button, closed tab, lost connection). From then on nothing
  // is sent, and the agent loop stops at its next step instead of spending model calls on a plan nobody sees.
  let gone = false;
  const stopped = () => gone || req.signal.aborted;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: AgentEvent) => {
        if (!stopped()) controller.enqueue(line(event));
      };
      try {
        if (cached) {
          send({
            type: "status",
            agent: "mastermind",
            message: "Same request as a few minutes ago: replaying the checked plan, with no new model calls.",
          });
          for (const event of cached) {
            if (stopped()) return;
            send(event);
            await sleep(REPLAY_GAP_MS);
          }
          return;
        }
        const events: AgentEvent[] = [];
        for await (const event of runTrio(checked.input, today, { forceOffline })) {
          if (stopped()) break; // leaving the loop ends the generator: no further agent calls
          events.push(event);
          send(event);
        }
        // Only complete runs are worth replaying.
        if (!stopped() && events.at(-1)?.type === "final") replays.set(key, events);
      } catch (err) {
        console.error("[quorum] run failed:", err);
        send({ type: "error", message: "Planning failed. Please try again." });
      } finally {
        if (!stopped()) controller.close();
      }
    },
    cancel() {
      gone = true;
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
