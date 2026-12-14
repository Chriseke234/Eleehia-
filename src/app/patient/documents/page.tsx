import { redirect } from "next/navigation";
import { getCurrentActor } from "@/modules/identity/service";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { DocumentReaderWorkspace } from "@/components/patient/document-reader";

export const dynamic = "force-dynamic";

export default async function PatientDocumentsPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const snapshot = await getPatientSnapshot(actor);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          Medical Documents
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Upload, photograph, or scan your lab reports and prescriptions into
          your private vault, view original files, or open any report in Health
          Guide for a plain-English explanation.
        </p>
      </div>

      <DocumentReaderWorkspace documents={snapshot.documents} />
    </div>
  );
}
