import { redirect } from "next/navigation";
import { getCurrentActor } from "@/modules/identity/service";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { FamilyManager } from "@/components/patient/family-manager";

export const dynamic = "force-dynamic";

export default async function PatientFamilyPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const { familyMembers } = await getPatientSnapshot(actor);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          Family Care
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Manage health profiles for your children and loved ones with clear,
          revocable caregiver permissions.
        </p>
      </div>

      <FamilyManager initialMembers={familyMembers} />
    </div>
  );
}
