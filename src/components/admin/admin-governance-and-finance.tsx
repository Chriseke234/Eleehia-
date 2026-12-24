"use client";

import * as React from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Landmark,
  Loader2,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import type { AdminPermission } from "@/types/domain";
import type { PlatformFinancialSummary } from "@/modules/commercial/reporting";
import type {
  AdminInvitationRecord,
  AdminTeamMember,
} from "@/modules/administration/service";
import { formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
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
  initialAdmins?: AdminTeamMember[];
  initialInvitations?: AdminInvitationRecord[];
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
 * with live active admin roster, pending invitation revocation, and scoped invites.
 */
export function AdminGovernanceAndFinance({
  financialSummary,
  canProvisionAdmins,
  isSuperAdminUser,
  initialAdmins = [],
  initialInvitations = [],
}: AdminGovernanceAndFinanceProps) {
  const [invitations, setInvitations] =
    React.useState<AdminInvitationRecord[]>(initialInvitations);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [selectedPerms, setSelectedPerms] = React.useState<AdminPermission[]>([
    "doctor_verification",
  ]);
  const [loading, setLoading] = React.useState(false);
  const [revokingId, setRevokingId] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [lastInviteLink, setLastInviteLink] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function copyInviteLink(tag: string, path = "/invite/accept") {
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedId(tag);
      window.setTimeout(() => {
        setCopiedId((current) => (current === tag ? null : current));
      }, 2000);
    } catch {
      // Clipboard API fallback ignored safely
    }
  }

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
        const now = new Date().toISOString();
        setInvitations((prev) => [
          {
            id: String(data.invitationId ?? `inv-${Date.now()}`),
            email: inviteEmail,
            targetTier: "delegated_admin",
            permissions: [...selectedPerms],
            status: "pending",
            expiresAt: data.expiresAt ?? now,
            createdAt: now,
          },
          ...prev,
        ]);
        const invitePath = String(data.invitePath ?? "/invite/accept");
        setLastInviteLink(invitePath);
        setFeedback(
          data.emailSent
            ? `Invitation created and email sent to ${inviteEmail}. You can also copy the activation link below.`
            : `Invitation created for ${inviteEmail}. Copy the activation link below and share it with them to sign in and activate admin access.`
        );
        setInviteEmail("");
      }
    } catch {
      setError("Network error while creating invitation.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRevokeInvitation(inv: AdminInvitationRecord) {
    setError(null);
    setFeedback(null);
    setRevokingId(inv.id);

    try {
      const res = await fetch(`/api/admin/governance/${inv.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to revoke invitation.");
        return;
      }
      setInvitations((prev) =>
        prev.map((item) =>
          item.id === inv.id ? { ...item, status: "revoked" } : item
        )
      );
      setFeedback(`Revoked administrator invitation for ${inv.email}.`);
    } catch {
      setError("Network error while revoking invitation.");
    } finally {
      setRevokingId(null);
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
                  Pending: {formatNgn(financialSummary.providerEarningsUnsettled)}{" "}
                  · Disputes: {financialSummary.disputesOpenCount}
                </p>
              </div>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Active Platform Administrators Roster */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
            Active Platform Administrators ({initialAdmins.length})
          </CardTitle>
          <CardDescription>
            Authorised staff with platform governance or verification access.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {initialAdmins.length === 0 ? (
            <div className="px-6 py-8 text-center text-xs text-slate-500">
              No administrator accounts found.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {initialAdmins.map((admin) => (
                <div
                  key={admin.userId}
                  className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-950">
                        {admin.fullName}
                      </p>
                      {admin.roles.map((r) => (
                        <Badge
                          key={r}
                          variant={r === "super_admin" ? "default" : "secondary"}
                          className="capitalize"
                        >
                          {r.replace(/_/g, " ")}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500">
                      {admin.email} ·{" "}
                      {admin.roles.includes("super_admin")
                        ? "Full governance authority"
                        : admin.permissions.length > 0
                          ? `${admin.permissions.length} scoped permissions`
                          : "Standard verification access"}
                    </p>
                  </div>
                  <Badge
                    variant={
                      admin.accountStatus === "active" ? "default" : "destructive"
                    }
                    className="w-fit capitalize"
                  >
                    {admin.accountStatus}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pending & Recent Invitations */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <Mail className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
            Administrator Invitations ({invitations.length})
          </CardTitle>
          <CardDescription>
            Track pending staff invitations and revoke unused links anytime.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {invitations.length === 0 ? (
            <div className="px-6 py-8 text-center text-xs text-slate-500">
              No administrator invitations have been sent yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {inv.email}
                      </p>
                      <Badge variant="secondary" className="capitalize">
                        {inv.targetTier.replace("_", " ")}
                      </Badge>
                      <Badge
                        variant={
                          inv.status === "accepted"
                            ? "default"
                            : inv.status === "pending"
                              ? "warning"
                              : "destructive"
                        }
                        className="capitalize"
                      >
                        {inv.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      {inv.permissions.length} permissions · Sent{" "}
                      {formatClinicalDate(inv.createdAt)} · Expires{" "}
                      {formatClinicalDate(inv.expiresAt)}
                    </p>
                  </div>

                  {inv.status === "pending" && canProvisionAdmins && (
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void copyInviteLink(inv.id)}
                      >
                        {copiedId === inv.id ? (
                          <Check className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {copiedId === inv.id ? "Copied" : "Copy Link"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={revokingId === inv.id}
                        onClick={() => void handleRevokeInvitation(inv)}
                      >
                        {revokingId === inv.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        Revoke
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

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
                          className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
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
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                {feedback && (
                  <div className="flex flex-col gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE] px-3.5 py-2.5 text-xs text-[#1D4E38] sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{feedback}</span>
                    </div>
                    {lastInviteLink && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-8 shrink-0 bg-white"
                        onClick={() => void copyInviteLink("latest", lastInviteLink)}
                      >
                        {copiedId === "latest" ? (
                          <Check className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {copiedId === "latest" ? "Copied link" : "Copy invite link"}
                      </Button>
                    )}
                  </div>
                )}

                <Button
                  type="submit"
                  size="sm"
                  disabled={loading || selectedPerms.length === 0}
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  {loading
                    ? "Sending invitation..."
                    : "Send administrator invitation"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  );
}
