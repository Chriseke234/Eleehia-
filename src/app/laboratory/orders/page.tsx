import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getLaboratorySnapshot } from "@/modules/laboratories/service";
import { LabOrdersDesk } from "@/components/laboratory/lab-orders-desk";

export const dynamic = "force-dynamic";

export default async function LaboratoryOrdersPage() {
  const actor = await requirePortalAccess("laboratory");
  const snapshot = await getLaboratorySnapshot(actor);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Sample &amp; Result Workflow
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Diagnostic Test Orders
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Track specimens from collection to authorised release. Released
          results sync automatically to the patient&apos;s verified health
          records.
        </p>
      </div>

      <LabOrdersDesk initialOrders={snapshot.orders} />
    </div>
  );
}
