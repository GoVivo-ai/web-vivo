import Link from "next/link";
import type { CSSProperties } from "react";
import type { SiteSettings } from "@/lib/blocks/types";
import { PrivacyChoicesButton } from "./PrivacyChoicesButton";

/**
 * Fixed on every page, outside the CMS, so no one can remove them from /admin.
 * They open in a new tab so visitors keep the page they were reading.
 */
const LEGAL_LINKS = [
  { label: "Legal Center", href: "/legal" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Cookie Policy", href: "/cookie-policy" },
  { label: "Terms of Use", href: "/terms" },
  { label: "SMS Terms", href: "/sms-terms" },
  { label: "Subprocessors", href: "/subprocessors" },
];

const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" } as const;

export function Footer({ settings }: { settings: SiteSettings }) {
  const f = settings.footer;
  // Blurb column + one per CMS column + the fixed Legal column.
  const gridStyle = { "--footer-cols": f.columns.length + 1 } as CSSProperties;
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top" style={gridStyle}>
          <div>
            <Link className="logo" href="/">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo-white.svg" alt="Vivo" />
            </Link>
            <p className="blurb">{f.blurb}</p>
          </div>
          {f.columns.map((col) => (
            <div className="col" key={col.heading}>
              <h5>{col.heading}</h5>
              {col.links.map((l) => (
                <Link key={l.label + l.href} href={l.href}>{l.label}</Link>
              ))}
            </div>
          ))}
          <nav className="col" aria-label="Legal">
            <h5>Legal</h5>
            {LEGAL_LINKS.map((l) => (
              <Link key={l.href} href={l.href} {...NEW_TAB}>{l.label}</Link>
            ))}
          </nav>
        </div>
        <div className="footer-bottom">
          <span className="footer-bottom-left">
            <span>{f.copyright}</span>
            <Link href="/legal" {...NEW_TAB}>Legal Center</Link>
            <PrivacyChoicesButton label="Cookie Settings" />
            <PrivacyChoicesButton label="Your Privacy Choices" />
          </span>
          <span className="footer-contact">
            {f.phone && <a href={`tel:${f.phone.replace(/[^+\d]/g, "")}`}>{f.phone}</a>}
            {f.email && <a href={`mailto:${f.email}`}>{f.email}</a>}
            {f.contactLine && <span>{f.contactLine}</span>}
          </span>
        </div>
      </div>
    </footer>
  );
}
