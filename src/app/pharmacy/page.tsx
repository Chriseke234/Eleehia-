import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { getCurrentActor } from "@/modules/identity/service";
import { getPharmacySnapshot } from "@/modules/pharmacies/service";
import { Badge } from "@/components/ui/badge";
import { PharmacyWorkspace } from "@/components/pharmacy/pharmacy-workspace";

export const dynamic = "force-dynamic";

export default async function PharmacyDashboardPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const snapshot = await getPharmacySnapshot(actor);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
            {snapshot.pharmacy.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {snapshot.pharmacy.city} · Prescription checks and dispensing
          </p>
        </div>
        <Badge variant="default" className="px-3 py-1">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {snapshot.pharmacy.registrationNumber}
        </Badge>
      </div>

      <PharmacyWorkspace
        initialQueue={snapshot.queue}
        initialLog={snapshot.dispensingLog}
        catalogue={snapshot.catalogue}
      />
    </div>
  );
}
