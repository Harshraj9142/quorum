"use client";

import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { how } from "@/lib/landing";

/** "How it works": big claim + one card per agent. Slides up under the pinned hero. */
export default function World() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(".world-claim > *", {
        opacity: 0,
        y: 40,
        duration: 1,
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: { trigger: ".world-claim", start: "top 85%" },
      });
      gsap.from(".pcard", {
        y: 80,
        opacity: 0,
        duration: 1,
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: { trigger: ".pcards", start: "top 85%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="how" className="world" aria-labelledby="world-title">
      <div className="world-claim">
        <h2 id="world-title">{how.title}</h2>
        <p>{how.lede}</p>
      </div>
      <ol className="pcards">
        {how.cards.map((card) => (
          <li key={card.title} className={`pcard ${card.variant}`}>
            <p className="pc-kicker">{card.kicker}</p>
            <h3>{card.title}</h3>
            <p className="pc-sub">{card.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
