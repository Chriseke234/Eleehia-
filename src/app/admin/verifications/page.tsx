import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getAdminSnapshot } from "@/modules/administration/service";
import { VerificationDesk } from "@/components/admin/verification-desk";

export const dynamic = "force-dynamic";

export default async function AdminVerificationsPage() {
  await requirePortalAccess("admin");
  const snapshot = await getAdminSnapshot();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Credentialing
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Verification Desk
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Inspect submitted facility and clinician credentials, record review
          notes, and persist live verification decisions to Supabase.
        </p>
      </div>

      <VerificationDesk initialQueue={snapshot.verificationQueue} />
    </div>
  );
}
