import { redirect } from "next/navigation";
import { getCurrentActor } from "@/modules/identity/service";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { RecordsManager } from "@/components/patient/records-manager";

export const dynamic = "force-dynamic";

export default async function PatientRecordsPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const snapshot = await getPatientSnapshot(actor);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          Health Records
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Your full medical history across hospitals, laboratories, and personal
          notes — synced online and saved safely when offline.
        </p>
      </div>

      <RecordsManager initialRecords={snapshot.records} />
    </div>
  );
}
