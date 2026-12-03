import { CheckCircle2 } from "lucide-react";
import { getProfessionalSnapshot } from "@/modules/clinical/service";
import { Badge } from "@/components/ui/badge";
import { ProfessionalWorkspace } from "@/components/professional/professional-workspace";

export default function ProfessionalDashboardPage() {
  const snapshot = getProfessionalSnapshot();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {snapshot.clinicianProfile.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {snapshot.clinicianProfile.specialty} ·{" "}
            {snapshot.clinicianProfile.institution}
          </p>
        </div>
        <Badge variant="default" className="px-3 py-1">
          <CheckCircle2 className="h-3.5 w-3.5" />
          MDCN Verified · {snapshot.clinicianProfile.licenseNumber}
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
