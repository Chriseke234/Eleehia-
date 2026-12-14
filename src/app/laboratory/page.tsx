import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Microscope,
} from "lucide-react";
import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getLaboratorySnapshot } from "@/modules/laboratories/service";
import { formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function LaboratoryDashboardPage() {
  const actor = await requirePortalAccess("laboratory");
  const snapshot = await getLaboratorySnapshot(actor);

  const activeOrders = snapshot.orders.filter((o) => o.stage !== "released").length;
  const releasedOrders = snapshot.orders.filter((o) => o.stage === "released").length;
  const abnormalCount = snapshot.orders.filter((o) => o.flaggedAbnormal).length;

  return (
    <div className="space-y-6">
      <header className="space-y-5 border-b border-slate-200/90 pb-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
              Diagnostics Operations
            </p>
            <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
              {snapshot.facility.name}
            </h1>
            <p className="text-sm text-slate-600">
              {snapshot.facility.city} · Barcoded sample tracking &amp;
              authorised result release
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default" className="clinical-mono px-3 py-1">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {snapshot.facility.registrationNumber}
            </Badge>
            <Link
              href="/laboratory/orders"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2E6B4E] px-4 text-xs font-semibold text-white transition hover:bg-[#24553E]"
            >
              <Microscope className="h-3.5 w-3.5" aria-hidden="true" />
              Open Test Orders
            </Link>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#C6DFD2] bg-[#EAF3EE]/45 p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1D4E38]">
              Active Orders
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#1D4E38]">
              {activeOrders}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Released Results
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
              {releasedOrders}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Abnormal Flags
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
              {abnormalCount}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Active Catalogue Tests
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
              {snapshot.catalogue.length}
            </dd>
          </div>
        </dl>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Microscope className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
              Recent Orders
            </CardTitle>
            <Link
              href="/laboratory/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E6B4E] hover:underline"
            >
              Manage All
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {snapshot.orders.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-slate-500">
                No diagnostic orders queued yet.
              </div>
            ) : (
              snapshot.orders.slice(0, 4).map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs sm:px-6"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {o.testName} · {o.barcode}
                    </p>
                    <p className="truncate text-slate-500">
                      {o.patientName} · {formatClinicalDate(o.updatedAt)}
                    </p>
                  </div>
                  <Badge variant="secondary" className="shrink-0 capitalize">
                    {o.stage.replace(/_/g, " ")}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Link
          href="/laboratory/catalogue"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-[#C6DFD2] hover:bg-[#FAFBF9]"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                <FlaskConical className="h-5 w-5" aria-hidden="true" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#2E6B4E]" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-950">
              Diagnostic Test Catalogue
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              View your facility&apos;s published test panels, sample types,
              turnaround times, and NGN pricing ({snapshot.catalogue.length}{" "}
              active tests).
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#2E6B4E]">
            Browse Test Catalogue
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </Link>
      </div>
    </div>
  );
}
