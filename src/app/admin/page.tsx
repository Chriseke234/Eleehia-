import { getAdminSnapshot } from "@/modules/administration/service";
import { getConnectIntegrations } from "@/modules/integrations/service";
import { AdminWorkspace } from "@/components/admin/admin-workspace";
import { AnalyticsOverviewCard } from "@/components/shared/analytics-overview";

export default function AdminDashboardPage() {
  const snapshot = getAdminSnapshot();
  const integrations = getConnectIntegrations();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Eleehia Platform Governance
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Institutional &amp; professional verification, Eleehia AI safety
          monitoring, Eleehia Connect health, and platform audit oversight.
        </p>
      </div>

      <AnalyticsOverviewCard
        title="Platform Health & Governance Analytics"
        description="De-identified operational KPIs across verification, Eleehia AI safety, and Eleehia Connect."
        metrics={[
          { label: "Credential Verification Completed Within 48h SLA", value: 92, unit: "%", percent: 92 },
          { label: "Eleehia AI Safety Guardrail Coverage", value: 100, unit: "%", percent: 100 },
          { label: "Eleehia Connect Sync Success Rate", value: 99, unit: "%", percent: 99 },
          { label: "Privileged Accounts with MFA Enabled", value: 86, unit: "%", percent: 86 },
        ]}
      />

      <AdminWorkspace
        initialQueue={snapshot.verificationQueue}
        aiSafetyEvents={snapshot.aiSafetyEvents}
        auditLogs={snapshot.recentAuditLogs}
        integrations={integrations}
      />
    </div>
  );
}
