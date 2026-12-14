"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  Cookie,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  createCookieConsent,
  OPEN_COOKIE_PREFERENCES_EVENT,
  readCookieConsent,
  saveCookieConsent,
  type CookieConsentPreferences,
} from "@/lib/privacy/cookie-consent";
import { Button } from "@/components/ui/button";
import { ToggleSwitch } from "@/components/ui/toggle-switch";

/**
 * Global Cookie Consent Banner & Preferences Dialog.
 * Persists choices to both first-party browser cookie and localStorage.
 * Re-openable at any time via OPEN_COOKIE_PREFERENCES_EVENT (footer / Privacy page).
 */
export function CookieConsentBanner() {
  const [hydrated, setHydrated] = React.useState(false);
  const [showBanner, setShowBanner] = React.useState(false);
  const [showModal, setShowModal] = React.useState(false);
  const [preferencesEnabled, setPreferencesEnabled] = React.useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = React.useState(false);
  const [savedNotice, setSavedNotice] = React.useState(false);

  React.useEffect(() => {
    const existing = readCookieConsent();
    if (existing) {
      setPreferencesEnabled(existing.preferences);
      setAnalyticsEnabled(existing.analytics);
      setShowBanner(false);
    } else {
      setShowBanner(true);
    }
    setHydrated(true);

    function handleOpenPreferences() {
      const latest = readCookieConsent();
      if (latest) {
        setPreferencesEnabled(latest.preferences);
        setAnalyticsEnabled(latest.analytics);
      }
      setShowModal(true);
    }

    window.addEventListener(OPEN_COOKIE_PREFERENCES_EVENT, handleOpenPreferences);
    return () => {
      window.removeEventListener(
        OPEN_COOKIE_PREFERENCES_EVENT,
        handleOpenPreferences
      );
    };
  }, []);

  React.useEffect(() => {
    if (!showModal) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowModal(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showModal]);

  function applyChoice(next: { preferences: boolean; analytics: boolean }) {
    const record: CookieConsentPreferences = createCookieConsent(next);
    saveCookieConsent(record);
    setPreferencesEnabled(record.preferences);
    setAnalyticsEnabled(record.analytics);
    setShowBanner(false);
    setShowModal(false);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3200);
  }

  if (!hydrated) return null;

  return (
    <>
      {/* Subtle confirmation toast after updating preferences */}
      {savedNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE] px-4 py-2.5 text-xs font-medium text-[#1D4E38] shadow-md"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Cookie preferences saved.</span>
        </div>
      )}

      {/* Initial Bottom Consent Banner */}
      {showBanner && !showModal && (
        <aside
          role="region"
          aria-label="Cookie consent notice"
          className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-4"
        >
          <div className="mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur-md sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                  <Cookie className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="space-y-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  <p className="font-semibold text-slate-900">
                    Your privacy and cookie choices
                  </p>
                  <p className="text-pretty">
                    Eleehia uses strictly necessary cookies to keep your health
                    account signed in and protected. We never use advertising
                    trackers or sell health data. You can choose whether to allow
                    optional preference and reliability cookies. Read our{" "}
                    <Link
                      href="/cookie-policy"
                      className="font-medium text-[#2E6B4E] underline underline-offset-2 hover:text-[#1D4E38]"
                    >
                      Cookie Policy
                    </Link>{" "}
                    and{" "}
                    <Link
                      href="/third-party-disclosure"
                      className="font-medium text-[#2E6B4E] underline underline-offset-2 hover:text-[#1D4E38]"
                    >
                      Third-Party Disclosure
                    </Link>
                    .
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowModal(true)}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Customize
                </Button>
                <Button
                  type="button"
                  variant="subtle"
                  size="sm"
                  onClick={() =>
                    applyChoice({ preferences: false, analytics: false })
                  }
                >
                  Essential Only
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="bg-[#2E6B4E] hover:bg-[#24553E]"
                  onClick={() =>
                    applyChoice({ preferences: true, analytics: true })
                  }
                >
                  Accept All
                </Button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Cookie Preferences Modal */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-preferences-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
                  Privacy Controls
                </p>
                <h2
                  id="cookie-preferences-title"
                  className="font-editorial text-2xl font-normal text-slate-950"
                >
                  Cookie Preferences
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Close cookie preferences"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-3 overflow-y-auto p-5">
              {/* Strictly Necessary */}
              <div className="rounded-xl border border-slate-200 bg-[#FAFBF9] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Lock
                        className="h-4 w-4 text-[#2E6B4E]"
                        aria-hidden="true"
                      />
                      <p className="text-sm font-semibold text-slate-900">
                        Strictly Necessary Cookies
                      </p>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">
                      Required for secure sign-in, session protection, keeping
                      your workspace private, and remembering your cookie
                      consent decision. Cannot be disabled.
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#EAF3EE] px-2.5 py-1 text-[11px] font-semibold text-[#1D4E38]">
                    Always On
                  </span>
                </div>
              </div>

              {/* Functional & Preferences */}
              <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[#C6DFD2]">
                <label
                  htmlFor="cookie-preferences-toggle"
                  className="cursor-pointer space-y-1"
                >
                  <p className="text-sm font-semibold text-slate-900">
                    Functional &amp; Workspace Preferences
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600">
                    Remembers non-sensitive UI preferences such as your last
                    active workspace view, filters, and accessibility display
                    choices.
                  </p>
                </label>
                <ToggleSwitch
                  id="cookie-preferences-toggle"
                  checked={preferencesEnabled}
                  onChange={setPreferencesEnabled}
                  ariaLabel="Functional and Workspace Preferences"
                  className="mt-0.5"
                />
              </div>

              {/* Privacy-First Analytics */}
              <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[#C6DFD2]">
                <label
                  htmlFor="cookie-analytics-toggle"
                  className="cursor-pointer space-y-1"
                >
                  <p className="text-sm font-semibold text-slate-900">
                    Reliability &amp; Performance Diagnostics
                  </p>
                  <p className="text-xs leading-relaxed text-slate-600">
                    Helps us measure page speed and catch technical errors.
                    Never records medical records, lab values, or personally
                    identifiable health information.
                  </p>
                </label>
                <ToggleSwitch
                  id="cookie-analytics-toggle"
                  checked={analyticsEnabled}
                  onChange={setAnalyticsEnabled}
                  ariaLabel="Reliability and Performance Diagnostics"
                  className="mt-0.5"
                />
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/60 p-3 text-xs text-[#1D4E38]">
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-[#2E6B4E]"
                  aria-hidden="true"
                />
                <span>
                  See our{" "}
                  <Link
                    href="/cookie-policy"
                    onClick={() => setShowModal(false)}
                    className="font-semibold underline underline-offset-2"
                  >
                    Cookie Policy
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/third-party-disclosure"
                    onClick={() => setShowModal(false)}
                    className="font-semibold underline underline-offset-2"
                  >
                    Third-Party Disclosure
                  </Link>{" "}
                  for full details.
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 p-4 sm:p-5">
              <Button
                type="button"
                variant="subtle"
                size="sm"
                onClick={() =>
                  applyChoice({ preferences: false, analytics: false })
                }
              >
                Essential Only
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  applyChoice({
                    preferences: preferencesEnabled,
                    analytics: analyticsEnabled,
                  })
                }
              >
                Save Preferences
              </Button>
              <Button
                type="button"
                size="sm"
                className="bg-[#2E6B4E] hover:bg-[#24553E]"
                onClick={() =>
                  applyChoice({ preferences: true, analytics: true })
                }
              >
                Accept All
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
