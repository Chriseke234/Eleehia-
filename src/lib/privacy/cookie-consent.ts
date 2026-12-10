/**
 * Eleehia Cookie Consent Persistence (First-Party Browser Cookie + localStorage).
 *
 * Strictly necessary cookies (Supabase Auth session, CSRF/security tokens) are
 * always enabled to keep patient accounts and health records secure.
 * Optional categories require explicit user opt-in (NDPA 2023 & GDPR aligned).
 */

export const COOKIE_CONSENT_STORAGE_KEY = "eleehia_cookie_consent";
export const COOKIE_CONSENT_COOKIE_NAME = "eleehia_cookie_consent";
export const COOKIE_CONSENT_VERSION = "2026-01";
export const COOKIE_CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // 180 days
export const OPEN_COOKIE_PREFERENCES_EVENT = "eleehia:open-cookie-preferences";

export interface CookieConsentPreferences {
  /** Always true — required for authentication, session security, and core navigation. */
  necessary: true;
  /** Optional — remembers UI preferences such as selected workspace mode or display settings. */
  preferences: boolean;
  /** Optional — privacy-preserving, non-PHI product performance and reliability diagnostics. */
  analytics: boolean;
  /** Policy version accepted by the user. */
  version: string;
  /** ISO-8601 timestamp of the user's latest consent choice. */
  updatedAt: string;
}

export function createCookieConsent(input: {
  preferences: boolean;
  analytics: boolean;
}): CookieConsentPreferences {
  return {
    necessary: true,
    preferences: Boolean(input.preferences),
    analytics: Boolean(input.analytics),
    version: COOKIE_CONSENT_VERSION,
    updatedAt: new Date().toISOString(),
  };
}

function parseConsentJson(raw: string | null | undefined): CookieConsentPreferences | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>;
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      parsed.necessary !== true ||
      typeof parsed.preferences !== "boolean" ||
      typeof parsed.analytics !== "boolean" ||
      typeof parsed.version !== "string" ||
      typeof parsed.updatedAt !== "string"
    ) {
      return null;
    }
    return {
      necessary: true,
      preferences: parsed.preferences,
      analytics: parsed.analytics,
      version: parsed.version,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

function readConsentFromDocumentCookie(): CookieConsentPreferences | null {
  if (typeof document === "undefined") return null;
  const parts = document.cookie.split(";").map((c) => c.trim());
  const prefix = `${COOKIE_CONSENT_COOKIE_NAME}=`;
  const match = parts.find((part) => part.startsWith(prefix));
  if (!match) return null;
  const encoded = match.slice(prefix.length);
  try {
    return parseConsentJson(decodeURIComponent(encoded));
  } catch {
    return null;
  }
}

/**
 * Reads saved cookie consent from localStorage first, falling back to the
 * first-party browser cookie if localStorage is unavailable or cleared.
 */
export function readCookieConsent(): CookieConsentPreferences | null {
  if (typeof window === "undefined") return null;

  try {
    const fromStorage = parseConsentJson(
      window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY)
    );
    if (fromStorage && fromStorage.version === COOKIE_CONSENT_VERSION) {
      return fromStorage;
    }
  } catch {
    // Ignore restricted storage environments and fall back to browser cookie.
  }

  const fromCookie = readConsentFromDocumentCookie();
  if (fromCookie && fromCookie.version === COOKIE_CONSENT_VERSION) {
    return fromCookie;
  }

  return null;
}

/**
 * Persists the user's cookie consent in both localStorage and a first-party
 * SameSite=Lax browser cookie (Secure when served over HTTPS).
 */
export function saveCookieConsent(
  prefs: CookieConsentPreferences
): CookieConsentPreferences {
  if (typeof window === "undefined") return prefs;

  const serialized = JSON.stringify(prefs);

  try {
    window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, serialized);
  } catch {
    // Ignore quota or privacy-mode storage errors; browser cookie still persists.
  }

  if (typeof document !== "undefined") {
    const isHttps = window.location.protocol === "https:";
    const cookieParts = [
      `${COOKIE_CONSENT_COOKIE_NAME}=${encodeURIComponent(serialized)}`,
      "Path=/",
      `Max-Age=${COOKIE_CONSENT_MAX_AGE_SECONDS}`,
      "SameSite=Lax",
      ...(isHttps ? ["Secure"] : []),
    ];
    document.cookie = cookieParts.join("; ");
  }

  return prefs;
}

/**
 * Dispatches a browser event to open the Cookie Preferences modal from any link or button.
 */
export function openCookiePreferencesModal(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_PREFERENCES_EVENT));
}
