import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getProfessionalSnapshot } from "@/modules/clinical/service";
import { PrescriptionsDesk } from "@/components/professional/prescriptions-desk";

export const dynamic = "force-dynamic";

export default async function DoctorPrescriptionsPage() {
  const actor = await requirePortalAccess("professional");
  const snapshot = await getProfessionalSnapshot(actor);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Medication Orders
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-normal tracking-tight text-slate-950">
          E-Prescriptions
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review documented patient allergies and issue audit-logged
          prescriptions synced directly to patients and partner pharmacies.
        </p>
      </div>

      <PrescriptionsDesk
        patients={snapshot.authorisedPatients}
        initialPrescriptions={snapshot.recentPrescriptions}
        canPrescribe={snapshot.clinicianProfile.canPrescribe}
        cadreLabel={snapshot.clinicianProfile.cadreLabel}
      />
    </div>
  );
}
