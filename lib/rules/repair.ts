// Last-resort safety net: hard rule failures never reach the user.

import type { Brief, Budget, EventInput, Plan } from "../types";
import { normalizeChecklist } from "./normalize";
import { MIN_RESERVE_PCT, addDays, daysBetween, fromMinutes, isValidDate, toMinutes } from "./units";

/**
 * Last-resort repair if the agents run out of revision rounds with blockers left.
 * Applied only to hard rule failures, so the plan the user gets is never broken.
 */
export function repairPlan(plan: Plan, input: EventInput, brief: Pick<Brief, "startTime" | "endTime">, today: string): Plan {
  // Budget: keep the reserve at >= MIN_RESERVE_PCT, scale lines to fit exactly.
  const lines = plan.budget.lines.filter((l) => l.amount > 0);
  const reserve = Math.max(plan.budget.reserve, Math.ceil((input.budget * MIN_RESERVE_PCT) / 100));
  const room = Math.max(0, input.budget - reserve);
  const spent = lines.reduce((s, l) => s + l.amount, 0);
  let budget: Budget = { lines, reserve };
  if (spent > room && spent > 0) {
    const scaled = lines.map((l) => ({ ...l, amount: Math.floor((l.amount * room) / spent) }));
    const used = scaled.reduce((s, l) => s + l.amount, 0);
    budget = { lines: scaled, reserve: input.budget - used };
  } else if (spent + reserve !== input.budget) {
    budget = { lines, reserve: input.budget - spent };
  }

  // Schedule: push clashing slots later, keeping each slot's length.
  const winEnd = toMinutes(brief.endTime) ?? 23 * 60 + 59;
  let cursor = -1;
  const schedule = plan.schedule
    .filter((s) => toMinutes(s.start) !== null && toMinutes(s.end) !== null)
    .map((s) => {
      let start = toMinutes(s.start)!;
      let end = toMinutes(s.end)!;
      if (end <= start) end = start + 30;
      const len = end - start;
      if (start < cursor) {
        start = cursor;
        end = start + len;
      }
      end = Math.min(end, Math.max(start + 5, winEnd));
      cursor = end;
      return { ...s, start: fromMinutes(start), end: fromMinutes(end) };
    });

  // Checklist: clamp due dates into [today, event date].
  const checklist = plan.checklist.map((t) => {
    let due = isValidDate(t.due) ? t.due : addDays(input.date, -1);
    if (daysBetween(input.date, due) > 0) due = input.date;
    if (daysBetween(today, due) < 0) due = today;
    return { ...t, due };
  });

  return { schedule, budget, checklist: normalizeChecklist(checklist) };
}
