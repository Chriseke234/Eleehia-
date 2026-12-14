import { redirect } from "next/navigation";
import { getCurrentActor } from "@/modules/identity/service";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { MedicationsAdherenceManager } from "@/components/patient/medications-adherence-manager";

export const dynamic = "force-dynamic";

export default async function PatientMedicationsPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const { medications } = await getPatientSnapshot(actor);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Daily Adherence
        </p>
        <h1 className="mt-1 font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          Medications &amp; Reminders
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Check off daily doses, manage refill reminders, and review your
          clinician-verified prescriptions.
        </p>
      </div>

      <MedicationsAdherenceManager medications={medications} />
    </div>
  );
}
