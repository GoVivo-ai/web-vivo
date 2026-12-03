"use client";

/**
 * "Cookie Settings" and "Your Privacy Choices" both reopen the consent
 * manager's preferences panel: today our own <CookieConsent />, later
 * CookieYes (same window.revisitCkyConsent API). If neither has loaded, the
 * button falls back to the Cookie Policy.
 */
export function PrivacyChoicesButton({ label }: { label: string }) {
  function open() {
    const w = window as unknown as { revisitCkyConsent?: () => void };
    if (typeof w.revisitCkyConsent === "function") w.revisitCkyConsent();
    else window.location.href = "/cookie-policy";
  }
  return (
    <button type="button" onClick={open}>
      {label}
    </button>
  );
}
