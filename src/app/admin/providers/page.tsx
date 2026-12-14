import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getAdminDirectoryData } from "@/modules/administration/service";
import { ProvidersDirectory } from "@/components/admin/providers-directory";

export const dynamic = "force-dynamic";

export default async function AdminProvidersPage() {
  await requirePortalAccess("admin");
  const directory = await getAdminDirectoryData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Providers &amp; Facilities
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Browse every registered hospital, clinic, laboratory, pharmacy, and
          clinician, and manage their live verification status.
        </p>
      </div>

      <ProvidersDirectory
        initialOrganisations={directory.organisations}
        initialProfessionals={directory.professionals}
      />
    </div>
  );
}
