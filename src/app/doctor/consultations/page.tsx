import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getProfessionalSnapshot } from "@/modules/clinical/service";
import { ConsultationsDesk } from "@/components/professional/consultations-desk";

export const dynamic = "force-dynamic";

export default async function DoctorConsultationsPage({
  searchParams,
}: {
  searchParams: Promise<{ patient?: string }>;
}) {
  const actor = await requirePortalAccess("professional");
  const [snapshot, params] = await Promise.all([
    getProfessionalSnapshot(actor),
    searchParams,
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Clinical Charting
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Visit Notes &amp; SOAP
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Record structured vitals, generate optional SOAP drafts, and sign
          immutable consultation notes for consented patients.
        </p>
      </div>

      <ConsultationsDesk
        patients={snapshot.authorisedPatients}
        initialConsultations={snapshot.recentConsultations}
        initialPatientId={params.patient}
      />
    </div>
  );
}
