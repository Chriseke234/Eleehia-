import { redirect } from "next/navigation";
import { getCurrentActor } from "@/modules/identity/service";
import { getProgressivePatientProfile } from "@/modules/health-records/patient-profile";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { EmergencyHealthCard } from "@/components/patient/emergency-health-card";
import { HealthProfileManager } from "@/components/patient/health-profile-manager";

export const dynamic = "force-dynamic";

export default async function PatientProfilePage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login?next=/patient/profile");

  const [profile, snapshot] = await Promise.all([
    getProgressivePatientProfile(actor),
    getPatientSnapshot(actor),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Personal Health Profile
        </p>
        <h1 className="mt-1 font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          My Health Profile
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Review your offline-ready Emergency Health Card and update the
          optional health context Eleehia uses to personalise guidance.
        </p>
      </div>

      <EmergencyHealthCard
        initialData={{
          fullName: snapshot.patientProfile.fullName,
          eleehiaHealthId: snapshot.patientProfile.eleehiaHealthId,
          bloodGroup:
            profile.bloodGroup || snapshot.patientProfile.bloodGroup || "Not set",
          genotype: profile.genotype || snapshot.patientProfile.genotype || "Not set",
          allergies: profile.allergies,
          existingConditions: profile.chronicConditions,
          currentMedications: profile.currentMedications,
          emergencyContact: snapshot.patientProfile.emergencyContact,
        }}
      />

      <HealthProfileManager initialProfile={profile} />
    </div>
  );
}
