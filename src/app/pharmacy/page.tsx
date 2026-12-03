import { CheckCircle2 } from "lucide-react";
import { getPharmacySnapshot } from "@/modules/pharmacies/service";
import { Badge } from "@/components/ui/badge";
import { PharmacyWorkspace } from "@/components/pharmacy/pharmacy-workspace";

export default function PharmacyDashboardPage() {
  const snapshot = getPharmacySnapshot();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {snapshot.pharmacy.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {snapshot.pharmacy.city} · Prescription validation &amp; dispensing
            records
          </p>
        </div>
        <Badge variant="default" className="px-3 py-1">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {snapshot.pharmacy.registrationNumber} · PCN Verified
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
