import { getPatientSnapshot } from "@/modules/health-records/service";
import { DocumentReaderWorkspace } from "@/components/patient/document-reader";

export default function PatientDocumentsPage() {
  const snapshot = getPatientSnapshot();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Medical Document Reader
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Inspect verified laboratory reports and prescriptions stored in
          private storage, and get plain-language breakdowns via Eleehia AI.
        </p>
      </div>

      <DocumentReaderWorkspace documents={snapshot.documents} />
    </div>
  );
}
