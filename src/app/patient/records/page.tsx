import { getPatientSnapshot } from "@/modules/health-records/service";
import { RecordsManager } from "@/components/patient/records-manager";

export default function PatientRecordsPage() {
  const snapshot = getPatientSnapshot();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Personal Health Records
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Your longitudinal clinical history across hospitals, laboratories, and
          self-submitted notes — with full authorship provenance.
        </p>
      </div>

      <RecordsManager initialRecords={snapshot.records} />
    </div>
  );
}
