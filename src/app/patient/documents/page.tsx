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
          Medical Report Reader
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Upload a lab report from your device, take a photo, or scan a paper
          document to save it privately or get a clear, plain-English
          explanation.
        </p>
      </div>

      <DocumentReaderWorkspace documents={snapshot.documents} />
    </div>
  );
}
