"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { cyclerWords, hero, site } from "@/lib/landing";
import ShaderCanvas, { type ShaderHandle } from "./ShaderCanvas";
import { LogoMark } from "./Wordmark";

/** Rotating event type inside the headline. */
function WordCycler() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % cyclerWords.length), 2000);
    return () => clearInterval(id);
  }, []);

  const word = cyclerWords[index];
  return (
    <span className="cycler" aria-hidden="true">
      {/* key change remounts the span, which replays the CSS cycler-in animation */}
      <span key={word} className="coin-word cycler-item">
        {word}
      </span>
    </span>
  );
}

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const shader = useRef<ShaderHandle>(null);

  useEffect(() => {
    if (prefersReducedMotion()) {
      shader.current?.setDots(1);
      return;
    }
    const ctx = gsap.context(() => {
      // 1. halftone dots resolve into the photo
      const reveal = { d: 0 };
      gsap.to(reveal, {
        d: 1,
        duration: 2.2,
        ease: "power2.inOut",
        delay: 0.15,
        onUpdate: () => shader.current?.setDots(reveal.d),
      });
      // 2. text fades in
      gsap.from(".hero-name > *", { opacity: 0, y: 24, filter: "blur(8px)", duration: 1, ease: "power3.out", stagger: 0.08, delay: 1.1 });
      gsap.from(".hero-foot > *", { opacity: 0, y: 16, duration: 0.8, ease: "power3.out", stagger: 0.08, delay: 1.5 });

      // 3. pinned scroll scene: scrolling drives the shader's "walk through the door"
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "+=120%",
          pin: true,
          scrub: 0.7,
          onUpdate: (self) => {
            shader.current?.setProgress(self.progress);
            root.current?.style.setProperty("--p", String(self.progress));
            root.current?.classList.toggle("hero-done", self.progress > 0.995);
          },
        },
      });
      tl.to(".hero-name", { scale: 0.6, y: "18vh", opacity: 0, ease: "power2.in", duration: 0.15 }, 0);
      tl.to(".hero-foot", { y: 60, opacity: 0, ease: "power2.in", duration: 0.1 }, 0);
      tl.to({}, { duration: 1 }, 0);
    }, root);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, []);

  return (
    <section ref={root} className="hero" aria-labelledby="hero-title">
      <ShaderCanvas
        ref={shader}
        src="/brand/hero.jpg"
        mode={0}
        focus={[0.5, 0.62]}
        zoom={1.25}
        initialDots={0}
        className="hero-canvas"
      />

      <div className="hero-name">
        <p className="hero-wordmark hero-wordmark-m" aria-hidden="true">
          <LogoMark />
          <span>{site.name}</span>
        </p>
        <p className="hero-tag">{hero.tag}</p>
      </div>

      <div className="hero-foot">
        <h1 id="hero-title">
          <span className="sr-only">{hero.titleSr}</span>
          <span aria-hidden="true">
            {hero.titleBefore} <WordCycler />
            <br />
            {hero.titleAfter}
          </span>
        </h1>
        <div className="hero-side">
          <p className="hero-sub">{hero.sub}</p>
          <div className="hero-ctas">
            <Link href={site.appHref} className="btn btn-paper">
              {site.appLabel}
            </Link>
            <a href={hero.secondaryCta.href} className="btn btn-ghost">
              {hero.secondaryCta.label}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
