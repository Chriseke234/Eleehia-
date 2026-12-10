import { CheckCircle2 } from "lucide-react";
import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getProfessionalSnapshot } from "@/modules/clinical/service";
import { listDoctorAffiliations } from "@/modules/professionals/affiliations";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { ProfessionalWorkspace } from "@/components/professional/professional-workspace";
import { DashboardSection } from "@/components/motion/dashboard-motion";

export const dynamic = "force-dynamic";

function formatNgn(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default async function DoctorDashboardPage() {
  const actor = await requirePortalAccess("professional");
  const [snapshot, affiliations] = await Promise.all([
    getProfessionalSnapshot(actor),
    listDoctorAffiliations(actor),
  ]);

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
    <div className="space-y-7">
      {/* Editorial Clinician Masthead */}
      <header className="space-y-5 border-b border-slate-200/90 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
              Clinician Desk
            </p>
            <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
              {snapshot.clinicianProfile.fullName}
            </h1>
            <p className="text-sm text-slate-600">
              {snapshot.clinicianProfile.specialty} ·{" "}
              {snapshot.clinicianProfile.institution}
            </p>
          </div>
          <Badge
            variant={
              snapshot.clinicianProfile.verificationStatus === "verified"
                ? "default"
                : "warning"
            }
            className="clinical-mono px-3 py-1"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {snapshot.clinicianProfile.licenseNumber}
          </Badge>
        </div>

        {/* Hairline Practice Summary Ledger */}
        <dl className="grid grid-cols-2 gap-y-4 border-t border-slate-200/70 pt-4 sm:grid-cols-4 sm:gap-y-0 sm:divide-x sm:divide-slate-200/80">
          <div className="sm:pr-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Consented Patients
            </dt>
            <dd className="tabular-nums mt-1 text-2xl font-semibold text-slate-950">
              {snapshot.authorisedPatients.length}
            </dd>
          </div>
          <div className="sm:px-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Signed Notes
            </dt>
            <dd className="tabular-nums mt-1 text-2xl font-semibold text-slate-950">
              {snapshot.recentConsultations.length}
            </dd>
          </div>
          <div className="sm:px-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Issued Rx
            </dt>
            <dd className="tabular-nums mt-1 text-2xl font-semibold text-slate-950">
              {snapshot.recentPrescriptions.length}
            </dd>
          </div>
          <div className="sm:pl-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Settled Earnings
            </dt>
            <dd className="clinical-mono tabular-nums mt-1 text-xl font-semibold text-slate-950">
              {formatNgn(settledEarningsNgn)}
            </dd>
          </div>
        </dl>
      </header>

      <DashboardSection delay={0.04}>
        <ProfessionalWorkspace
          patients={snapshot.authorisedPatients}
          initialPrescriptions={snapshot.recentPrescriptions}
          initialConsultations={snapshot.recentConsultations}
          initialAffiliations={affiliations}
          unsettledEarningsNgn={unsettledEarningsNgn}
          settledEarningsNgn={settledEarningsNgn}
        />
      </DashboardSection>
    </div>
  );
}
