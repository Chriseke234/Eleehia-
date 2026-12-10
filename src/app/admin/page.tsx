import { requirePortalAccess } from "@/lib/security/portal-guard";
import { hasAdminPermission, isSuperAdmin } from "@/lib/security/rbac";
import { getAdminSnapshot } from "@/modules/administration/service";
import { getConnectIntegrations } from "@/modules/integrations/service";
import { getPlatformFinancialSummary } from "@/modules/commercial/reporting";
import { AdminWorkspace } from "@/components/admin/admin-workspace";
import { DashboardSection } from "@/components/motion/dashboard-motion";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const actor = await requirePortalAccess("admin");

  const [snapshot, integrations, financialSummary] = await Promise.all([
    getAdminSnapshot(),
    getConnectIntegrations(),
    getPlatformFinancialSummary(actor),
  ]);

  const pendingVerifications = snapshot.verificationQueue.filter(
    (q) => q.status !== "verified" && q.status !== "rejected"
  ).length;

  return (
    <div className="space-y-7">
      {/* Editorial Governance Masthead */}
      <header className="space-y-5 border-b border-slate-200/90 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
            Platform Governance
          </p>
          <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
            Verification &amp; Trust Desk
          </h1>
          <p className="max-w-2xl text-pretty text-sm text-slate-600">
            Review provider credentials, oversee platform settlements and admin
            permissions, and monitor de-identified clinical safety and audit
            trails.
          </p>
        </div>

        {/* Hairline Governance Summary Ledger */}
        <dl className="grid grid-cols-2 gap-y-4 border-t border-slate-200/70 pt-4 sm:grid-cols-4 sm:gap-y-0 sm:divide-x sm:divide-slate-200/80">
          <div className="sm:pr-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Pending Reviews
            </dt>
            <dd className="tabular-nums mt-1 text-2xl font-semibold text-slate-950">
              {pendingVerifications}
            </dd>
          </div>
          <div className="sm:px-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Safety Events
            </dt>
            <dd className="tabular-nums mt-1 text-2xl font-semibold text-slate-950">
              {snapshot.aiSafetyEvents.length}
            </dd>
          </div>
          <div className="sm:px-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Audit Entries
            </dt>
            <dd className="tabular-nums mt-1 text-2xl font-semibold text-slate-950">
              {snapshot.recentAuditLogs.length}
            </dd>
          </div>
          <div className="sm:pl-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Connect Adapters
            </dt>
            <dd className="tabular-nums mt-1 text-2xl font-semibold text-slate-950">
              {integrations.length}
            </dd>
          </div>
        </dl>
      </header>

      <DashboardSection delay={0.04}>
        <AdminWorkspace
          initialQueue={snapshot.verificationQueue}
          aiSafetyEvents={snapshot.aiSafetyEvents}
          auditLogs={snapshot.recentAuditLogs}
          integrations={integrations}
          governance={{
            financialSummary,
            canProvisionAdmins: hasAdminPermission(actor, "admin_provisioning"),
            isSuperAdminUser: isSuperAdmin(actor),
          }}
        />
      </DashboardSection>
    </div>
  );
}
