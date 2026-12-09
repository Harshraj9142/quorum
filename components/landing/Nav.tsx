"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { appNav, navLinks, site, type NavItem } from "@/lib/landing";
import { Wordmark } from "./Wordmark";

/** Routes go through next/link, in-page anchors and external links are plain <a>. */
function NavLink({ item, className, children, current }: { item: NavItem; className?: string; children: ReactNode; current?: boolean }) {
  if (item.href.startsWith("/")) {
    return (
      <Link href={item.href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a
      href={item.href}
      className={className}
      aria-current={current ? "location" : undefined}
      {...(item.external ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {children}
    </a>
  );
}

/** Site header. `home`: section links + "Open the app". `app` (the planner): Home, GitHub + "New plan". */
export default function Nav({ page = "home" }: { page?: "home" | "app" }) {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  const links: NavItem[] = page === "home" ? navLinks.map((l) => ({ href: `#${l.id}`, label: l.label })) : appNav.links;
  const cta: NavItem = page === "home" ? { href: site.appHref, label: site.appLabel } : appNav.cta;

  useEffect(() => {
    // solid background after 40px; hide when scrolling down past 600px, show again on scroll up
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setSolid(y > 40);
      setHidden(y > 600 && y > last + 4);
      if (y < last - 4) setHidden(false);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // underline the link of the section in the middle of the viewport (landing only)
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    if (page === "home") {
      navLinks.forEach(({ id }) => {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      });
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [page]);

  return (
    <header className={`nav-wrap${solid ? " is-solid" : ""}${hidden && !open ? " is-hidden" : ""}`}>
      <nav className="nav" aria-label="Main">
        <Link href="/" className="nav-home" aria-label={`${site.name} home`}>
          <Wordmark />
        </Link>
        <ul className="nav-links">
          {links.map((l) => (
            <li key={l.href}>
              <NavLink item={l} current={active !== null && l.href === `#${active}`}>
                {l.label}
                {l.external && <span aria-hidden="true">&nbsp;↗</span>}
              </NavLink>
            </li>
          ))}
        </ul>
        <NavLink item={cta} className="nav-cta">
          {cta.label} <span aria-hidden="true">→</span>
        </NavLink>
        <button
          className="nav-burger"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="nav-mobile" onClick={() => setOpen(false)}>
          {links.map((l) => (
            <NavLink key={l.href} item={l}>
              {l.label}
            </NavLink>
          ))}
          <NavLink item={cta} className="btn btn-paper">
            {cta.label}
          </NavLink>
        </div>
      )}
    </header>
  );
}
