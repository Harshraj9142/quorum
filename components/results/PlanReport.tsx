"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { FinalResult } from "@/lib/types";
import { budgetTotal, money } from "@/lib/validators";

const noSubscribe = () => () => {};

const weekday = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/**
 * A print-ready report of the checked plan. It is rendered straight into <body> (outside the app),
 * stays hidden on screen, and is the only thing printed while body has the `printing-report` class,
 * so "Download PDF" produces a clean document instead of a screenshot of the page.
 */
export default function PlanReport({ result }: { result: FinalResult }) {
  // true in the browser, false while server rendering (document.body only exists in the browser)
  const mounted = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  if (!mounted) return null;

  const { input, brief, plan, issues, risks, stats } = result;
  const c = input.currency;
  const total = budgetTotal(plan.budget);
  const fixed = issues.filter((i) => i.status === "fixed");

  return createPortal(
    <article className="plan-report" aria-hidden="true">
      <header className="report-head">
        <p className="report-kicker">Quorum · checked event plan</p>
        <h1>{brief.title}</h1>
        <p className="report-meta">
          {input.eventType} · {weekday(input.date)} · {brief.startTime}–{brief.endTime} · {input.guests} guests · {money(input.budget, c)} (
          {money(input.budget / input.guests, c)} per guest)
        </p>
      </header>

      <section>
        <h2>Summary</h2>
        <p>{brief.understanding}</p>
        <div className="report-stats">
          <div>
            <b>{stats.issuesRaised}</b>issues caught
          </div>
          <div>
            <b>{stats.issuesFixed}</b>fixed before delivery
          </div>
          <div>
            <b>{stats.ruleChecks}</b>rule checks in code
          </div>
          <div>
            <b>{stats.rounds}</b>review rounds
          </div>
          <div>
            <b>{money(total, c)}</b>budget, exact to the rupee
          </div>
        </div>
        {brief.assumptions.length > 0 && (
          <>
            <h3>Assumptions</h3>
            <ul>
              {brief.assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section>
        <h2>Schedule</h2>
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Activity</th>
              <th>Owner</th>
            </tr>
          </thead>
          <tbody>
            {plan.schedule.map((s) => (
              <tr key={`${s.start}-${s.title}`}>
                <td className="nowrap">
                  {s.start}–{s.end}
                </td>
                <td>
                  <b>{s.title}</b>
                  {s.notes && <span className="report-note">{s.notes}</span>}
                </td>
                <td>{s.owner}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section>
        <h2>Budget split</h2>
        <table>
          <thead>
            <tr>
              <th>Category</th>
              <th className="num">Amount</th>
              <th className="num">Share</th>
            </tr>
          </thead>
          <tbody>
            {plan.budget.lines.map((l) => (
              <tr key={l.category}>
                <td>
                  <b>{l.category}</b>
                  {l.notes && <span className="report-note">{l.notes}</span>}
                </td>
                <td className="num">{money(l.amount, c)}</td>
                <td className="num">{((l.amount / input.budget) * 100).toFixed(1)}%</td>
              </tr>
            ))}
            <tr>
              <td>
                <b>Contingency reserve</b>
                <span className="report-note">Held back for surprises</span>
              </td>
              <td className="num">{money(plan.budget.reserve, c)}</td>
              <td className="num">{((plan.budget.reserve / input.budget) * 100).toFixed(1)}%</td>
            </tr>
            <tr className="report-total">
              <td>Total (lines + reserve)</td>
              <td className="num">{money(total, c)}</td>
              <td className="num">100%</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section>
        <h2>Checklist</h2>
        <table>
          <thead>
            <tr>
              <th className="check">✓</th>
              <th>Due</th>
              <th>Task</th>
              <th>Owner</th>
            </tr>
          </thead>
          <tbody>
            {plan.checklist.map((t) => (
              <tr key={`${t.due}-${t.task}`}>
                <td className="check">☐</td>
                <td className="nowrap">{t.due}</td>
                <td>{t.task}</td>
                <td>{t.owner}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {risks.length > 0 && (
        <section>
          <h2>Risks to watch</h2>
          <ul>
            {risks.map((r) => (
              <li key={r.risk}>
                <b>{r.likelihood} likelihood:</b> {r.risk} → {r.mitigation}
              </li>
            ))}
          </ul>
        </section>
      )}

      {fixed.length > 0 && (
        <section>
          <h2>What the review fixed</h2>
          <ul>
            {fixed.map((i) => (
              <li key={i.id}>
                <b>{i.severity}</b> ({i.source === "rule" ? "rule check" : "AI review"}, round {i.resolvedInRound ?? i.round}): {i.message}
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="report-foot">
        Planned by Chair (Mastermind), built by Analyst (Workhorse), checked by Examiner (Devil&apos;s Advocate) · quorum-trio.vercel.app
      </footer>
    </article>,
    document.body,
  );
}
