import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getCurrentActor } from "@/modules/identity/service";
import { getProfessionalSnapshot } from "@/modules/clinical/service";
import { Badge } from "@/components/ui/badge";
import { ProfessionalWorkspace } from "@/components/professional/professional-workspace";

export const dynamic = "force-dynamic";

export default async function ProfessionalDashboardPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const snapshot = await getProfessionalSnapshot(actor);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
            {snapshot.clinicianProfile.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {snapshot.clinicianProfile.specialty} ·{" "}
            {snapshot.clinicianProfile.institution}
          </p>
        </div>
        <Badge
          variant={
            snapshot.clinicianProfile.verificationStatus === "verified"
              ? "default"
              : "warning"
          }
          className="px-3 py-1"
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {snapshot.clinicianProfile.licenseNumber}
        </Badge>
      </div>

      <ProfessionalWorkspace
        patients={snapshot.authorisedPatients}
        initialPrescriptions={snapshot.recentPrescriptions}
        initialConsultations={snapshot.recentConsultations}
      />
    </div>
  );
}
