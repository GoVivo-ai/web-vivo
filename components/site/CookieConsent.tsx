"use client";
import { useEffect, useRef, useState } from "react";
import { ckyShape, hasGpc, readConsent, writeConsent, type ConsentChoice } from "@/lib/cookie-consent";

/**
 * First-visit cookie banner (Cookie Policy §2): Accept all, Reject all or
 * Customize by category, with Accept and Reject given the same weight. Nothing
 * beyond strictly necessary cookies loads before a choice; today the site loads
 * no tags at all. "Cookie Settings" in the footer reopens it via
 * window.revisitCkyConsent().
 */
export function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const [gpc, setGpc] = useState(false);
  const [choice, setChoice] = useState<ConsentChoice>({ analytics: false, advertisement: false });
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = window as any;
    setGpc(hasGpc());
    w.getCkyConsent = ckyShape;
    w.revisitCkyConsent = () => {
      setChoice(readConsent() ?? { analytics: false, advertisement: false });
      setCustom(true);
      setOpen(true);
      requestAnimationFrame(() => panelRef.current?.focus());
    };
    if (!readConsent()) setOpen(true);
    return () => {
      delete w.getCkyConsent;
      delete w.revisitCkyConsent;
    };
  }, []);

  function save(c: ConsentChoice) {
    writeConsent(c);
    setOpen(false);
    setCustom(false);
  }

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      className="cookie-card"
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-card-title"
      tabIndex={-1}
    >
      <h2 id="cookie-card-title" className="cookie-title">Your cookie choices</h2>
      <p className="cookie-text">
        We use strictly necessary cookies to run this site. With your permission, we would also use analytics and
        marketing cookies. You can change your mind anytime under Cookie Settings. See our{" "}
        <a href="/cookie-policy" target="_blank" rel="noopener noreferrer">Cookie Policy</a>.
      </p>

      {custom && (
        <ul className="cookie-cats">
          <li>
            <div>
              <strong>Strictly necessary</strong>
              <span>Runs the site and remembers this choice (cookie <code>vivo_consent</code>, 1 year).</span>
            </div>
            <span className="cookie-always">Always on</span>
          </li>
          <li>
            <label htmlFor="ck-analytics">
              <strong>Analytics</strong>
              <span>Google Analytics 4: counts visits, pages viewed and traffic sources.</span>
            </label>
            <input
              id="ck-analytics"
              type="checkbox"
              role="switch"
              className="cookie-switch"
              checked={choice.analytics}
              onChange={(e) => setChoice({ ...choice, analytics: e.target.checked })}
            />
          </li>
          <li>
            <label htmlFor="ck-ads">
              <strong>Marketing</strong>
              <span>
                {gpc
                  ? "Off because your browser sends a Global Privacy Control signal."
                  : "Meta Pixel and Conversions API: measures whether visits came from our ads."}
              </span>
            </label>
            <input
              id="ck-ads"
              type="checkbox"
              role="switch"
              className="cookie-switch"
              checked={choice.advertisement && !gpc}
              disabled={gpc}
              onChange={(e) => setChoice({ ...choice, advertisement: e.target.checked })}
            />
          </li>
        </ul>
      )}

      <div className="cookie-actions">
        <button type="button" className="cookie-btn" onClick={() => save({ analytics: false, advertisement: false })}>
          Reject all
        </button>
        <button type="button" className="cookie-btn" onClick={() => save({ analytics: true, advertisement: true })}>
          Accept all
        </button>
        {custom ? (
          <button type="button" className="cookie-link" onClick={() => save(choice)}>Save my choices</button>
        ) : (
          <button type="button" className="cookie-link" onClick={() => setCustom(true)}>Customize</button>
        )}
      </div>
    </div>
  );
}
