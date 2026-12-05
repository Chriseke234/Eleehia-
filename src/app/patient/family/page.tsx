import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { FamilyManager } from "@/components/patient/family-manager";
import { DirectionalSharingPanel } from "@/components/patient/directional-sharing-panel";

export const dynamic = "force-dynamic";

export default async function PatientFamilyPage() {
  const actor = await requirePortalAccess("patient");
  const { familyMembers } = await getPatientSnapshot(actor);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          Family Care
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Connect with adult family members and manage care profiles for your
          children with clear, directional, revocable permissions.
        </p>
      </div>

      <DirectionalSharingPanel />

      <FamilyManager initialMembers={familyMembers} />
    </div>
  );
}
