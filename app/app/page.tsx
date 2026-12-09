import type { Metadata } from "next";
import Link from "next/link";
import HeroField from "@/components/HeroField";
import Footer from "@/components/landing/Footer";
import Nav from "@/components/landing/Nav";
import type { ModeInfo } from "@/components/ModeBadge";
import Planner from "@/components/Planner";
import { activeModel, activeProvider } from "@/lib/llm";
import { AGENTS_COPY } from "@/lib/site";

export const metadata: Metadata = {
  title: "Plan an event · Quorum",
  description: "Enter your event type, date, budget and guest count. Three AI agents plan it, check it and fix it.",
};

export default function AppPage() {
  // Read on the server (the key itself never reaches the browser): which model the agents will use.
  const provider = activeProvider();
  const mode: ModeInfo = { mode: provider ? "ai" : "offline", provider, model: activeModel() };
  return (
    <>
      {/* same header and footer as the landing page; .landing scopes their styles to these two blocks */}
      <div className="landing no-print">
        <Nav page="app" />
      </div>
      <main id="content" className="relative">
        <HeroField />
        <Planner
          mode={mode}
          intro={
            <>
              <p className="kicker rise-in">The planner</p>
              <h1 className="display rise-in mt-5 text-[2.6rem] [animation-delay:80ms] sm:text-6xl">
                Tell Quorum about your event. <span className="text-ash">They take it from there.</span>
              </h1>
              <p className="rise-in mt-6 max-w-xl text-lg leading-relaxed text-paper/75 [animation-delay:160ms]">
                Four details are enough. Add a note for anything special, like the venue, food or a theme. A plan takes about a minute, and
                you can watch every hand-off while it happens.
              </p>
              <ul className="rise-in mt-8 space-y-3 text-sm [animation-delay:240ms]">
                {AGENTS_COPY.map((a) => (
                  <li key={a.name} className="flex items-center gap-3">
                    <span className={`h-2.5 w-2.5 rounded-full ${a.color}`} aria-hidden />
                    <span className="font-medium">
                      {a.name} <span className="font-normal text-ash">({a.alias})</span>
                    </span>
                    <span className="text-ash">{a.short}</span>
                  </li>
                ))}
              </ul>
              <div className="rise-in no-print mt-10 [animation-delay:320ms]">
                <Link
                  href="/"
                  className="btn btn-primary h-16 rounded-xl px-10 text-xl shadow-xl shadow-black/40 transition-transform hover:-translate-y-0.5"
                >
                  See the landing page <span aria-hidden>→</span>
                </Link>
                <p className="mt-3 text-base text-ash">You will be amazed.</p>
              </div>
            </>
          }
        />
      </main>
      {/* own layer, so the HeroField glow from <main> can't paint over it */}
      <div className="landing no-print relative z-[1]">
        <Footer base="/" />
      </div>
    </>
  );
}
