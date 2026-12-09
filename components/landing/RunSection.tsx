"use client";

import { useEffect, useRef, useState } from "react";
import ExampleRun from "@/components/ExampleRun";
import { run } from "@/lib/landing";
import { RULE_CHECKS } from "@/lib/site";

/** "A real run": the recorded agent log (animates when it scrolls into view) next to the hard checks. */
export default function RunSection() {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: "0px 0px -20% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="run" className="section" aria-labelledby="run-title">
      <p className="kicker">{run.kicker}</p>
      <h2 id="run-title" className="two-tone">
        {run.title} <span>{run.titleMuted}</span>
      </h2>
      <div ref={ref} className={`grid items-start gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16 ${seen ? "" : "run-paused"}`}>
        <ExampleRun />
        <div>
          <p className="font-mono text-[0.78rem] tracking-[0.14em] text-ash uppercase">{run.checksTitle}</p>
          <ul className="mt-5 border-t border-paper/10">
            {RULE_CHECKS.map((c) => (
              <li key={c} className="flex gap-3 border-b border-paper/10 py-3.5 text-[1.02rem]">
                <span className="text-rise" aria-hidden>
                  ✓
                </span>
                {c}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-ash">Then an AI review looks for real-world risks: weather, crowd safety and food per guest.</p>
        </div>
      </div>
    </section>
  );
}
