import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Cookie,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CookiePreferencesTrigger } from "@/components/shared/cookie-preferences-trigger";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description:
    "How Eleehia Health uses strictly necessary, functional, and optional diagnostic cookies, and how you control your preferences.",
};

const COOKIE_CATEGORIES = [
  {
    name: "Strictly Necessary Cookies",
    status: "Always Active",
    purpose:
      "Maintain your authenticated Supabase session, protect against cross-site request forgery (CSRF), enforce role-based workspace access, and store your cookie consent decision.",
    examples: [
      "sb-*-auth-token (Supabase Auth session cookie, HttpOnly/SameSite=Lax)",
      "eleehia_cookie_consent (stores your chosen cookie consent version and preferences)",
    ],
    retention: "Session or up to 180 days for consent preference",
  },
  {
    name: "Functional & Workspace Preferences",
    status: "Optional (Opt-in)",
    purpose:
      "Remember non-sensitive interface settings such as your preferred workspace tab, directory filters, or layout preferences across visits.",
    examples: [
      "Local browser preference keys (never store medical records or clinical notes)",
    ],
    retention: "Up to 180 days or until cleared in browser settings",
  },
  {
    name: "Reliability & Performance Diagnostics",
    status: "Optional (Opt-in)",
    purpose:
      "Measure page load performance and detect technical errors so Eleehia remains fast and reliable on mobile and desktop networks.",
    examples: [
      "Aggregated, non-PHI latency and error telemetry (no health records, lab values, or patient identifiers)",
    ],
    retention: "Aggregated metrics only; no cross-site tracking",
  },
] as const;

export default function CookiePolicyPage() {
  return (
    <main className="bg-[#FAFBF9] py-12 sm:py-16">
      <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
        {/* Editorial Header */}
        <header className="space-y-3 border-b border-slate-200/80 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
            Privacy &amp; Legal
          </p>
          <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
            Cookie Consent Policy
          </h1>
          <p className="max-w-2xl text-pretty text-sm leading-relaxed text-slate-600 sm:text-base">
            Eleehia Health is designed to protect patient privacy by default.
            This policy explains what cookies and browser storage technologies
            we use, why we use them, and how you can manage or withdraw consent
            at any time.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-slate-500">
            <span className="clinical-mono">Policy Version: 2026-01</span>
            <span>·</span>
            <span>Aligned with NDPA 2023 &amp; GDPR consent principles</span>
          </div>
        </header>

        {/* Manage Preferences Callout */}
        <Card className="border-[#C6DFD2] bg-[#EAF3EE]/50">
          <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Cookie
                className="mt-0.5 h-5 w-5 shrink-0 text-[#2E6B4E]"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900">
                  Review or update your cookie choices anytime
                </p>
                <p className="text-xs text-slate-600">
                  Your selection is saved in both a first-party browser cookie
                  and local storage so it persists consistently across sessions.
                </p>
              </div>
            </div>
            <CookiePreferencesTrigger className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#2E6B4E] px-4 text-xs font-semibold text-white transition hover:bg-[#24553E] cursor-pointer">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Manage Cookie Preferences
            </CookiePreferencesTrigger>
          </CardContent>
        </Card>

        {/* Zero-PHI & No Advertising Commitment */}
        <section className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Lock className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                Zero PHI in Cookies or Cache
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs leading-relaxed text-slate-600">
              Eleehia never stores medical diagnoses, lab results, prescriptions,
              or uploaded medical documents inside browser cookies or our
              offline service worker cache. Sensitive portal responses carry
              strict <code className="clinical-mono">no-store</code> headers.
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck
                  className="h-4 w-4 text-[#2E6B4E]"
                  aria-hidden="true"
                />
                No Advertising or Cross-Site Trackers
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs leading-relaxed text-slate-600">
              We do not embed third-party ad pixels, social media tracking
              beacons, or data-broker scripts. Your health activity on Eleehia
              is never profiled for advertising or sold to third parties.
            </CardContent>
          </Card>
        </section>

        {/* Detailed Categories */}
        <section className="space-y-4">
          <h2 className="font-editorial text-2xl font-normal text-slate-950">
            Categories of Cookies We Use
          </h2>
          <div className="space-y-4">
            {COOKIE_CATEGORIES.map((category) => (
              <Card key={category.name}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base">{category.name}</CardTitle>
                    <span className="rounded-full bg-[#EAF3EE] px-2.5 py-1 text-[11px] font-semibold text-[#1D4E38]">
                      {category.status}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-xs leading-relaxed text-slate-600">
                  <p>{category.purpose}</p>
                  <div className="rounded-xl border border-slate-100 bg-[#FAFBF9] p-3">
                    <p className="font-semibold text-slate-800">Examples:</p>
                    <ul className="mt-1.5 space-y-1">
                      {category.examples.map((ex) => (
                        <li key={ex} className="flex items-start gap-2">
                          <CheckCircle2
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2E6B4E]"
                            aria-hidden="true"
                          />
                          <span>{ex}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <p className="text-slate-500">
                    <strong className="text-slate-700">Retention:</strong>{" "}
                    {category.retention}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Browser Controls & Related Disclosure */}
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-editorial text-xl font-normal text-slate-950">
            Your Rights &amp; Related Disclosures
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            In addition to using our Cookie Preferences dialog, you may clear or
            block cookies through your browser settings. Please note that
            blocking strictly necessary authentication cookies will prevent you
            from staying signed in to your Eleehia account.
          </p>
          <p className="text-sm leading-relaxed text-slate-600">
            To learn about the infrastructure and optional AI providers that
            support Eleehia, please review our{" "}
            <Link
              href="/third-party-disclosure"
              className="font-semibold text-[#2E6B4E] underline underline-offset-2 hover:text-[#1D4E38]"
            >
              Third-Party Disclosure
            </Link>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
