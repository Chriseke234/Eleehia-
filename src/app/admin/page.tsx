import { requirePortalAccess } from "@/lib/security/portal-guard";
import { hasAdminPermission, isSuperAdmin } from "@/lib/security/rbac";
import { getAdminSnapshot } from "@/modules/administration/service";
import { getConnectIntegrations } from "@/modules/integrations/service";
import { getPlatformFinancialSummary } from "@/modules/commercial/reporting";
import { AdminWorkspace } from "@/components/admin/admin-workspace";
import { AdminGovernanceAndFinance } from "@/components/admin/admin-governance-and-finance";
import { DashboardSection } from "@/components/motion/dashboard-motion";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const actor = await requirePortalAccess("admin");

  const [snapshot, integrations, financialSummary] = await Promise.all([
    getAdminSnapshot(),
    getConnectIntegrations(),
    getPlatformFinancialSummary(actor),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          Verification &amp; Trust Desk
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Review provider credentials, platform revenue, administrator
          permissions, and safety notices.
        </p>
      </div>

      <DashboardSection delay={0.04}>
        <AdminGovernanceAndFinance
          financialSummary={financialSummary}
          canProvisionAdmins={hasAdminPermission(actor, "admin_provisioning")}
          isSuperAdminUser={isSuperAdmin(actor)}
        />
      </DashboardSection>

      <DashboardSection delay={0.09}>
        <AdminWorkspace
          initialQueue={snapshot.verificationQueue}
          aiSafetyEvents={snapshot.aiSafetyEvents}
          auditLogs={snapshot.recentAuditLogs}
          integrations={integrations}
        />
      </DashboardSection>
    </div>
  );
}
