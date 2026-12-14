import { requirePortalAccess } from "@/lib/security/portal-guard";
import { listDoctorAffiliations } from "@/modules/professionals/affiliations";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DoctorPracticeAndAffiliations } from "@/components/professional/doctor-practice-and-affiliations";

export const dynamic = "force-dynamic";

export default async function DoctorPracticePage() {
  const actor = await requirePortalAccess("professional");
  const affiliations = await listDoctorAffiliations(actor);

  let unsettledEarningsNgn = 0;
  let settledEarningsNgn = 0;
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { data: earnings } = await supabase
      .from("provider_earnings")
      .select("net_earning_amount, availability_status");
    for (const row of earnings ?? []) {
      const amount = Number(row.net_earning_amount ?? 0);
      if (row.availability_status === "settled") {
        settledEarningsNgn += amount;
      } else if (
        row.availability_status === "unsettled" ||
        row.availability_status === "available_for_settlement"
      ) {
        unsettledEarningsNgn += amount;
      }
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Practice Management
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Practice, Affiliations &amp; Earnings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure your independent practice settings, manage hospital
          affiliations, and track consultation payouts.
        </p>
      </div>

      <DoctorPracticeAndAffiliations
        initialAffiliations={affiliations}
        unsettledEarningsNgn={unsettledEarningsNgn}
        settledEarningsNgn={settledEarningsNgn}
      />
    </div>
  );
}
