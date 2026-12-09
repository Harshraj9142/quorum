import Link from "next/link";
import { footer, site } from "@/lib/landing";
import { Wordmark } from "./Wordmark";

/** Site footer. `base` is put in front of in-page links ("#how"), e.g. "/" when used on the planner. */
export default function Footer({ base = "" }: { base?: string }) {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div className="footer-brand">
          <Wordmark />
          <p>{footer.tagline}</p>
          <Link href={site.appHref} className="footer-cta">
            {site.appLabel} <span aria-hidden="true">→</span>
          </Link>
        </div>
        {footer.columns.map((col) => (
          <nav key={col.title} aria-label={col.title} className="footer-col">
            <p>{col.title}</p>
            {col.links.map((l) => {
              const external = l.href.startsWith("http");
              return (
                <a
                  key={l.label}
                  href={l.href.startsWith("#") ? `${base}${l.href}` : l.href}
                  {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
                >
                  {l.label}
                  {external && <span aria-hidden="true">&nbsp;↗</span>}
                </a>
              );
            })}
          </nav>
        ))}
      </div>

      {/* giant wordmark, filled with the hero photo via background-clip: text */}
      <p className="footer-giant" aria-hidden="true">
        {site.name}
      </p>

      <div className="footer-bottom">
        <p className="footer-copy">
          © 2026 {site.name}{" "}
          <a href="#top" className="footer-top-link">
            Back to top ↑
          </a>
        </p>
      </div>
    </footer>
  );
}
