import type { FinalResult } from "@/lib/types";
import { toMinutes } from "@/lib/validators";

/** "1h 30m" for a slot, or "" if a time can't be read. */
function duration(start: string, end: string): string {
  const s = toMinutes(start);
  const e = toMinutes(end);
  if (s === null || e === null || e <= s) return "";
  const mins = e - s;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return [h ? `${h}h` : "", m ? `${m}m` : ""].filter(Boolean).join(" ");
}

export default function SchedulePanel({ result }: { result: FinalResult }) {
  const { plan, input } = result;
  const weekday = new Date(`${input.date}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const first = plan.schedule[0];
  const last = plan.schedule[plan.schedule.length - 1];
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-ash">{weekday}</p>
        {first && last && (
          <p className="num text-sm text-ash">
            {plan.schedule.length} slots · {first.start}–{last.end}
          </p>
        )}
      </div>
      <ol className="timeline">
        {plan.schedule.map((s, i) => {
          const length = duration(s.start, s.end);
          return (
            <li key={i} className="timeline-item rise-in" style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
              <span className="timeline-dot" aria-hidden />
              <div className="card timeline-card grid gap-2 p-4 sm:grid-cols-[150px_1fr_auto] sm:items-start sm:gap-6">
                <div>
                  <p className="num text-sm text-sky">
                    {s.start} – {s.end}
                  </p>
                  {length && <p className="num mt-0.5 text-xs text-ash">{length}</p>}
                </div>
                <div>
                  <p className="font-medium">{s.title}</p>
                  {s.notes && <p className="mt-1 text-sm leading-relaxed text-ash">{s.notes}</p>}
                </div>
                {s.owner && <span className="owner-pill justify-self-start sm:justify-self-end">{s.owner}</span>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
