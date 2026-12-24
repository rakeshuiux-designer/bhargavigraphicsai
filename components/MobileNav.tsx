"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { waLink } from "@/lib/config";

const navLinks = [
  { href: "/services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/contact", label: "Contact" },
];

export default function MobileNav() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [open]);

  return (
    <div className="mobile-nav" ref={ref}>
      <button
        type="button"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={`nav-toggle-icon${open ? " open" : ""}`} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="nav-toggle-text">{open ? "Close" : "Menu"}</span>
      </button>
      {open && (
        <nav id="mobile-menu" className="mobile-menu" aria-label="Mobile">
          {navLinks.map((l) =>
            l.href.includes("#") ? (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </a>
            ) : (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ),
          )}
          <Link href="/request-a-quote" className="btn btn-small" onClick={() => setOpen(false)}>
            Request a Quote
          </Link>
          <a
            href={waLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-small g"
            onClick={() => setOpen(false)}
          >
            WhatsApp Us
          </a>
        </nav>
      )}
    </div>
  );
}
