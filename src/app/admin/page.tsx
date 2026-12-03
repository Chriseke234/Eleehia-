import { redirect } from "next/navigation";
import { getCurrentActor } from "@/modules/identity/service";
import { getAdminSnapshot } from "@/modules/administration/service";
import { getConnectIntegrations } from "@/modules/integrations/service";
import { AdminWorkspace } from "@/components/admin/admin-workspace";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const [snapshot, integrations] = await Promise.all([
    getAdminSnapshot(),
    getConnectIntegrations(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          Verification &amp; Trust Desk
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Review provider credentials, safety notices, and recent activity.
        </p>
      </div>

      <AdminWorkspace
        initialQueue={snapshot.verificationQueue}
        aiSafetyEvents={snapshot.aiSafetyEvents}
        auditLogs={snapshot.recentAuditLogs}
        integrations={integrations}
      />
    </div>
  );
}
