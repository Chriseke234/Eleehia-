import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getHospitalSnapshot } from "@/modules/hospitals/service";
import { HospitalOperationsDesk } from "@/components/hospital/hospital-operations-desk";

export const dynamic = "force-dynamic";

export default async function HospitalOperationsPage() {
  const actor = await requirePortalAccess("hospital");
  const snapshot = await getHospitalSnapshot(actor);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Departments &amp; Facility Modules
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure clinical departments, daily slot capacity, and active
          Eleehia workflow modules with live Supabase persistence.
        </p>
      </div>

      <HospitalOperationsDesk
        initialDepartments={snapshot.departments}
        initialModules={snapshot.modules}
      />
    </div>
  );
}
