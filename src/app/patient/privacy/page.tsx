import Link from "next/link";
import { redirect } from "next/navigation";
import { Cookie, ExternalLink, SlidersHorizontal } from "lucide-react";
import { getCurrentActor } from "@/modules/identity/service";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { ConsentManager } from "@/components/patient/consent-manager";
import { MfaSecurityCard } from "@/components/patient/mfa-security-card";
import { CookiePreferencesTrigger } from "@/components/shared/cookie-preferences-trigger";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function PatientPrivacyPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const snapshot = await getPatientSnapshot(actor);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          Privacy &amp; Sharing
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Choose which doctors, hospitals, labs, pharmacies, and family members
          can view your records — and turn off access anytime.
        </p>
      </div>

      <MfaSecurityCard />
      <ConsentManager initialConsents={snapshot.consents} />

      <Card>
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
              <Cookie className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900">
                Cookies &amp; Third-Party Disclosures
              </p>
              <p className="text-xs leading-relaxed text-slate-600">
                Review how Eleehia uses browser cookies and external services
                such as Supabase and optional document explanation partners, or
                update your cookie choices anytime.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                <Link
                  href="/cookie-policy"
                  className="inline-flex items-center gap-1 font-medium text-[#2E6B4E] hover:underline"
                >
                  Cookie Policy
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </Link>
                <Link
                  href="/third-party-disclosure"
                  className="inline-flex items-center gap-1 font-medium text-[#2E6B4E] hover:underline"
                >
                  Third-Party Disclosure
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          <CookiePreferencesTrigger className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition hover:border-[#C6DFD2] hover:bg-[#EAF3EE]/40 cursor-pointer">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
            Manage Cookies
          </CookiePreferencesTrigger>
        </CardContent>
      </Card>
    </div>
  );
}
