import { getPatientSnapshot } from "@/modules/health-records/service";
import { ConsentManager } from "@/components/patient/consent-manager";
import { MfaSecurityCard } from "@/components/patient/mfa-security-card";

export default function PatientPrivacyPage() {
  const snapshot = getPatientSnapshot();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Privacy, Consent &amp; Access Control
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Control exactly which clinicians, hospitals, laboratories, pharmacies,
          and caregivers can view your records — and protect your account with MFA.
        </p>
      </div>

      <MfaSecurityCard />
      <ConsentManager initialConsents={snapshot.consents} />
    </div>
  );
}
