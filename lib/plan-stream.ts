// The client side of /api/plan: reads the NDJSON event stream, and turns each agent event into a
// line for the agent room. Pure functions with no React, so they are unit-tested on their own.

import { diffDeliverable } from "./export";
import type { AgentEvent, AgentName, Budget, ChecklistItem, Currency, Deliverable, Plan, ScheduleItem } from "./types";
import { money } from "./validators";

/** One line in the agent room's live log. */
export interface LogEntry {
  id: number;
  agent: AgentName;
  kind: "status" | "brief" | "done" | "flag" | "pass" | "sendback" | "fixed";
  title: string;
  detail?: string[];
}

export type LogDraft = Omit<LogEntry, "id">;

const s = (n: number) => (n > 1 ? "s" : "");

/** Reads newline-delimited JSON events from a response body, however the bytes happen to be chunked. */
export async function* readPlanStream(body: ReadableStream<Uint8Array>): AsyncGenerator<AgentEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line) yield JSON.parse(line) as AgentEvent;
    }
  }
  const rest = (buf + decoder.decode()).trim();
  if (rest) yield JSON.parse(rest) as AgentEvent;
}

/** One-line summary of a delivered section, e.g. "schedule with 8 slots, 09:00–18:00". */
export function summarize(d: Deliverable, data: Plan[Deliverable], c: Currency): string {
  if (d === "schedule") {
    const items = data as ScheduleItem[];
    return `schedule with ${items.length} slots${items.length ? `, ${items[0].start}–${items[items.length - 1].end}` : ""}`;
  }
  if (d === "budget") {
    const b = data as Budget;
    return `budget split into ${b.lines.length} lines + ${money(b.reserve, c)} reserve`;
  }
  return `checklist of ${(data as ChecklistItem[]).length} dated tasks`;
}

/** The agent-room line for an event, or null for an error event (the caller surfaces those). */
export function describeEvent(ev: AgentEvent, currency: Currency): LogDraft | null {
  switch (ev.type) {
    case "status":
      return { agent: ev.agent, kind: "status", title: ev.message };
    case "brief":
      return {
        agent: "mastermind",
        kind: "brief",
        title: `Planned "${ev.brief.title}" (${ev.brief.startTime}–${ev.brief.endTime}, ${ev.brief.reservePercent}% reserve) and assigned ${ev.brief.steps.length} steps to Analyst`,
        detail: ev.brief.steps.map((step) => `${step.id} · ${step.title}: ${step.instructions}`),
      };
    case "step":
      return { agent: "workhorse", kind: "done", title: `Finished ${ev.stepId}: ${summarize(ev.deliverable, ev.data, currency)}` };
    case "review": {
      const n = ev.issues.length;
      const serious = ev.issues.filter((i) => i.severity !== "minor").length;
      const title = ev.passed
        ? n
          ? `Review ${ev.round} passed: no blockers or major issues (${n} minor note${s(n)} kept as risks)`
          : `Review ${ev.round} passed: every rule check and the risk review are clean`
        : `Review ${ev.round}: ${n} issue${s(n)} to fix${serious < n ? ` (${serious} serious)` : ""} · ${ev.ruleChecks} rule checks + AI review`;
      return {
        agent: "devil",
        kind: ev.passed ? "pass" : "flag",
        title,
        detail: ev.issues
          .slice(0, 8)
          .map((i) => `${i.severity.toUpperCase()} · ${i.source === "rule" ? "rule check" : "AI review"} · ${i.message}`),
      };
    }
    case "sendback":
      return {
        agent: "devil",
        kind: "sendback",
        title: `Sent the ${ev.deliverables.join(", ")} back to Analyst with ${ev.issueIds.length} fix request${s(ev.issueIds.length)}`,
      };
    case "fixed":
      return {
        agent: "workhorse",
        kind: "fixed",
        title: `Revised the ${ev.deliverable}`,
        detail: diffDeliverable(ev.deliverable, ev.before, ev.after, currency),
      };
    case "final": {
      const { rounds, issuesFixed, issuesRaised } = ev.result.stats;
      return {
        agent: "devil",
        kind: "pass",
        title: `Signed off after ${rounds} review round${s(rounds)}: ${issuesFixed} of ${issuesRaised} issues fixed`,
      };
    }
    case "error":
      return null;
  }
}
