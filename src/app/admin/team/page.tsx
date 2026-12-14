import { requirePortalAccess } from "@/lib/security/portal-guard";
import { hasAdminPermission, isSuperAdmin } from "@/lib/security/rbac";
import { getAdminTeamData } from "@/modules/administration/service";
import { getPlatformFinancialSummary } from "@/modules/commercial/reporting";
import { AdminGovernanceAndFinance } from "@/components/admin/admin-governance-and-finance";

export const dynamic = "force-dynamic";

export default async function AdminTeamAndFinancePage() {
  const actor = await requirePortalAccess("admin");

  const [team, financialSummary] = await Promise.all([
    getAdminTeamData(),
    getPlatformFinancialSummary(actor),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Governance &amp; Commercial
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Admin Team &amp; Finance
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Monitor platform revenue and settlements, inspect active
          administrators, and manage scoped staff invitations.
        </p>
      </div>

      <AdminGovernanceAndFinance
        financialSummary={financialSummary}
        canProvisionAdmins={hasAdminPermission(actor, "admin_provisioning")}
        isSuperAdminUser={isSuperAdmin(actor)}
        initialAdmins={team.admins}
        initialInvitations={team.invitations}
      />
    </div>
  );
}
