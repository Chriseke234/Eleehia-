import { CheckCircle2 } from "lucide-react";
import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getHospitalSnapshot } from "@/modules/hospitals/service";
import { getConnectIntegrations } from "@/modules/integrations/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { HospitalWorkspace } from "@/components/hospital/hospital-workspace";
import type { HospitalPlanOption } from "@/components/hospital/hospital-commercial-panel";
import { DashboardSection } from "@/components/motion/dashboard-motion";

export const dynamic = "force-dynamic";

export default async function HospitalDashboardPage() {
  const actor = await requirePortalAccess("hospital");

  const [snapshot, integrations] = await Promise.all([
    getHospitalSnapshot(actor),
    getConnectIntegrations(),
  ]);

  let availablePlans: HospitalPlanOption[] = [];
  let activePlanName: string | null = null;
  let subscriptionStatus: string | null = null;
  let unsettledSettlementsNgn = 0;
  let completedSettlementsNgn = 0;
  let activeAffiliatedDoctorsCount = 0;

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const [{ data: plans }, { data: subs }, { data: earnings }, { data: affs }] =
      await Promise.all([
        supabase
          .from("subscription_plans")
          .select("code, name, billing_interval, price_amount, currency, description")
          .eq("is_active", true)
          .order("price_amount", { ascending: true }),
        supabase
          .from("organisation_subscriptions")
          .select("status, subscription_plans(name)")
          .limit(1),
        supabase
          .from("provider_earnings")
          .select("net_earning_amount, availability_status"),
        supabase
          .from("professional_affiliation_requests")
          .select("id")
          .eq("status", "active"),
      ]);

    availablePlans = (plans ?? []).map((p) => ({
      code: p.code as string,
      name: p.name as string,
      billingInterval: p.billing_interval as string,
      priceAmount: Number(p.price_amount ?? 0),
      currency: (p.currency as string) ?? "NGN",
      description: (p.description as string | null) ?? null,
    }));

    const firstSub = subs?.[0];
    if (firstSub) {
      subscriptionStatus = firstSub.status as string;
      const planRel = firstSub.subscription_plans as
        | { name?: string }
        | Array<{ name?: string }>
        | null;
      activePlanName = Array.isArray(planRel)
        ? planRel[0]?.name ?? null
        : planRel?.name ?? null;
    }

    for (const row of earnings ?? []) {
      const amount = Number(row.net_earning_amount ?? 0);
      if (row.availability_status === "settled") {
        completedSettlementsNgn += amount;
      } else if (
        row.availability_status === "unsettled" ||
        row.availability_status === "available_for_settlement"
      ) {
        unsettledSettlementsNgn += amount;
      }
    }

    activeAffiliatedDoctorsCount = affs?.length ?? 0;
  }

  const totalDailyCapacity = snapshot.departments.reduce(
    (sum, d) => sum + d.dailyCapacity,
    0
  );

  return (
    <div className="space-y-7">
      {/* Editorial Facility Masthead */}
      <header className="space-y-5 border-b border-slate-200/90 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
              Facility Operations
            </p>
            <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
              {snapshot.hospitalProfile.name}
            </h1>
            <p className="text-sm text-slate-600">
              {snapshot.hospitalProfile.tier} · {snapshot.hospitalProfile.city}
            </p>
          </div>
          <Badge
            variant={
              snapshot.hospitalProfile.verificationStatus === "verified"
                ? "default"
                : "warning"
            }
            className="clinical-mono px-3 py-1"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {snapshot.hospitalProfile.registrationNumber}
          </Badge>
        </div>

        {/* Hairline Operations Summary Ledger */}
        <dl className="grid grid-cols-2 gap-y-4 border-t border-slate-200/70 pt-4 sm:grid-cols-4 sm:gap-y-0 sm:divide-x sm:divide-slate-200/80">
          <div className="sm:pr-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Departments
            </dt>
            <dd className="tabular-nums mt-1 text-2xl font-semibold text-slate-950">
              {snapshot.departments.length}
            </dd>
          </div>
          <div className="sm:px-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Daily Slots
            </dt>
            <dd className="tabular-nums mt-1 text-2xl font-semibold text-slate-950">
              {totalDailyCapacity}
            </dd>
          </div>
          <div className="sm:px-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Clinical Staff
            </dt>
            <dd className="tabular-nums mt-1 text-2xl font-semibold text-slate-950">
              {snapshot.staff.length}
            </dd>
          </div>
          <div className="sm:pl-6">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
              Affiliated Doctors
            </dt>
            <dd className="tabular-nums mt-1 text-2xl font-semibold text-slate-950">
              {activeAffiliatedDoctorsCount}
            </dd>
          </div>
        </dl>
      </header>

      <DashboardSection delay={0.04}>
        <HospitalWorkspace
          initialDepartments={snapshot.departments}
          staff={snapshot.staff}
          initialModules={snapshot.modules}
          integrations={integrations}
          commercial={{
            activePlanName,
            subscriptionStatus,
            availablePlans,
            unsettledSettlementsNgn,
            completedSettlementsNgn,
            activeAffiliatedDoctorsCount,
          }}
        />
      </DashboardSection>
    </div>
  );
}
