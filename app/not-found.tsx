import Link from "next/link";

export default function NotFound() {
  return (
    <main id="content" className="wrap grid min-h-[70vh] place-content-center py-24 text-center">
      <p className="kicker">404</p>
      <h1 className="display mt-4 text-4xl sm:text-5xl">
        No quorum here. <span className="text-ash">This page doesn&apos;t exist.</span>
      </h1>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/app" className="btn btn-primary">
          Plan an event
        </Link>
        <Link href="/" className="btn btn-ghost">
          Home
        </Link>
      </div>
    </main>
  );
}
