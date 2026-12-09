"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { EXAMPLES } from "@/lib/examples";
import { describeEvent, readPlanStream, type LogDraft, type LogEntry } from "@/lib/plan-stream";
import type { AgentEvent, AgentName, Currency, FinalResult } from "@/lib/types";
import { CURRENCIES, addDays, money, validateInput } from "@/lib/validators";
import AgentRoom from "./AgentRoom";
import ModeBadge, { type ModeInfo } from "./ModeBadge";
import type { FixRecord } from "./Results";

// The results view (tabs, exports, calendar) is only needed once a plan finishes, so it is split
// out of the first load. submit() starts fetching it while the agents work.
const loadResults = () => import("./Results");
const Results = dynamic(loadResults);

// "today" comes from the browser clock; the server renders without it.
const noSubscribe = () => () => {};

type Phase = "idle" | "running" | "done" | "error";

interface FormState {
  eventType: string;
  date: string;
  budget: string;
  guests: string;
  currency: Currency;
  notes: string;
}

const EMPTY: FormState = { eventType: "", date: "", budget: "", guests: "", currency: "INR", notes: "" };

function localToday(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

let seq = 0;

/** `mode` is resolved on the server from the environment, so the badge ships in the HTML with no extra request. */
export default function Planner({ intro, mode }: { intro: ReactNode; mode: ModeInfo }) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const today = useSyncExternalStore(noSubscribe, localToday, () => "");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const [log, setLog] = useState<LogEntry[]>([]);
  const [active, setActive] = useState<AgentName | null>(null);
  const [activity, setActivity] = useState<Partial<Record<AgentName, string>>>({});
  const [fixes, setFixes] = useState<FixRecord[]>([]);
  const [result, setResult] = useState<FinalResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const roomRef = useRef<HTMLElement>(null);

  // Cancel an in-flight plan if the user leaves the page.
  useEffect(() => () => abortRef.current?.abort(), []);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm((f) => ({ ...f, [k]: v }));

  function fillExample(i: number) {
    const ex = EXAMPLES[i];
    const base = today || localToday();
    setForm({
      eventType: ex.label,
      date: addDays(base, ex.days),
      budget: String(ex.budget),
      guests: String(ex.guests),
      currency: "INR",
      notes: ex.notes,
    });
    setError("");
  }

  function push(entry: LogDraft) {
    setLog((l) => [...l, { ...entry, id: ++seq }]);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const now = localToday();
    const payload = {
      eventType: form.eventType.trim(),
      date: form.date,
      budget: Number(form.budget),
      guests: Number(form.guests),
      currency: form.currency,
      notes: form.notes.trim(),
      today: now,
    };
    const check = validateInput(payload, now);
    if (!check.ok) {
      setError(check.error);
      return;
    }

    void loadResults(); // warm the results chunk; it is ready long before the plan is
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setError("");
    setLog([]);
    setFixes([]);
    setResult(null);
    setActivity({});
    setActive("mastermind");
    setPhase("running");
    requestAnimationFrame(() => roomRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

    const c = payload.currency;
    const handle = (ev: AgentEvent) => {
      if (ev.type === "error") throw new Error(ev.message);
      const entry = describeEvent(ev, c);
      if (ev.type === "status") {
        setActive(ev.agent);
        setActivity((a) => ({ ...a, [ev.agent]: ev.message }));
      } else if (ev.type === "fixed") {
        setFixes((f) => [...f, { round: ev.round, deliverable: ev.deliverable, changes: entry?.detail ?? [] }]);
      } else if (ev.type === "final") {
        setResult(ev.result);
        setActive(null);
        setPhase("done");
      }
      if (entry) push(entry);
    };

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => null);
        throw new Error(j?.error ?? `The planner returned ${res.status}.`);
      }
      let finished = false;
      for await (const ev of readPlanStream(res.body)) {
        if (ev.type === "final") finished = true;
        handle(ev);
      }
      if (!finished) throw new Error("The connection closed before the plan was finished. Please try again.");
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setActive(null);
      setPhase("error");
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  }

  function stop() {
    abortRef.current?.abort();
    setActive(null);
    setPhase(result ? "done" : "idle");
    push({ agent: "mastermind", kind: "status", title: "Stopped by you." });
  }

  const running = phase === "running";

  return (
    <>
      <section className="wrap grid gap-12 pt-32 pb-16 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pt-40" aria-label="Plan an event">
        <div>{intro}</div>

        <form
          id="planner"
          onSubmit={submit}
          className="card rise-in p-5 shadow-2xl shadow-black/40 [animation-delay:200ms] sm:p-7 no-print"
          noValidate
          aria-describedby={error ? "form-error" : undefined}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-medium">Your event</h2>
            <ModeBadge mode={mode} />
          </div>

          <div className="mt-5">
            <label htmlFor="eventType" className="label">
              Event type
            </label>
            <input
              id="eventType"
              className="field"
              placeholder="e.g. College tech fest"
              value={form.eventType}
              onChange={(e) => set("eventType", e.target.value)}
              maxLength={80}
              required
              autoComplete="off"
            />
            <div className="mt-2.5 flex flex-wrap gap-2" aria-label="Examples">
              {EXAMPLES.map((ex, i) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => fillExample(i)}
                  className="rounded-full border border-line px-3 py-1 text-xs text-ash transition hover:border-ash hover:text-paper"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="date" className="label">
                Date
              </label>
              <input
                id="date"
                type="date"
                className="field"
                min={today || undefined}
                value={form.date}
                onChange={(e) => set("date", e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="guests" className="label">
                Guests
              </label>
              <input
                id="guests"
                type="number"
                inputMode="numeric"
                min={1}
                max={100000}
                className="field num"
                placeholder="120"
                value={form.guests}
                onChange={(e) => set("guests", e.target.value)}
                required
              />
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="budget" className="label">
              Total budget
            </label>
            <div className="flex gap-2">
              <select
                aria-label="Currency"
                className="field w-24! shrink-0 px-3!"
                value={form.currency}
                onChange={(e) => set("currency", e.target.value as Currency)}
              >
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <input
                id="budget"
                type="number"
                inputMode="numeric"
                min={1}
                className="field num"
                placeholder="50000"
                value={form.budget}
                onChange={(e) => set("budget", e.target.value)}
                required
              />
            </div>
            {Number(form.budget) > 0 && Number(form.guests) > 0 && (
              <p className="mt-1.5 text-xs text-ash">{money(Number(form.budget) / Number(form.guests), form.currency)} per guest</p>
            )}
          </div>

          <div className="mt-4">
            <label htmlFor="notes" className="label">
              Anything the agents should know? <span className="text-ash">(optional)</span>
            </label>
            <textarea
              id="notes"
              rows={2}
              maxLength={400}
              className="field h-auto! py-3 leading-snug"
              placeholder="Venue, food preferences, theme, must-haves…"
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
            />
          </div>

          {error && (
            <p id="form-error" role="alert" className="mt-4 rounded-lg border border-fall/40 bg-fall/10 px-3 py-2 text-sm text-fall">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button type="submit" className="btn btn-primary flex-1" disabled={running}>
              {running ? "Agents at work…" : "Plan my event"}
            </button>
            {running && (
              <button type="button" className="btn btn-ghost" onClick={stop}>
                Stop
              </button>
            )}
          </div>
        </form>
      </section>

      {phase !== "idle" && (
        <section ref={roomRef} className="wrap scroll-mt-20 pb-16" aria-label="Agent room and results">
          <AgentRoom log={log} active={active} activity={activity} phase={phase} />
          {result && <Results result={result} fixes={fixes} />}
        </section>
      )}
    </>
  );
}
