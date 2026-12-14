import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Stethoscope,
} from "lucide-react";
import { requirePortalAccess } from "@/lib/security/portal-guard";
import {
  getHospitalCommercialAndAffiliations,
  getHospitalSnapshot,
} from "@/modules/hospitals/service";
import { getConnectIntegrations } from "@/modules/integrations/service";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardSection } from "@/components/motion/dashboard-motion";

export const dynamic = "force-dynamic";

function formatNgn(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function HospitalDashboardPage() {
  const actor = await requirePortalAccess("hospital");

  const [snapshot, commercial, integrations] = await Promise.all([
    getHospitalSnapshot(actor),
    getHospitalCommercialAndAffiliations(actor),
    getConnectIntegrations(),
  ]);

  const totalDailyCapacity = snapshot.departments
    .filter((d) => d.status === "active")
    .reduce((sum, d) => sum + d.dailyCapacity, 0);

  const activeAffiliationsCount = commercial.affiliations.filter(
    (a) => a.status === "active"
  ).length;
  const enabledModulesCount = snapshot.modules.filter((m) => m.enabled).length;

  return (
    <div className="space-y-6">
      {/* Executive Facility Masthead */}
      <header className="space-y-5 border-b border-slate-200/90 pb-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
              Facility Operations
            </p>
            <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
              {snapshot.hospitalProfile.name}
            </h1>
            <p className="text-sm text-slate-600">
              {snapshot.hospitalProfile.tier} · {snapshot.hospitalProfile.city}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={
                snapshot.hospitalProfile.verificationStatus === "verified"
                  ? "default"
                  : "warning"
              }
              className="clinical-mono px-3 py-1"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {snapshot.hospitalProfile.registrationNumber}
            </Badge>
            <Link
              href="/hospital/operations"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2E6B4E] px-4 text-xs font-semibold text-white transition hover:bg-[#24553E]"
            >
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              Manage Operations
            </Link>
          </div>
        </div>

        {/* Facility Operations KPI Strip */}
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#C6DFD2] bg-[#EAF3EE]/45 p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1D4E38]">
              Active Departments
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#1D4E38]">
              {snapshot.departments.filter((d) => d.status === "active").length}
            </dd>
            <p className="mt-0.5 text-[11px] text-[#1D4E38]/80">
              {totalDailyCapacity} daily slots
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Care Team Staff
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
              {snapshot.staff.length}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Affiliated Doctors
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
              {activeAffiliationsCount}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Settled Payouts
            </dt>
            <dd className="clinical-mono mt-1 text-xl font-semibold tabular-nums text-slate-950">
              {formatNgn(commercial.completedSettlementsNgn)}
            </dd>
            {commercial.unsettledSettlementsNgn > 0 && (
              <p className="mt-0.5 text-[11px] text-slate-500">
                {formatNgn(commercial.unsettledSettlementsNgn)} pending
              </p>
            )}
          </div>
        </dl>
      </header>

      {/* Live Departments & Affiliations Preview */}
      <DashboardSection delay={0.04}>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                Departments Snapshot
              </CardTitle>
              <Link
                href="/hospital/operations"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E6B4E] hover:underline"
              >
                Manage All
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {snapshot.departments.length === 0 ? (
                <div className="px-6 py-10 text-center text-xs text-slate-500">
                  No departments added yet. Set up your departments in
                  Operations.
                </div>
              ) : (
                snapshot.departments.slice(0, 4).map((dept) => (
                  <div
                    key={dept.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs sm:px-6"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{dept.name}</p>
                      <p className="text-slate-500">
                        Lead: {dept.headName} · {dept.dailyCapacity} daily slots
                      </p>
                    </div>
                    <Badge
                      variant={dept.status === "active" ? "default" : "warning"}
                      className="capitalize"
                    >
                      {dept.status}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <Stethoscope className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                Affiliated Doctors
              </CardTitle>
              <Link
                href="/hospital/affiliations"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E6B4E] hover:underline"
              >
                View Roster
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {commercial.affiliations.length === 0 ? (
                <div className="px-6 py-10 text-center text-xs text-slate-500">
                  No doctor affiliations yet.
                </div>
              ) : (
                commercial.affiliations.slice(0, 4).map((aff) => (
                  <div
                    key={aff.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs sm:px-6"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {aff.doctorName}
                      </p>
                      <p className="text-slate-500">
                        {aff.specialty} · {aff.roleTitle}
                      </p>
                    </div>
                    <Badge
                      variant={aff.status === "active" ? "default" : "warning"}
                      className="capitalize"
                    >
                      {aff.status}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardSection>

      {/* Quick Navigation Cards */}
      <DashboardSection delay={0.08}>
        <div className="grid gap-4 sm:grid-cols-3">
          <Link
            href="/hospital/operations"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#C6DFD2] hover:bg-[#FAFBF9]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                <Activity className="h-4 w-4" aria-hidden="true" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#2E6B4E]" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-950">
              Operations &amp; Modules
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {snapshot.departments.length} departments · {enabledModulesCount}{" "}
              active modules.
            </p>
          </Link>

          <Link
            href="/hospital/affiliations"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#C6DFD2] hover:bg-[#FAFBF9]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#2E6B4E]" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-950">
              Affiliations &amp; Care Team
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {activeAffiliationsCount} affiliated doctors ·{" "}
              {snapshot.staff.length} care team members.
            </p>
          </Link>

          <Link
            href="/hospital/billing"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#C6DFD2] hover:bg-[#FAFBF9]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                <CreditCard className="h-4 w-4" aria-hidden="true" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#2E6B4E]" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-950">
              Billing, Plans &amp; Connect
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {commercial.activePlanName ?? "Plan pending"} ·{" "}
              {integrations.length} Connect adapters.
            </p>
          </Link>
        </div>
      </DashboardSection>
    </div>
  );
}
