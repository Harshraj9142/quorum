import { connection } from "next/server";
import { activeModel, activeProvider, modelLabel } from "@/lib/llm";
import { runTrio } from "@/lib/orchestrator";
import { daysBetween, isValidDate, validateInput } from "@/lib/validators";

// Up to ~13 model calls per plan (Groq is fast, but retries on rate limits add time); give the run room to finish.
export const maxDuration = 300;

// Best-effort per-instance rate limit: 6 plans per IP per 10 minutes.
const WINDOW_MS = 10 * 60_000;
const LIMIT = 6;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > LIMIT;
}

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
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) return Response.json({ error: "Too many plans in a short time. Try again in a few minutes." }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Send the event details as JSON." }, { status: 400 });
  }

  const today = pickToday(body?.today);
  const checked = validateInput(body, today);
  if (!checked.ok) return Response.json({ error: checked.error }, { status: 400 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of runTrio(checked.input, today, { forceOffline: body?.offline === true })) {
          controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        }
      } catch (err) {
        console.error("[quorum] run failed:", err);
        controller.enqueue(encoder.encode(JSON.stringify({ type: "error", message: "Planning failed. Please try again." }) + "\n"));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
