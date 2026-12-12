import { redirect } from "next/navigation";
import { getCurrentActor } from "@/modules/identity/service";
import { getProgressivePatientProfile } from "@/modules/health-records/patient-profile";
import { HealthProfileManager } from "@/components/patient/health-profile-manager";

export const dynamic = "force-dynamic";

export default async function PatientProfilePage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login?next=/patient/profile");

  const profile = await getProgressivePatientProfile(actor);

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
          Review or update the optional health context Eleehia uses to
          personalise explanations, safety checks, and verified hospital
          recommendations.
        </p>
      </div>

      <HealthProfileManager initialProfile={profile} />
    </div>
  );
}
