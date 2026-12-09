// Validates what the user typed, in the browser and again in the API route.

import type { Currency, EventInput } from "../types";
import { CURRENCIES, daysBetween, isValidDate } from "./units";

export function validateInput(raw: unknown, today: string): { ok: true; input: EventInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Send the event details as JSON." };
  const r = raw as Record<string, unknown>;
  const eventType = String(r.eventType ?? "").trim();
  const date = String(r.date ?? "").trim();
  const budget = Math.round(Number(r.budget));
  const guests = Math.round(Number(r.guests));
  const currency = String(r.currency ?? "INR") as Currency;
  const notes = String(r.notes ?? "").trim();

  if (eventType.length < 2 || eventType.length > 80) return { ok: false, error: "Event type should be 2–80 characters." };
  if (!isValidDate(date)) return { ok: false, error: "Pick a valid event date." };
  if (daysBetween(today, date) < 0) return { ok: false, error: "The event date is in the past. Pick today or a later date." };
  if (daysBetween(today, date) > 730) return { ok: false, error: "Pick a date within the next two years." };
  if (!Number.isFinite(budget) || budget < 1 || budget > 1_000_000_000) return { ok: false, error: "Budget should be a positive number." };
  if (!Number.isFinite(guests) || guests < 1 || guests > 100_000) return { ok: false, error: "Guests should be between 1 and 100,000." };
  if (!CURRENCIES.includes(currency)) return { ok: false, error: "Unsupported currency." };
  if (notes.length > 400) return { ok: false, error: "Keep notes under 400 characters." };

  return { ok: true, input: { eventType, date, budget, guests, currency, notes: notes || undefined } };
}
