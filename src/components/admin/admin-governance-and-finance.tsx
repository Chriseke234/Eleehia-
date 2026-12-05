"use client";

import * as React from "react";
import {
  CheckCircle2,
  Landmark,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import type { AdminPermission } from "@/types/domain";
import type { PlatformFinancialSummary } from "@/modules/commercial/reporting";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface AdminGovernanceAndFinanceProps {
  financialSummary: PlatformFinancialSummary | null;
  canProvisionAdmins: boolean;
  isSuperAdminUser: boolean;
}

const DELEGATABLE_PERMISSIONS: Array<{ id: AdminPermission; label: string }> = [
  { id: "hospital_verification", label: "Hospital verification" },
  { id: "doctor_verification", label: "Doctor verification" },
  { id: "laboratory_verification", label: "Laboratory verification" },
  { id: "pharmacy_verification", label: "Pharmacy verification" },
  { id: "subscription_management", label: "Subscription management" },
  { id: "financial_operations", label: "Financial operations" },
  { id: "dispute_management", label: "Dispute management" },
  { id: "platform_analytics", label: "Platform analytics" },
];

function formatNgn(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Platform Financial Reporting & Two-Tier Administrator Governance UI
 * (Revision 1.1 Sections 7.6 & 8).
 */
export function AdminGovernanceAndFinance({
  financialSummary,
  canProvisionAdmins,
  isSuperAdminUser,
}: AdminGovernanceAndFinanceProps) {
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [selectedPerms, setSelectedPerms] = React.useState<AdminPermission[]>([
    "doctor_verification",
  ]);
  const [loading, setLoading] = React.useState(false);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  function togglePerm(perm: AdminPermission) {
    setSelectedPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  }

  async function handleInviteAdmin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/governance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: inviteEmail,
          targetTier: "delegated_admin",
          permissions: selectedPerms,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to send administrator invitation.");
      } else {
        setFeedback(`Authorised administrator invitation created for ${inviteEmail}.`);
        setInviteEmail("");
      }
    } catch {
      setError("Network error while creating invitation.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {financialSummary && (
        <section id="finance" aria-label="Platform financial reporting">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4E38]">
                <Landmark className="h-4 w-4" aria-hidden="true" />
                Platform Revenue &amp; Settlements
              </div>
              <CardTitle className="text-lg">
                Subscriptions and transaction commissions
              </CardTitle>
              <CardDescription>
                Hospital subscription revenue is tracked and reported separately
                from eligible transaction commissions.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-[#FAFBF9] p-3.5">
                <p className="text-xs text-slate-500">Gross Transaction Value</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-slate-950">
                  {formatNgn(financialSummary.grossTransactionValue)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {financialSummary.completedTransactionsCount} completed ·{" "}
                  {financialSummary.failedPaymentsCount} failed
                </p>
              </div>
              <div className="rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/60 p-3.5">
                <p className="text-xs text-[#1D4E38]">Commission Revenue</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-[#1D4E38]">
                  {formatNgn(financialSummary.commissionRevenue)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#1D4E38]/80">
                  Eligible care transactions
                </p>
              </div>
              <div className="rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/60 p-3.5">
                <p className="text-xs text-[#1D4E38]">Hospital Subscriptions</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-[#1D4E38]">
                  {formatNgn(financialSummary.hospitalSubscriptionRevenue)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#1D4E38]/80">
                  Outstanding:{" "}
                  {formatNgn(financialSummary.outstandingSubscriptionBalances)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#FAFBF9] p-3.5">
                <p className="text-xs text-slate-500">Provider Settlements</p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-slate-950">
                  {formatNgn(financialSummary.providerSettlementsCompleted)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Pending: {formatNgn(financialSummary.providerEarningsUnsettled)} ·
                  Disputes: {financialSummary.disputesOpenCount}
                </p>
              </div>
            </CardContent>
          </Card>
        </section>
      )}

      {canProvisionAdmins && (
        <section id="governance" aria-label="Administrator provisioning">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4E38]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {isSuperAdminUser
                  ? "Super Administrator Provisioning"
                  : "Delegated Administrator Provisioning"}
              </div>
              <CardTitle className="text-lg">
                Invite an authorised administrator
              </CardTitle>
              <CardDescription>
                Assign only the specific operational permissions needed. Admin
                accounts never receive automatic access to private patient
                clinical records.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleInviteAdmin} className="space-y-4">
                <div className="max-w-md space-y-1.5">
                  <label
                    htmlFor="invite-admin-email"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Staff work email
                  </label>
                  <Input
                    id="invite-admin-email"
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="operations@eleehia.com"
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700">
                    Scoped permissions
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {DELEGATABLE_PERMISSIONS.map((perm) => {
                      const active = selectedPerms.includes(perm.id);
                      return (
                        <button
                          key={perm.id}
                          type="button"
                          onClick={() => togglePerm(perm.id)}
                          className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                            active
                              ? "border-[#2E6B4E] bg-[#EAF3EE] text-[#1D4E38]"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {perm.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                {feedback && (
                  <div className="flex items-center gap-2 rounded-lg border border-[#C6DFD2] bg-[#EAF3EE] px-3 py-2 text-xs text-[#1D4E38]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{feedback}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  size="sm"
                  disabled={loading || selectedPerms.length === 0}
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  {loading ? "Sending invitation..." : "Send administrator invitation"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  );
}
