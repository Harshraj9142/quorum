import { describe, expect, it } from "vitest";
import { describeEvent, readPlanStream, summarize } from "@/lib/plan-stream";
import type { AgentEvent, Issue } from "@/lib/types";

/** A response body that delivers the given strings as separate chunks. */
function body(chunks: string[]): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  return new ReadableStream({
    start(c) {
      for (const chunk of chunks) c.enqueue(enc.encode(chunk));
      c.close();
    },
  });
}

async function collect(stream: ReadableStream<Uint8Array>): Promise<AgentEvent[]> {
  const out: AgentEvent[] = [];
  for await (const ev of readPlanStream(stream)) out.push(ev);
  return out;
}

const issue = (severity: Issue["severity"]): Issue => ({
  id: `I-${severity}`,
  deliverable: "budget",
  severity,
  source: severity === "blocker" ? "rule" : "ai",
  check: "x",
  message: `${severity} problem`,
  fix: "fix it",
});

describe("readPlanStream (NDJSON from /api/plan)", () => {
  it("rebuilds events split across chunks, several per chunk, and a last line without a newline", async () => {
    const a = JSON.stringify({ type: "status", agent: "mastermind", message: "Reading the brief" });
    const b = JSON.stringify({ type: "status", agent: "devil", message: "Review 1" });
    const c = JSON.stringify({ type: "error", message: "boom" });
    const events = await collect(body([a.slice(0, 10), a.slice(10) + "\n" + b + "\n\n", c]));
    expect(events.map((e) => e.type)).toEqual(["status", "status", "error"]);
    expect(events[1]).toMatchObject({ agent: "devil", message: "Review 1" });
  });

  it("handles multi-byte characters split between chunks", async () => {
    const line = JSON.stringify({ type: "status", agent: "workhorse", message: "Budget ₹25,000" }) + "\n";
    const bytes = new TextEncoder().encode(line);
    const cut = bytes.indexOf(0xe2) + 1; // split inside the ₹ sign
    const stream = new ReadableStream<Uint8Array>({
      start(ctrl) {
        ctrl.enqueue(bytes.slice(0, cut));
        ctrl.enqueue(bytes.slice(cut));
        ctrl.close();
      },
    });
    expect((await collect(stream))[0]).toMatchObject({ message: "Budget ₹25,000" });
  });
});

describe("describeEvent (agent room lines)", () => {
  it("summarises a failed review with the serious count and lists the issues", () => {
    const line = describeEvent(
      { type: "review", round: 1, issues: [issue("blocker"), issue("minor")], passed: false, ruleChecks: 88 },
      "INR",
    );
    expect(line).toMatchObject({
      agent: "devil",
      kind: "flag",
      title: "Review 1: 2 issues to fix (1 serious) · 88 rule checks + AI review",
    });
    expect(line?.detail).toEqual(["BLOCKER · rule check · blocker problem", "MINOR · AI review · minor problem"]);
  });

  it("marks a passed review, noting minor issues kept as risks", () => {
    expect(describeEvent({ type: "review", round: 2, issues: [issue("minor")], passed: true, ruleChecks: 90 }, "INR")?.title).toBe(
      "Review 2 passed: no blockers or major issues (1 minor note kept as risks)",
    );
    expect(describeEvent({ type: "review", round: 2, issues: [], passed: true, ruleChecks: 90 }, "INR")?.kind).toBe("pass");
  });

  it("describes send-backs, fixes and sign-off, and leaves errors to the caller", () => {
    expect(
      describeEvent({ type: "sendback", round: 1, deliverables: ["budget", "checklist"], issueIds: ["a", "b", "c"] }, "INR")?.title,
    ).toBe("Sent the budget, checklist back to Analyst with 3 fix requests");
    const fixed = describeEvent(
      {
        type: "fixed",
        round: 1,
        deliverable: "budget",
        before: { lines: [{ category: "Food", amount: 9000, notes: "" }], reserve: 1000 },
        after: { lines: [{ category: "Food", amount: 8000, notes: "" }], reserve: 2000 },
      },
      "INR",
    );
    expect(fixed).toMatchObject({ agent: "workhorse", kind: "fixed", title: "Revised the budget" });
    expect(fixed?.detail?.join(" ")).toMatch(/Food.*9,000.*8,000/);
    expect(describeEvent({ type: "error", message: "boom" }, "INR")).toBeNull();
  });

  it("summarises each delivered section in one line", () => {
    expect(
      summarize(
        "schedule",
        [
          { start: "09:00", end: "10:00", title: "a", owner: "", notes: "" },
          { start: "10:00", end: "18:00", title: "b", owner: "", notes: "" },
        ],
        "INR",
      ),
    ).toBe("schedule with 2 slots, 09:00–18:00");
    expect(summarize("budget", { lines: [{ category: "Venue", amount: 5000, notes: "" }], reserve: 1250 }, "INR")).toBe(
      "budget split into 1 lines + ₹1,250 reserve",
    );
    expect(summarize("checklist", [], "INR")).toBe("checklist of 0 dated tasks");
  });
});
