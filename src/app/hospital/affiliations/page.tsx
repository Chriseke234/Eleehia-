import { requirePortalAccess } from "@/lib/security/portal-guard";
import {
  getHospitalCommercialAndAffiliations,
  getHospitalSnapshot,
  listFacilityStaffInvitations,
} from "@/modules/hospitals/service";
import { HospitalAffiliationsPanel } from "@/components/hospital/hospital-affiliations-panel";

export const dynamic = "force-dynamic";

export default async function HospitalAffiliationsPage() {
  const actor = await requirePortalAccess("hospital");
  const [snapshot, commercial, invitations] = await Promise.all([
    getHospitalSnapshot(actor),
    getHospitalCommercialAndAffiliations(actor),
    listFacilityStaffInvitations(actor),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Clinical Network &amp; Workforce
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Affiliations &amp; Care Team
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Invite nurses, technicians, and facility staff, and manage affiliated
          clinicians across your departments.
        </p>
      </div>

      <HospitalAffiliationsPanel
        affiliations={commercial.affiliations}
        staff={snapshot.staff}
        initialInvitations={invitations}
      />
    </div>
  );
}
