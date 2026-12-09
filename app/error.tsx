"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { useEffect } from "react";

/** Shown if rendering a page throws. The planner's own failures are handled inline; this is the last line of defence. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("[quorum] page error:", error);
  }, [error]);

  return (
    <main id="content" className="wrap grid min-h-[70vh] place-content-center py-24 text-center">
      <p className="kicker">Something went wrong</p>
      <h1 className="display mt-4 text-4xl sm:text-5xl">
        This page didn&apos;t load. <span className="text-ash">Your plan is safe.</span>
      </h1>
      <p className="mx-auto mt-5 max-w-md text-paper/75">Try again, or start a new plan. Nothing you entered is stored on the server.</p>
      <div className="mt-8 flex justify-center gap-3">
        <button type="button" className="btn btn-primary" onClick={() => retry()}>
          Try again
        </button>
        <Link href="/app" className="btn btn-ghost">
          New plan
        </Link>
      </div>
    </main>
  );
}
