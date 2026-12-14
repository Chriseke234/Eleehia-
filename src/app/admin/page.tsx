import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  Landmark,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";
import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getAdminSnapshot } from "@/modules/administration/service";
import { getConnectIntegrations } from "@/modules/integrations/service";
import { getPlatformFinancialSummary } from "@/modules/commercial/reporting";
import { formatClinicalDate } from "@/lib/utilities/format";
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

export default async function AdminDashboardPage() {
  const actor = await requirePortalAccess("admin");

  const [snapshot, integrations, financialSummary] = await Promise.all([
    getAdminSnapshot(),
    getConnectIntegrations(),
    getPlatformFinancialSummary(actor),
  ]);

  const { metrics } = snapshot;
  const topPending = snapshot.verificationQueue
    .filter((q) => q.status !== "verified" && q.status !== "rejected")
    .slice(0, 4);
  const topSafety = snapshot.aiSafetyEvents.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Executive Governance Masthead */}
      <header className="space-y-5 border-b border-slate-200/90 pb-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
              Platform Governance
            </p>
            <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
              Executive Operations Overview
            </h1>
            <p className="max-w-2xl text-pretty text-sm text-slate-600">
              Real-time platform verification health, verified healthcare
              network scale, settlements, and clinical safety oversight.
            </p>
          </div>

          <Link
            href="/admin/verifications"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#2E6B4E] px-4 text-xs font-semibold text-white transition hover:bg-[#24553E]"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Review Queue ({metrics.pendingVerifications})
          </Link>
        </div>

        {/* Live Database KPI Strip (Accurate Exact Counts) */}
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Pending Reviews
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
              {metrics.pendingVerifications}
            </dd>
          </div>
          <div className="rounded-2xl border border-[#C6DFD2] bg-[#EAF3EE]/45 p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1D4E38]">
              Verified Facilities
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#1D4E38]">
              {metrics.verifiedOrganisations}
            </dd>
          </div>
          <div className="rounded-2xl border border-[#C6DFD2] bg-[#EAF3EE]/45 p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1D4E38]">
              Verified Doctors
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#1D4E38]">
              {metrics.verifiedProfessionals}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Patients
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
              {metrics.totalPatients}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Urgent Safety Flags
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
              {metrics.urgentSafetyEvents}
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Audit Entries
            </dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
              {metrics.totalAuditLogs}
            </dd>
          </div>
        </dl>
      </header>

      {/* Clinical Privacy Boundary Banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/90 bg-amber-50/50 px-4 py-3 text-xs text-amber-950">
        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <p>
          <strong>Clinical Privacy Boundary Enforced:</strong> Platform
          administration permissions never grant automatic access to patient
          clinical records or personal health documents.
        </p>
      </div>

      {/* Priority Workstreams */}
      <DashboardSection delay={0.04}>
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Pending Verifications Preview */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                Priority Verification Queue
              </CardTitle>
              <Link
                href="/admin/verifications"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E6B4E] hover:underline"
              >
                Open Desk
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {topPending.length === 0 ? (
                <div className="px-6 py-10 text-center text-xs text-slate-500">
                  All verification applications are up to date.
                </div>
              ) : (
                topPending.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs sm:px-6"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {item.entityName}
                      </p>
                      <p className="truncate text-slate-500">
                        {item.regulatoryBody} · {item.credentialNumber} ·{" "}
                        {formatClinicalDate(item.submittedAt)}
                      </p>
                    </div>
                    <Badge variant="warning" className="shrink-0 capitalize">
                      {item.status.replace("_", " ")}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Recent Clinical Safety Triggers */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                Recent Clinical Safety Events
              </CardTitle>
              <Link
                href="/admin/audit"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2E6B4E] hover:underline"
              >
                View All
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0">
              {topSafety.length === 0 ? (
                <div className="px-6 py-10 text-center text-xs text-slate-500">
                  No safety escalations recorded.
                </div>
              ) : (
                topSafety.map((evt) => (
                  <div
                    key={evt.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs sm:px-6"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold capitalize text-slate-900">
                        {evt.triggerCategory.replace(/_/g, " ")}
                      </p>
                      <p className="truncate text-slate-500">
                        {evt.actionTaken}
                      </p>
                    </div>
                    <Badge
                      variant={
                        evt.severity === "urgent_care_escalation"
                          ? "destructive"
                          : "info"
                      }
                      className="shrink-0"
                    >
                      {evt.severity.replace(/_/g, " ")}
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
            href="/admin/providers"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#C6DFD2] hover:bg-[#FAFBF9]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                <Building2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#2E6B4E]" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-950">
              Providers &amp; Facilities Directory
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {metrics.verifiedOrganisations} verified facilities &amp;{" "}
              {metrics.verifiedProfessionals} verified clinicians.
            </p>
          </Link>

          <Link
            href="/admin/team"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#C6DFD2] hover:bg-[#FAFBF9]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                <Users className="h-4 w-4" aria-hidden="true" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#2E6B4E]" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-950">
              Admin Team &amp; Finance
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {metrics.activeAdmins} active admins ·{" "}
              {financialSummary
                ? `${formatNgn(financialSummary.grossTransactionValue)} GTV`
                : "Settlements & invites"}
            </p>
          </Link>

          <Link
            href="/admin/audit"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#C6DFD2] hover:bg-[#FAFBF9]"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                <Landmark className="h-4 w-4" aria-hidden="true" />
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#2E6B4E]" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-950">
              Safety, Audit &amp; Connect
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {metrics.totalAuditLogs} audit entries · {integrations.length}{" "}
              Connect adapters.
            </p>
          </Link>
        </div>
      </DashboardSection>
    </div>
  );
}
