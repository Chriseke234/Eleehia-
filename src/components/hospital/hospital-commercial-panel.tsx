import {
  Building2,
  CheckCircle2,
  CreditCard,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface HospitalPlanOption {
  code: string;
  name: string;
  billingInterval: string;
  priceAmount: number;
  currency: string;
  description: string | null;
}

interface HospitalCommercialPanelProps {
  activePlanName: string | null;
  subscriptionStatus: string | null;
  availablePlans: HospitalPlanOption[];
  unsettledSettlementsNgn: number;
  completedSettlementsNgn: number;
  activeAffiliatedDoctorsCount: number;
}

function formatNgn(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Isolated Hospital Commercial & Doctor Affiliation Panel (Revision 1.1 Section 2.3 & 7).
 * Tracks institutional subscriptions separately from transaction settlements.
 */
export function HospitalCommercialPanel({
  activePlanName,
  subscriptionStatus,
  availablePlans,
  unsettledSettlementsNgn,
  completedSettlementsNgn,
  activeAffiliatedDoctorsCount,
}: HospitalCommercialPanelProps) {
  return (
    <div className="space-y-6">
      <section
        id="affiliations"
        aria-label="Hospital doctor affiliations"
        className="grid gap-4 sm:grid-cols-3"
      >
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <Stethoscope className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
              Affiliated Doctors
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {activeAffiliatedDoctorsCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Active hospital-doctor affiliations approved by both parties.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <Wallet className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
              Pending Settlements
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatNgn(unsettledSettlementsNgn)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Net earnings awaiting payout settlement from completed patient visits.
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-1.5 text-xs">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
              Settled Payouts
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums text-[#1D4E38]">
              {formatNgn(completedSettlementsNgn)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            Total settled consultation and hospital service revenue.
          </CardContent>
        </Card>
      </section>

      <section id="commercial" aria-label="Hospital subscription and billing">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4E38]">
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                Hospital Subscription
              </div>
              <Badge variant={subscriptionStatus === "active" ? "default" : "warning"}>
                {activePlanName
                  ? `${activePlanName} · ${subscriptionStatus ?? "active"}`
                  : "Plan selection pending"}
              </Badge>
            </div>
            <CardTitle className="text-lg">
              Institutional software plans
            </CardTitle>
            <CardDescription>
              Hospital subscriptions are billed separately from per-transaction
              service commissions and unlock staff, department, and module
              allowances.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              {availablePlans.map((plan) => (
                <div
                  key={plan.code}
                  className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-[#FAFBF9] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm text-slate-900">
                        {plan.name}
                      </p>
                      <Building2 className="h-4 w-4 text-slate-400" aria-hidden="true" />
                    </div>
                    <p className="mt-2 text-xl font-semibold tabular-nums text-slate-950">
                      {formatNgn(plan.priceAmount)}
                      <span className="text-xs font-normal text-slate-500">
                        /{plan.billingInterval === "annual" ? "year" : "month"}
                      </span>
                    </p>
                    {plan.description && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {plan.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
