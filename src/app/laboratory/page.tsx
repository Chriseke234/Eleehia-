import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getCurrentActor } from "@/modules/identity/service";
import { getLaboratorySnapshot } from "@/modules/laboratories/service";
import { Badge } from "@/components/ui/badge";
import { LaboratoryWorkspace } from "@/components/laboratory/laboratory-workspace";

export const dynamic = "force-dynamic";

export default async function LaboratoryDashboardPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const snapshot = await getLaboratorySnapshot(actor);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
            {snapshot.facility.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {snapshot.facility.city} · Test orders and confirmed results
          </p>
        </div>
        <Badge variant="default" className="px-3 py-1">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {snapshot.facility.registrationNumber}
        </Badge>
      </div>

      <LaboratoryWorkspace
        initialOrders={snapshot.orders}
        catalogue={snapshot.catalogue}
      />
    </div>
  );
}
