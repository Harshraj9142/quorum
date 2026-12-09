// A replay of a real run (recorded while testing), shown on the landing page.

const LINES: { a: "C" | "A" | "E"; kind: string; text: string }[] = [
  { a: "C", kind: "assigned", text: 'Planned "8th Birthday Terrace Bash" and assigned 3 steps to Analyst' },
  { a: "A", kind: "delivered", text: "Budget split into 5 lines + ₹2,500 reserve" },
  { a: "A", kind: "delivered", text: "Checklist of 12 dated tasks" },
  { a: "E", kind: "flagged", text: "Review 1 · volunteer roles miss child supervision" },
  { a: "A", kind: "fixed", text: "Added a volunteer to watch the children during play and food" },
  { a: "E", kind: "flagged", text: "Review 2 · no first-aid kit · no rain plan for the terrace" },
  { a: "A", kind: "fixed", text: "Added a first-aid kit (due 10 Dec) and a rain canopy (due 12 Dec)" },
  { a: "E", kind: "approved", text: "Review 3 · 79 rule checks clean · 3 of 3 issues fixed" },
];

const AVATAR = { C: "bg-mastermind", A: "bg-workhorse", E: "bg-devil" };
const KIND = {
  assigned: "text-mastermind",
  delivered: "text-workhorse",
  fixed: "text-workhorse",
  flagged: "text-fall",
  approved: "text-rise",
} as Record<string, string>;

export default function ExampleRun() {
  return (
    <figure className="card rise-in overflow-hidden shadow-2xl shadow-black/50 [animation-delay:200ms]">
      <div className="flex items-center justify-between border-b hairline px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-medium">
          <span className="h-2 w-2 rounded-full bg-rise pulse" aria-hidden /> Agent room
        </span>
        <span className="kicker text-[0.65rem]!">Example run</span>
      </div>
      <ol className="space-y-1 p-3" aria-label="Example agent log">
        {LINES.map((l, i) => (
          <li key={i} className="rise-in flex gap-3 rounded-lg bg-night/40 px-2 py-2" style={{ animationDelay: `${500 + i * 380}ms` }}>
            <span
              className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[0.7rem] font-medium text-night ${AVATAR[l.a]}`}
              aria-hidden
            >
              {l.a}
            </span>
            <p className="text-sm leading-snug">
              <span className={`mr-2 font-mono text-[0.66rem] uppercase tracking-wider ${KIND[l.kind]}`}>{l.kind}</span>
              {l.text}
            </p>
          </li>
        ))}
      </ol>
      <figcaption className="border-t hairline px-4 py-3 text-xs text-ash">
        From a real run: an 8-year-old&apos;s terrace birthday · 35 guests · ₹25,000
      </figcaption>
    </figure>
  );
}
