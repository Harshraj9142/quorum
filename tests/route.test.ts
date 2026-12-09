import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/plan/route";
import type { AgentEvent } from "@/lib/types";

// offline: true forces the rule-based agents, so these tests never call a model.
const valid = (eventType: string) => ({ eventType, date: "2027-03-01", budget: 50000, guests: 60, currency: "INR", offline: true });

function request(body: unknown, { ip = "10.0.0.1", type = "application/json" } = {}) {
  return new Request("http://localhost/api/plan", {
    method: "POST",
    headers: { "content-type": type, "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function events(res: Response): Promise<AgentEvent[]> {
  const text = await res.text();
  return text
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l) as AgentEvent);
}

describe("POST /api/plan", () => {
  it("rejects requests that aren't JSON (415), too large (413) or malformed (400)", async () => {
    expect((await POST(request("eventType=x", { type: "text/plain" }))).status).toBe(415);
    expect((await POST(request({ ...valid("Big"), notes: "x".repeat(9000) }))).status).toBe(413);
    expect((await POST(request("{not json"))).status).toBe(400);
    expect((await POST(request("[1,2,3]"))).status).toBe(400);
  });

  it("validates the event details before starting any agent", async () => {
    const res = await POST(request({ ...valid("Past"), date: "2001-01-01" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/past/i);
  });

  it("streams NDJSON agent events that end with the checked plan", async () => {
    const res = await POST(request(valid("Stream test"), { ip: "10.0.0.2" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/x-ndjson");
    const list = await events(res);
    expect(list[0].type).toBe("status");
    expect(list.at(-1)?.type).toBe("final");
  });

  it("replays an identical request from cache, with no rate-limit cost", async () => {
    const body = valid("Replay test");
    const first = await events(await POST(request(body, { ip: "10.0.0.3" })));
    const again = await events(await POST(request(body, { ip: "10.0.0.3" })));
    expect(again[0]).toMatchObject({ type: "status", message: expect.stringMatching(/replaying/) });
    expect(again.slice(1)).toEqual(first);
  });

  it("limits new plans per IP (6 per 10 minutes)", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) statuses.push((await POST(request(valid(`Limit ${i}`), { ip: "10.0.0.4" }))).status);
    expect(statuses.slice(0, 6).every((s) => s === 200)).toBe(true);
    expect(statuses[6]).toBe(429);
  });

  it("stops quietly when the client disconnects mid-stream (Stop button or closed tab)", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const body = valid("Disconnect test");
    await events(await POST(request(body, { ip: "10.0.0.5" }))); // a full run, now cached
    const res = await POST(request(body, { ip: "10.0.0.5" })); // a replay, which streams with pauses
    const reader = res.body!.getReader();
    await reader.read(); // the first line arrives...
    await reader.cancel(); // ...then the browser goes away
    await new Promise((r) => setTimeout(r, 400));
    expect(errors).not.toHaveBeenCalled(); // before this fix: "run failed: Controller is already closed"
    errors.mockRestore();
  });
});
