import { CheckCircle2 } from "lucide-react";
import { getLaboratorySnapshot } from "@/modules/laboratories/service";
import { Badge } from "@/components/ui/badge";
import { LaboratoryWorkspace } from "@/components/laboratory/laboratory-workspace";

export default function LaboratoryDashboardPage() {
  const snapshot = getLaboratorySnapshot();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {snapshot.facility.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {snapshot.facility.city} · Authorised sample processing &amp;
            digital result delivery
          </p>
        </div>
        <Badge variant="default" className="px-3 py-1">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {snapshot.facility.registrationNumber} · MLSCN Verified
        </Badge>
      </div>

      <LaboratoryWorkspace
        initialOrders={snapshot.orders}
        catalogue={snapshot.catalogue}
      />
    </div>
  );
}
