/**
 * Vivo's own cookie consent store, used until CookieYes is installed.
 *
 * It mirrors the parts of the CookieYes browser API the site already relies on
 * (window.getCkyConsent, window.revisitCkyConsent and the
 * "cookieyes_consent_update" event), so swapping in CookieYes later means
 * removing <CookieConsent /> and nothing else.
 *
 * The choice lives in one first-party cookie, `vivo_consent`, for 1 year, as
 * the Cookie Policy states. A Global Privacy Control signal always turns
 * marketing ("advertisement") off.
 */

export const CONSENT_COOKIE = "vivo_consent";
/** Bump when categories change, so everyone is asked again (Cookie Policy §6). */
export const CONSENT_VERSION = "cookies-v1.0";
const MAX_AGE = 60 * 60 * 24 * 365;

export type ConsentChoice = { analytics: boolean; advertisement: boolean };
type Stored = ConsentChoice & { v: string; t: string };

export function hasGpc(): boolean {
  return typeof navigator !== "undefined" && (navigator as any).globalPrivacyControl === true;
}

export function readConsent(): ConsentChoice | null {
  if (typeof document === "undefined") return null;
  const raw = document.cookie.split("; ").find((c) => c.startsWith(CONSENT_COOKIE + "="));
  if (!raw) return null;
  try {
    const s = JSON.parse(decodeURIComponent(raw.slice(CONSENT_COOKIE.length + 1))) as Stored;
    if (s.v !== CONSENT_VERSION) return null;
    return { analytics: Boolean(s.analytics), advertisement: Boolean(s.advertisement) && !hasGpc() };
  } catch {
    return null;
  }
}

export function writeConsent(choice: ConsentChoice): ConsentChoice {
  const final = { analytics: choice.analytics, advertisement: choice.advertisement && !hasGpc() };
  const stored: Stored = { ...final, v: CONSENT_VERSION, t: new Date().toISOString() };
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(stored))}; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  const categories = ["analytics", "advertisement"] as const;
  document.dispatchEvent(
    new CustomEvent("cookieyes_consent_update", {
      detail: {
        accepted: ["necessary", ...categories.filter((c) => final[c])],
        rejected: categories.filter((c) => !final[c]),
      },
    }),
  );
  return final;
}

/** Same shape as CookieYes' getCkyConsent(), limited to the fields we use. */
export function ckyShape() {
  const c = readConsent();
  return {
    isUserActionCompleted: c !== null,
    categories: { necessary: true, analytics: c?.analytics ?? false, advertisement: c?.advertisement ?? false },
  };
}
