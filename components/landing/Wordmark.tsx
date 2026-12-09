import { site } from "@/lib/landing";

/** Three dots, one per agent: Chair, Analyst, Examiner. Same idea as app/icon.svg. */
export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="6.6" r="5.4" fill="#4f9ca6" />
      <circle cx="6" cy="17" r="5.4" fill="#8fb35a" />
      <circle cx="18" cy="17" r="5.4" fill="#ff5c5c" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark">
      <LogoMark />
      <span>{site.name}</span>
    </span>
  );
}
