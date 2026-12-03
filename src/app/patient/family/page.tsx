import { getPatientSnapshot } from "@/modules/health-records/service";
import { FamilyManager } from "@/components/patient/family-manager";

export default function PatientFamilyPage() {
  const { familyMembers } = getPatientSnapshot();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Family &amp; Caregiver Healthcare
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage authorised dependants and elderly family care profiles with
          revocable caregiver permissions.
        </p>
      </div>

      <FamilyManager initialMembers={familyMembers} />
    </div>
  );
}
