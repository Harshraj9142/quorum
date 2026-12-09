// Copy for the landing page. The components in components/landing only render these values.

import { REPO_URL } from "./site";

export const site = {
  name: "Quorum",
  appHref: "/app",
  appLabel: "Open the app",
};

// Landing nav: in-page sections, underlined while the section is on screen.
export const navLinks = [
  { id: "how", label: "How it works" },
  { id: "run", label: "A real run" },
  { id: "product", label: "What you get" },
];

// Nav on the planner (/app): same header, different links.
export type NavItem = { href: string; label: string; external?: boolean };
export const appNav: { links: NavItem[]; cta: NavItem } = {
  links: [
    { href: "/", label: "Home" },
    { href: REPO_URL, label: "GitHub", external: true },
  ],
  cta: { href: "#planner", label: "New plan" },
};

export const hero = {
  tag: "Three AI agents plan your event. One of them tries to break the plan.",
  // Screen-reader version of the headline (the visible one has the rotating word in it)
  titleSr: "Plan your college fest, birthday, workshop or wedding with a built-in skeptic.",
  titleBefore: "Plan your",
  titleAfter: "with a built-in skeptic.",
  sub: "Type the event, date, budget and guest count. Get a schedule, a budget split and a checklist that have already been through review.",
  secondaryCta: { label: "How it works", href: "#how" },
};

// Rotating word in the hero headline.
export const cyclerWords = ["college fest", "birthday", "workshop", "wedding", "meetup", "farewell"];

// "How it works" (id="how"). `variant` picks the photo behind the card, set in app/landing.css (.pc-a meadow, .pc-b hero, .pc-c reader).
export const how = {
  title: "Three agents. One plan that holds.",
  lede: "A single AI grades its own homework. Quorum splits the job, so one agent's only work is finding what's wrong.",
  cards: [
    {
      variant: "pc-c",
      kicker: "01 · Chair (Mastermind)",
      title: "Breaks it down.",
      body: "Reads your brief, sets realistic hours and a reserve, and hands Analyst three clear steps.",
    },
    {
      variant: "pc-a",
      kicker: "02 · Analyst (Workhorse)",
      title: "Does the work.",
      body: "Builds the run of show, splits the budget to the last rupee and writes a dated checklist.",
    },
    {
      variant: "pc-b",
      kicker: "03 · Examiner (Devil's Advocate)",
      title: "Tries to break it.",
      body: "Runs hard checks in code and an AI risk review, then sends anything wrong back to be fixed.",
    },
  ],
};

export const builtOn = ["Next.js", "Groq", "GSAP"];

// "A real run" (id="run")
export const run = {
  kicker: "A real run",
  title: "Nothing ships until the skeptic signs off.",
  titleMuted: "Here's one plan going through review.",
  checksTitle: "Checked in code, every round",
};

// "Why" stats (id="why")
export type Stat = { value: string; body: string };
export const problem: { kicker: string; title: string; titleMuted: string; stats: Stat[] } = {
  kicker: "Why it works",
  title: "Event plans fail in the details.",
  titleMuted: "Usually on the day itself.",
  stats: [
    {
      value: "60–120",
      body: "rule checks on every review: money that doesn't add up, clashing slots, tasks due after the event.",
    },
    {
      value: "≤3",
      body: "review rounds. Examiner sends problems back and checks each fix before it signs off.",
    },
    {
      value: "~1 min",
      body: "from four details to a schedule, a budget split and a checklist you can put in your calendar.",
    },
  ],
};

// "What you get" (id="product"). Cards lay out 7/5 then 5/7 columns on desktop.
export type Receipt = { label: string; status: string; amount: string; unit: string; rows: [string, string][] };
export type FeatureCard = { title: string; body: string; image?: string; position?: string; receipt?: Receipt };
export const product: { kicker: string; title: string; titleMuted: string; cards: FeatureCard[] } = {
  kicker: "What you get",
  title: "A plan you can use today.",
  titleMuted: "Not a wall of text.",
  cards: [
    {
      title: "A run of show you can follow.",
      body: "Times that fit your venue hours, no clashing slots, and setup and cleanup counted in.",
      image: "/brand/hero.jpg",
      position: "50% 100%",
    },
    {
      title: "Every rupee has a job.",
      body: "Budget lines that add up exactly, with a contingency reserve held back for surprises.",
      image: "/brand/reader-wave.jpg",
      position: "60% 40%",
    },
    {
      title: "A checklist with dates.",
      body: "Grouped by due date, ticks saved in your browser, and every paid line has a task that books it.",
      image: "/brand/monitor-meadow.jpg",
      position: "50% 72%",
    },
    {
      title: "Take it with you.",
      body: "Add every slot and task to your calendar, print a clean copy, or copy it as text.",
      // numbers from the real run shown in "A real run"
      receipt: {
        label: "BIRTHDAY · v3",
        status: "Signed off",
        amount: "₹25,000",
        unit: "budget",
        rows: [
          ["Reserve held back", "₹2,500"],
          ["Rule checks", "79 clean"],
          ["Issues fixed", "3 of 3"],
        ],
      },
    },
  ],
};

export const extras = {
  kicker: "Built to be trusted",
  title: "Ready to use,",
  titleMuted: "and honest about how it got there.",
  items: [
    { title: "See every decision", body: "A live agent log, each issue's severity and source, and before → after diffs of every fix." },
    { title: "Never stuck", body: "Two Groq models with automatic fallback, and offline agents if the model is unavailable." },
    { title: "Print or save as PDF", body: "A clean, ink-friendly copy of the whole plan for the venue, the caterer or your team." },
    {
      title: "Private by design",
      body: "No sign-up, and Quorum stores nothing on its server. Your details go to the model only to make the plan.",
    },
  ],
};

export const footer = {
  tagline: "No plan ships without a quorum. An AI event planner with a built-in skeptic, built at PromptWars 2026.",
  columns: [
    {
      title: "Product",
      links: [
        { label: "How it works", href: "#how" },
        { label: "A real run", href: "#run" },
        { label: "What you get", href: "#product" },
      ],
    },
    {
      title: "Project",
      links: [
        { label: "Open the app", href: "/app" },
        { label: "Source code", href: REPO_URL },
        { label: "Prompts used", href: `${REPO_URL}/blob/main/PROMPTS.md` },
      ],
    },
  ],
};
