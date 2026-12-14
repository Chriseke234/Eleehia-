import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getPharmacySnapshot } from "@/modules/pharmacies/service";
import { PharmacyDispensingDesk } from "@/components/pharmacy/pharmacy-dispensing-desk";

export const dynamic = "force-dynamic";

export default async function PharmacyPrescriptionsPage() {
  const actor = await requirePortalAccess("pharmacy");
  const snapshot = await getPharmacySnapshot(actor);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Dispensing Workflow
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Prescriptions &amp; Dispensing
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Verify incoming clinician e-prescriptions, document pharmacist
          counseling, and record audited dispensing.
        </p>
      </div>

      <PharmacyDispensingDesk
        initialQueue={snapshot.queue}
        initialLog={snapshot.dispensingLog}
      />
    </div>
  );
}
