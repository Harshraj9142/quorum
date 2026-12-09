// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import AgentRoom from "@/components/AgentRoom";
import ModeBadge from "@/components/ModeBadge";
import Results from "@/components/Results";
import { runTrio } from "@/lib/orchestrator";
import type { LogEntry } from "@/lib/plan-stream";
import type { AgentEvent, EventInput, FinalResult } from "@/lib/types";

beforeAll(() => {
  // jsdom has no layout engine: scrolling is a no-op here.
  Element.prototype.scrollTo = function scrollTo() {};
  Element.prototype.scrollIntoView = function scrollIntoView() {};
});
afterEach(cleanup);

/** Fails with the list of axe rule violations, if any. jsdom can't compute colours, so contrast is checked by Lighthouse instead. */
async function expectAccessible(container: HTMLElement) {
  const result = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
  expect(result.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.help}`)).toEqual([]);
}

async function plan(): Promise<FinalResult> {
  const input: EventInput = { eventType: "Birthday party", date: "2026-12-21", budget: 25000, guests: 35, currency: "INR" };
  const events: AgentEvent[] = [];
  for await (const e of runTrio(input, "2026-12-09", { forceOffline: true })) events.push(e);
  return (events.at(-1) as { type: "final"; result: FinalResult }).result;
}

const log: LogEntry[] = [
  { id: 1, agent: "mastermind", kind: "brief", title: "Planned the party and assigned 3 steps to Analyst", detail: ["S1 · Schedule"] },
  { id: 2, agent: "workhorse", kind: "done", title: "Finished S1: schedule with 7 slots" },
  { id: 3, agent: "devil", kind: "sendback", title: "Sent the budget back to Analyst with 1 fix request" },
];

describe("AgentRoom (live log)", () => {
  it("announces every hand-off with the agent's name and official role, in a live region", async () => {
    const { container } = render(<AgentRoom log={log} active="devil" activity={{ devil: "Reviewing" }} phase="running" />);
    const region = screen.getByRole("list", { name: "Agent activity log" });
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(within(region).getByText(/Chair \(Mastermind\):/)).toBeTruthy();
    expect(within(region).getByText(/Examiner \(Devil's Advocate\):/)).toBeTruthy();
    expect(screen.getByText("Reviewing")).toBeTruthy(); // the active agent's current activity
    await expectAccessible(container);
  });
});

describe("Results (checked plan)", () => {
  it("switches tabs with the arrow keys and shows one panel at a time", async () => {
    const { container } = render(<Results result={await plan()} fixes={[]} />);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual(expect.arrayContaining(["Schedule", "Budget", "Checklist"]));
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(tabs[1].getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabs[1]);
    const visible = screen.getAllByRole("tabpanel", { hidden: true }).filter((p) => !p.hidden);
    expect(visible).toHaveLength(1);
    expect(visible[0].textContent).toContain("Lines + reserve = ₹25,000 of ₹25,000");
    await expectAccessible(container);
  });

  it("offers every export", async () => {
    render(<Results result={await plan()} fixes={[]} />);
    for (const name of [/Add to calendar/, /Copy as text/, /Download PDF report/, /Download JSON/])
      expect(screen.getByRole("button", { name })).toBeTruthy();
  });
});

describe("ModeBadge", () => {
  it("says which model runs the agents, or that the offline agents are in use", async () => {
    const { container, rerender } = render(<ModeBadge mode={{ mode: "ai", provider: "groq", model: "openai/gpt-oss-120b" }} />);
    expect(container.textContent).toContain("Groq · openai/gpt-oss-120b");
    await expectAccessible(container);
    rerender(<ModeBadge mode={{ mode: "offline", provider: null, model: null }} />);
    expect(container.textContent).toContain("Offline agents");
  });
});
