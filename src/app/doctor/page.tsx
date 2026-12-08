import { CheckCircle2 } from "lucide-react";
import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getProfessionalSnapshot } from "@/modules/clinical/service";
import { listDoctorAffiliations } from "@/modules/professionals/affiliations";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { ProfessionalWorkspace } from "@/components/professional/professional-workspace";
import { DoctorPracticeAndAffiliations } from "@/components/professional/doctor-practice-and-affiliations";
import { DashboardSection } from "@/components/motion/dashboard-motion";

export const dynamic = "force-dynamic";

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
            {snapshot.clinicianProfile.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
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
          className="px-3 py-1"
        >
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          {snapshot.clinicianProfile.licenseNumber}
        </Badge>
      </div>

      <DashboardSection delay={0.04}>
        <ProfessionalWorkspace
          patients={snapshot.authorisedPatients}
          initialPrescriptions={snapshot.recentPrescriptions}
          initialConsultations={snapshot.recentConsultations}
        />
      </DashboardSection>

      <DashboardSection delay={0.09}>
        <DoctorPracticeAndAffiliations
          initialAffiliations={affiliations}
          unsettledEarningsNgn={unsettledEarningsNgn}
          settledEarningsNgn={settledEarningsNgn}
        />
      </DashboardSection>
    </div>
  );
}
