import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Cookie,
  ExternalLink,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { getCurrentActor } from "@/modules/identity/service";
import {
  listPatientAccessHistory,
  listPatientConsents,
} from "@/modules/privacy/service";
import type { DirectoryGranteeOption } from "@/modules/privacy/constants";
import { getLiveDiscoveryCatalog } from "@/modules/discovery/service";
import { MfaSecurityCard } from "@/components/patient/mfa-security-card";
import { PrivacySharingWorkspace } from "@/components/patient/privacy-sharing-workspace";
import { CookiePreferencesTrigger } from "@/components/shared/cookie-preferences-trigger";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function PatientPrivacyPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const [consents, accessHistory, catalog] = await Promise.all([
    listPatientConsents(actor),
    listPatientAccessHistory(actor, 15),
    getLiveDiscoveryCatalog(),
  ]);

  const directoryOptions: DirectoryGranteeOption[] = [
    ...catalog.institutions.map((org) => ({
      id: org.id,
      name: org.name,
      granteeType:
        org.orgType === "laboratory"
          ? ("laboratory" as const)
          : org.orgType === "pharmacy"
            ? ("pharmacy" as const)
            : ("hospital" as const),
      subtitle: `${org.city}, ${org.state} · Verified ${org.orgType}`,
      kind: "organisation" as const,
    })),
    ...catalog.doctors.map((doc) => ({
      id: doc.id,
      name: doc.fullName,
      granteeType: "professional" as const,
      subtitle: `${doc.specialty} · ${doc.hospitalName}`,
      kind: "professional" as const,
    })),
  ];

  const activeConsentCount = consents.filter((c) => c.isActive).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
            Privacy &amp; Sharing
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-600">
            Control two-step sign-in security, manage who can view your health
            records, and review your access history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6DFD2] bg-[#EAF3EE]/70 px-3 py-1 font-medium text-[#1D4E38]">
            <Lock className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
            Private by Default
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 font-medium text-slate-700">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
            {activeConsentCount} Active{" "}
            {activeConsentCount === 1 ? "Share" : "Shares"}
          </span>
        </div>
      </div>

      <MfaSecurityCard />

      <PrivacySharingWorkspace
        initialConsents={consents}
        initialAccessHistory={accessHistory}
        directoryOptions={directoryOptions}
      />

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
