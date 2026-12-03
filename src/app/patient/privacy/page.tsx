import { redirect } from "next/navigation";
import { getCurrentActor } from "@/modules/identity/service";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { ConsentManager } from "@/components/patient/consent-manager";
import { MfaSecurityCard } from "@/components/patient/mfa-security-card";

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
    </div>
  );
}
