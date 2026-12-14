import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Pill,
} from "lucide-react";
import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getPharmacySnapshot } from "@/modules/pharmacies/service";
import { formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function PharmacyDashboardPage() {
  const actor = await requirePortalAccess("pharmacy");
  const snapshot = await getPharmacySnapshot(actor);

  const pendingQueue = snapshot.queue.filter(
    (q) => q.status !== "dispensed"
  ).length;

  return (
    <div className="space-y-6">
      <header className="space-y-5 border-b border-slate-200/90 pb-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
              Dispensary Operations
            </p>
            <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
              {snapshot.pharmacy.name}
            </h1>
            <p className="text-sm text-slate-600">
              {snapshot.pharmacy.city} · Prescription verification &amp; audited
              dispensing
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default" className="clinical-mono px-3 py-1">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {snapshot.pharmacy.registrationNumber}
            </Badge>
            <Link
              href="/pharmacy/prescriptions"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2E6B4E] px-4 text-xs font-semibold text-white transition hover:bg-[#24553E]"
            >
              <Pill className="h-3.5 w-3.5" aria-hidden="true" />
              Dispense Queue ({pendingQueue})
            </Link>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#C6DFD2] bg-[#EAF3EE]/45 p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1D4E38]">
              Pending Prescriptions
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#1D4E38]">
              {pendingQueue}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Dispensed Records
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
              {snapshot.dispensingLog.length}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Total E-Prescriptions
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
              {snapshot.queue.length}
            </dd>
          </div>
        </dl>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Pill className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
              Incoming E-Prescriptions
            </CardTitle>
            <Link
              href="/pharmacy/prescriptions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E6B4E] hover:underline"
            >
              Open Queue
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {snapshot.queue.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-slate-500">
                No prescriptions waiting for dispensing.
              </div>
            ) : (
              snapshot.queue.slice(0, 4).map((rx) => (
                <div
                  key={rx.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs sm:px-6"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {rx.medicationName}
                    </p>
                    <p className="truncate text-slate-500">
                      {rx.patientName} · {formatClinicalDate(rx.issuedAt)}
                    </p>
                  </div>
                  <Badge variant="secondary" className="shrink-0 capitalize">
                    {rx.status.replace(/_/g, " ")}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Link
          href="/pharmacy/history"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-[#C6DFD2] hover:bg-[#FAFBF9]"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                <ClipboardList className="h-5 w-5" aria-hidden="true" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#2E6B4E]" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-950">
              Dispensing History &amp; Stock
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Review your audited dispensing ledger ({snapshot.dispensingLog.length}{" "}
              entries) and pharmacist counseling records.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#2E6B4E]">
            View Dispensing Ledger
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </div>
  );
}
