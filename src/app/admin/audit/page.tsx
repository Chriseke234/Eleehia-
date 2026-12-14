import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getAdminSnapshot } from "@/modules/administration/service";
import { getConnectIntegrations } from "@/modules/integrations/service";
import { SafetyAndAuditCenter } from "@/components/admin/safety-and-audit-center";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  await requirePortalAccess("admin");

  const [snapshot, integrations] = await Promise.all([
    getAdminSnapshot(),
    getConnectIntegrations(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Trust &amp; Observability
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Safety, Audit &amp; Connect
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Filter clinical safety triggers, search and export metadata-only
          audit trails, and monitor Eleehia Connect health adapters.
        </p>
      </div>

      <SafetyAndAuditCenter
        initialSafetyEvents={snapshot.aiSafetyEvents}
        initialAuditLogs={snapshot.recentAuditLogs}
        integrations={integrations}
      />
    </div>
  );
}
