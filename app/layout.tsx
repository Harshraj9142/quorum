import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { JetBrains_Mono } from "next/font/google";
import { SITE_URL } from "@/lib/site-url";
import "./globals.css";

const satoshi = localFont({
  src: [
    { path: "./fonts/Satoshi-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Satoshi-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/Satoshi-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-satoshi",
  display: "swap",
});

const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Quorum · AI event planner with a built-in skeptic",
  description:
    "Three AI agents plan your event: Chair (Mastermind) breaks it down, Analyst (Workhorse) builds the schedule, budget and checklist, and Examiner (Devil's Advocate) checks every number and sends mistakes back to be fixed. No plan ships without a quorum.",
  openGraph: {
    type: "website",
    siteName: "Quorum",
    url: "/",
    title: "Quorum · AI event planner with a built-in skeptic",
    description:
      "Three AI agents plan your event. One of them tries to break the plan. Schedule, budget split and checklist, checked before you see them.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0b0b0b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${satoshi.variable} ${mono.variable}`}>
      <body id="top">
        <a href="#content" className="skip-link">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
