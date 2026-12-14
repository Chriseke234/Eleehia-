import { ClipboardList } from "lucide-react";
import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getPharmacySnapshot } from "@/modules/pharmacies/service";
import { formatClinicalDate } from "@/lib/utilities/format";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function PharmacyHistoryPage() {
  const actor = await requirePortalAccess("pharmacy");
  const snapshot = await getPharmacySnapshot(actor);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Audit Trail
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Dispensed History
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete record of dispensed medications and pharmacist counseling
          notes.
        </p>
      </div>

      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardList className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
            Dispensing Ledger ({snapshot.dispensingLog.length})
          </CardTitle>
          <CardDescription>
            Persisted in Supabase `dispensing_records`
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 p-0">
          {snapshot.dispensingLog.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-slate-500">
              No medications have been dispensed yet.
            </div>
          ) : (
            snapshot.dispensingLog.map((entry) => (
              <div
                key={entry.id}
                className="space-y-1 px-5 py-4 text-xs sm:px-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-950">
                    {entry.medicationName} · {entry.quantityDispensed} units
                  </p>
                  <span className="clinical-mono text-[11px] text-slate-400">
                    {formatClinicalDate(entry.dispensedAt, true)}
                  </span>
                </div>
                <p className="text-slate-600">{entry.counselingNotes}</p>
                <p className="text-[11px] text-slate-400">
                  Dispensed by {entry.dispensedBy}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
