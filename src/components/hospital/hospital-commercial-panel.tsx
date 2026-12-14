"use client";

import * as React from "react";
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  Network,
  RefreshCw,
  Stethoscope,
  Wallet,
} from "lucide-react";
import type { HospitalPlanOption } from "@/modules/hospitals/service";
import type { ConnectIntegrationItem } from "@/modules/integrations/service";
import { cn, formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type { HospitalPlanOption };

interface HospitalCommercialPanelProps {
  activePlanName: string | null;
  subscriptionStatus: string | null;
  availablePlans: HospitalPlanOption[];
  unsettledSettlementsNgn: number;
  completedSettlementsNgn: number;
  activeAffiliatedDoctorsCount: number;
  integrations?: ConnectIntegrationItem[];
}

function formatNgn(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Hospital Commercial, Settlements & Eleehia Connect Panel.
 * Tracks institutional subscriptions separately from per-visit settlements.
 */
export function HospitalCommercialPanel({
  activePlanName,
  subscriptionStatus,
  availablePlans,
  unsettledSettlementsNgn,
  completedSettlementsNgn,
  activeAffiliatedDoctorsCount,
  integrations = [],
}: HospitalCommercialPanelProps) {
  const [syncingId, setSyncingId] = React.useState<string | null>(null);
  const [syncMessage, setSyncMessage] = React.useState<string | null>(null);

  async function triggerSync(integrationId: string, capability: string) {
    setSyncingId(integrationId);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/integrations/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ integrationId, capability }),
      });
      const data = await res.json();
      setSyncMessage(res.ok ? data.message : data.error || "Sync failed.");
    } catch {
      setSyncMessage("Network error while running integration sync.");
    } finally {
      setSyncingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section
        aria-label="Hospital settlements summary"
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

      <section aria-label="Hospital subscription and billing">
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4E38]">
                <CreditCard className="h-4 w-4" aria-hidden="true" />
                Hospital Subscription
              </div>
              <Badge
                variant={subscriptionStatus === "active" ? "default" : "warning"}
              >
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
            {availablePlans.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-[#FAFBF9] px-6 py-8 text-center text-xs text-slate-500">
                No institutional subscription plans have been published yet.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {availablePlans.map((plan) => {
                  const isCurrent =
                    activePlanName !== null &&
                    plan.name.toLowerCase() === activePlanName.toLowerCase();
                  return (
                    <div
                      key={plan.code}
                      className={cn(
                        "flex flex-col justify-between rounded-2xl border p-4",
                        isCurrent
                          ? "border-[#2E6B4E] bg-[#EAF3EE]/45"
                          : "border-slate-200/90 bg-[#FAFBF9]"
                      )}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900">
                            {plan.name}
                          </p>
                          {isCurrent ? (
                            <Badge variant="default">Current Plan</Badge>
                          ) : (
                            <Building2
                              className="h-4 w-4 text-slate-400"
                              aria-hidden="true"
                            />
                          )}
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
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Eleehia Connect Integration Health */}
      <section aria-label="Connected clinic systems">
        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-base">
              <Network className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
              Eleehia Connect — External Clinic Systems
            </CardTitle>
            <CardDescription>
              Optional protocol adapters for existing EHR, lab, or pharmacy
              software
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {syncMessage && (
              <div className="px-5 py-3 sm:px-6">
                <p className="rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/60 px-3 py-2 text-xs font-medium text-[#1D4E38]">
                  {syncMessage}
                </p>
              </div>
            )}
            {integrations.length === 0 ? (
              <div className="px-6 py-10 text-center text-xs text-slate-500">
                No external clinic adapters connected. Eleehia&apos;s native
                departments and modules work without external hospital software.
              </div>
            ) : (
              integrations.map((conn) => {
                const isSyncing = syncingId === conn.id;
                return (
                  <div
                    key={conn.id}
                    className="flex flex-col justify-between gap-3 px-5 py-4 text-xs sm:flex-row sm:items-center sm:px-6"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-950">
                        {conn.organisationName} — {conn.systemName}
                      </p>
                      <p className="text-slate-500">
                        Protocol:{" "}
                        <span className="clinical-mono font-medium text-slate-700">
                          {conn.protocol.toUpperCase()}
                        </span>{" "}
                        · Last sync {formatClinicalDate(conn.lastSyncedAt, true)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isSyncing}
                      onClick={() => void triggerSync(conn.id, "appointments")}
                    >
                      {isSyncing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {isSyncing ? "Syncing..." : "Run Sync"}
                    </Button>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
