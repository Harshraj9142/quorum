// Guards that run after every fix, so a fix can't break what already worked.

import type { Budget, ChecklistItem, Currency, Issue } from "../types";
import { keywords } from "./checks";
import { normalizeChecklist } from "./normalize";
import { MAX_CHECKLIST_TASKS, MIN_RESERVE_PCT, money } from "./units";

/**
 * Runs after every budget fix. A fix may move money between lines, but it may not drop the reserve
 * below MIN_RESERVE_PCT or go over the total. Money is taken back in this order: reserve above the
 * minimum, then lines the fix did not raise (so the fix itself survives), then all lines.
 * Returns the held budget and a note for the log; note is null when the fix was already inside the limits.
 */
export function holdBudget(next: Budget, prev: Budget, total: number, currency: Currency): { budget: Budget; note: string | null } {
  const minReserve = Math.ceil((total * MIN_RESERVE_PCT) / 100);
  const lines = next.lines.filter((l) => l.amount > 0).map((l) => ({ ...l }));
  let reserve = Math.max(next.reserve, minReserve);
  const restored = reserve > next.reserve;
  let excess = lines.reduce((s, l) => s + l.amount, 0) + reserve - total;
  if (excess === 0 && !restored) return { budget: next, note: null };

  const notes: string[] = [];
  if (restored) notes.push(`the fix cut the reserve below ${MIN_RESERVE_PCT}%, so it is back to at least ${money(minReserve, currency)}`);

  if (excess < 0) {
    reserve -= excess; // under budget: the rest goes to the reserve
    notes.push(`the unallocated ${money(-excess, currency)} went into the reserve`);
  } else if (excess > 0) {
    const over = excess;
    const fromReserve = Math.min(excess, reserve - minReserve);
    reserve -= fromReserve;
    excess -= fromReserve;

    // take `amount` proportionally from `pool`, settling the rounding on the largest line
    const trim = (pool: Budget["lines"], amount: number) => {
      const sum = pool.reduce((s, l) => s + l.amount, 0);
      if (sum <= 0 || amount <= 0) return 0;
      const take = Math.min(amount, sum);
      let taken = 0;
      for (const l of pool) {
        const cut = Math.floor((l.amount * take) / sum);
        l.amount -= cut;
        taken += cut;
      }
      const biggest = pool.reduce((a, b) => (b.amount > a.amount ? b : a));
      const rest = Math.min(take - taken, biggest.amount);
      biggest.amount -= rest;
      return taken + rest;
    };
    const before = new Map(prev.lines.map((l) => [l.category.trim().toLowerCase(), l.amount]));
    const notRaised = lines.filter((l) => l.amount <= (before.get(l.category.trim().toLowerCase()) ?? -1));
    const fromUntouched = trim(notRaised, excess);
    const fromAll = trim(lines, excess - fromUntouched);
    const from = [
      fromReserve > 0 && `the reserve above ${MIN_RESERVE_PCT}%`,
      fromUntouched > 0 && "lines the fix didn't raise",
      fromAll > 0 && "every line, proportionally",
    ].filter(Boolean);
    notes.push(`it was ${money(over, currency)} over, taken back from ${from.join(" and ")}`);
  }

  return {
    budget: { lines: lines.filter((l) => l.amount > 0), reserve },
    note: `Budget guard: ${notes.join("; ")}. Lines + reserve = ${money(total, currency)}.`,
  };
}

/**
 * Runs after every checklist fix. A fix may reword, re-date or add tasks, but it may not quietly drop a
 * task nobody flagged (a live run lost its first-aid kit and rain tent this way). A dropped task comes
 * back unless an issue sent back in this round is about it, or its budget line was removed in the same fix.
 */
export function holdChecklist(
  next: ChecklistItem[],
  prev: ChecklistItem[],
  flagged: Pick<Issue, "message" | "fix">[],
  budget: Budget,
  prevBudget: Budget,
): { checklist: ChecklistItem[]; note: string | null } {
  const kw = (s: string) => new Set(keywords(s));
  const overlap = (a: Set<string>, b: Set<string>) => {
    if (!a.size || !b.size) return 0;
    let shared = 0;
    for (const w of a) if (b.has(w)) shared++;
    return shared / Math.min(a.size, b.size);
  };
  const nextTasks = next.map((t) => kw(t.task));
  const asked = flagged.map((i) => kw(`${i.message} ${i.fix}`));
  const lineNow = new Set(budget.lines.map((l) => l.category.trim().toLowerCase()));
  const lineBefore = new Set(prevBudget.lines.map((l) => l.category.trim().toLowerCase()));

  const dropped = prev.filter((t) => {
    const k = kw(t.task);
    if (nextTasks.some((n) => overlap(k, n) >= 0.5)) return false; // still there, maybe reworded
    if (asked.some((a) => overlap(k, a) >= 0.6)) return false; // the reviewer raised this task
    const cat = t.category.trim().toLowerCase();
    if (lineBefore.has(cat) && !lineNow.has(cat)) return false; // its budget line went in the same fix
    return true;
  });
  const back = dropped.slice(0, Math.max(0, MAX_CHECKLIST_TASKS - next.length));
  if (!back.length) return { checklist: next, note: null };

  const names = back.map((t) => `"${t.task}"`).join(", ");
  return {
    checklist: normalizeChecklist([...next, ...back]),
    note: `Checklist guard: the fix dropped ${back.length} task${back.length > 1 ? "s" : ""} nobody flagged (${names}), so ${back.length > 1 ? "they are" : "it is"} back.`,
  };
}
