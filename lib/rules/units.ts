// Units shared by every rule: currencies, limits, time and date helpers, money formatting.

import type { Budget, Currency } from "../types";

export const CURRENCIES: Currency[] = ["INR", "USD", "EUR", "GBP"];
export const MIN_RESERVE_PCT = 5;
/** Upper bounds on model output, so a runaway reply can't bloat the plan or the UI. */
export const MAX_BUDGET_LINES = 25;
export const MAX_CHECKLIST_TASKS = 40;

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function toMinutes(t: string): number | null {
  const m = TIME_RE.exec(t?.trim() ?? "");
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function fromMinutes(min: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(min)));
  return `${String(Math.floor(clamped / 60)).padStart(2, "0")}:${String(clamped % 60).padStart(2, "0")}`;
}

export function isValidDate(d: string): boolean {
  if (!DATE_RE.test(d)) return false;
  const dt = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === d;
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function addDays(d: string, n: number): string {
  return new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

export function money(n: number, c: Currency): string {
  return new Intl.NumberFormat(c === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency: c,
    maximumFractionDigits: 0,
  }).format(n);
}

export function budgetTotal(b: Budget): number {
  return b.lines.reduce((s, l) => s + (Number(l.amount) || 0), 0) + (Number(b.reserve) || 0);
}
