import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getCurrentActor } from "@/modules/identity/service";
import { getHospitalSnapshot } from "@/modules/hospitals/service";
import { getConnectIntegrations } from "@/modules/integrations/service";
import { Badge } from "@/components/ui/badge";
import { HospitalWorkspace } from "@/components/hospital/hospital-workspace";

export const dynamic = "force-dynamic";

export default async function HospitalDashboardPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const [snapshot, integrations] = await Promise.all([
    getHospitalSnapshot(actor),
    getConnectIntegrations(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
            {snapshot.hospitalProfile.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {snapshot.hospitalProfile.tier} · {snapshot.hospitalProfile.city}
          </p>
        </div>
        <Badge
          variant={
            snapshot.hospitalProfile.verificationStatus === "verified"
              ? "default"
              : "warning"
          }
          className="px-3 py-1"
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {snapshot.hospitalProfile.registrationNumber}
        </Badge>
      </div>

      <HospitalWorkspace
        initialDepartments={snapshot.departments}
        staff={snapshot.staff}
        initialModules={snapshot.modules}
        integrations={integrations}
      />
    </div>
  );
}
