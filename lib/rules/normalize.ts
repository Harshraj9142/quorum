// Normalises model output into well-formed plan sections before any check runs.

import type { Budget, ChecklistItem, ScheduleItem } from "../types";
import { MAX_BUDGET_LINES, MAX_CHECKLIST_TASKS, toMinutes } from "./units";

/** Cleans model output: trims text, rounds money, sorts the schedule. */
export function normalizeSchedule(items: ScheduleItem[]): ScheduleItem[] {
  return (Array.isArray(items) ? items : [])
    .slice(0, 30)
    .map((i) => ({
      start: String(i.start ?? "").trim(),
      end: String(i.end ?? "").trim(),
      title: String(i.title ?? "")
        .trim()
        .slice(0, 120),
      owner: String(i.owner ?? "")
        .trim()
        .slice(0, 60),
      notes: String(i.notes ?? "")
        .trim()
        .slice(0, 240),
    }))
    .sort((a, b) => (toMinutes(a.start) ?? 9999) - (toMinutes(b.start) ?? 9999));
}

export function normalizeBudget(b: Budget): Budget {
  const lines = (Array.isArray(b?.lines) ? b.lines : []).slice(0, MAX_BUDGET_LINES).map((l) => ({
    category: String(l.category ?? "")
      .trim()
      .slice(0, 60),
    amount: Math.round(Number(l.amount) || 0),
    notes: String(l.notes ?? "")
      .trim()
      .slice(0, 240),
  }));
  return { lines, reserve: Math.max(0, Math.round(Number(b?.reserve) || 0)) };
}

export function normalizeChecklist(items: ChecklistItem[]): ChecklistItem[] {
  return (Array.isArray(items) ? items : [])
    .slice(0, MAX_CHECKLIST_TASKS)
    .map((i) => ({
      task: String(i.task ?? "")
        .trim()
        .slice(0, 160),
      due: String(i.due ?? "").trim(),
      category: String(i.category ?? "")
        .trim()
        .slice(0, 60),
      owner: String(i.owner ?? "")
        .trim()
        .slice(0, 60),
    }))
    .sort((a, b) => a.due.localeCompare(b.due));
}
