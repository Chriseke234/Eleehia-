"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Landmark,
  Loader2,
  Mail,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type { AdminPermission } from "@/types/domain";
import type { PlatformFinancialSummary } from "@/modules/commercial/reporting";
import type {
  AdminInvitationRecord,
  AdminTeamMember,
} from "@/modules/administration/service";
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
import { Input } from "@/components/ui/input";

interface AdminGovernanceAndFinanceProps {
  financialSummary: PlatformFinancialSummary | null;
  canProvisionAdmins: boolean;
  isSuperAdminUser: boolean;
  initialAdmins?: AdminTeamMember[];
  initialInvitations?: AdminInvitationRecord[];
}

type WorkspaceTab = "invitations" | "team" | "finance";
type InvitationFilter = "all" | "pending" | "accepted" | "revoked";

const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;
const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

const DELEGATABLE_PERMISSIONS: Array<{
  id: AdminPermission;
  label: string;
  description: string;
}> = [
  {
    id: "doctor_verification",
    label: "Doctor verification",
    description: "Approve or reject practitioner licences",
  },
  {
    id: "hospital_verification",
    label: "Hospital verification",
    description: "Review hospital & clinic accreditations",
  },
  {
    id: "laboratory_verification",
    label: "Lab verification",
    description: "Verify diagnostic laboratory credentials",
  },
  {
    id: "pharmacy_verification",
    label: "Pharmacy verification",
    description: "Verify PCN pharmacy registrations",
  },
  {
    id: "subscription_management",
    label: "Subscriptions",
    description: "Manage institutional billing plans",
  },
  {
    id: "financial_operations",
    label: "Financial ops",
    description: "Inspect settlements & revenue ledgers",
  },
  {
    id: "dispute_management",
    label: "Disputes",
    description: "Resolve billing & provider disputes",
  },
  {
    id: "platform_analytics",
    label: "Analytics",
    description: "View aggregated platform metrics",
  },
];

const PERMISSION_LABEL_MAP: Record<string, string> = Object.fromEntries(
  DELEGATABLE_PERMISSIONS.map((p) => [p.id, p.label])
);

const ROLE_PRESETS: Array<{
  id: string;
  label: string;
  summary: string;
  permissions: AdminPermission[];
}> = [
  {
    id: "verification",
    label: "Verification Officer",
    summary: "Doctors, hospitals, labs & pharmacies",
    permissions: [
      "doctor_verification",
      "hospital_verification",
      "laboratory_verification",
      "pharmacy_verification",
    ],
  },
  {
    id: "finance",
    label: "Finance & Billing",
    summary: "Subscriptions, settlements & disputes",
    permissions: [
      "subscription_management",
      "financial_operations",
      "dispute_management",
      "platform_analytics",
    ],
  },
  {
    id: "operations",
    label: "Full Operations",
    summary: "All verification & commercial controls",
    permissions: DELEGATABLE_PERMISSIONS.map((p) => p.id),
  },
];

const EXPIRY_OPTIONS = [
  { hours: 24, label: "24 hours" },
  { hours: 48, label: "48 hours" },
  { hours: 168, label: "7 days" },
] as const;

function formatNgn(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Upgraded Admin Team, Invitations & Finance Console:
 * - Clean top summary strip + prominent "Invite Administrator" CTA.
 * - Tabbed workspace (Invitations, Active Team, Finance & Settlements) with spring pill.
 * - Slide-over Invite Drawer with 1-click role presets, expiry selector, and scoped permissions.
 * - Status filter tabs, permission chips, and 1-click Copy Invite Link on every pending invite.
 */
export function AdminGovernanceAndFinance({
  financialSummary,
  canProvisionAdmins,
  isSuperAdminUser,
  initialAdmins = [],
  initialInvitations = [],
}: AdminGovernanceAndFinanceProps) {
  const [activeTab, setActiveTab] = React.useState<WorkspaceTab>("invitations");
  const [statusFilter, setStatusFilter] = React.useState<InvitationFilter>("all");
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const [invitations, setInvitations] =
    React.useState<AdminInvitationRecord[]>(initialInvitations);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [selectedPerms, setSelectedPerms] = React.useState<AdminPermission[]>([
    "doctor_verification",
    "hospital_verification",
    "laboratory_verification",
    "pharmacy_verification",
  ]);
  const [expiresInHours, setExpiresInHours] = React.useState<number>(48);

  const [loading, setLoading] = React.useState(false);
  const [revokingId, setRevokingId] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [lastInvite, setLastInvite] = React.useState<{
    email: string;
    invitePath: string;
    emailSent: boolean;
  } | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Close drawer on Escape key
  React.useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const pendingCount = invitations.filter((i) => i.status === "pending").length;
  const acceptedCount = invitations.filter((i) => i.status === "accepted").length;
  const revokedCount = invitations.filter(
    (i) => i.status === "revoked" || i.status === "expired"
  ).length;

  const filteredInvitations = React.useMemo(() => {
    if (statusFilter === "all") return invitations;
    if (statusFilter === "revoked") {
      return invitations.filter(
        (i) => i.status === "revoked" || i.status === "expired"
      );
    }
    return invitations.filter((i) => i.status === statusFilter);
  }, [invitations, statusFilter]);

  function togglePerm(perm: AdminPermission) {
    setSelectedPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  }

  function applyPreset(perms: AdminPermission[]) {
    setSelectedPerms([...perms]);
  }

  function isPresetActive(perms: AdminPermission[]): boolean {
    if (perms.length !== selectedPerms.length) return false;
    return perms.every((p) => selectedPerms.includes(p));
  }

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
      // Clipboard unavailable in restricted contexts
    }
  }

  async function handleInviteAdmin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const normalizedEmail = inviteEmail.trim().toLowerCase();
      const res = await fetch("/api/admin/governance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalizedEmail,
          targetTier: "delegated_admin",
          permissions: selectedPerms,
          expiresInHours,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to send administrator invitation.");
      } else {
        const now = new Date().toISOString();
        const invitePath = String(data.invitePath ?? "/invite/accept");
        setInvitations((prev) => [
          {
            id: String(data.invitationId ?? `inv-${Date.now()}`),
            email: normalizedEmail,
            targetTier: "delegated_admin",
            permissions: [...selectedPerms],
            status: "pending",
            expiresAt: data.expiresAt ?? now,
            createdAt: now,
          },
          ...prev,
        ]);
        setLastInvite({
          email: normalizedEmail,
          invitePath,
          emailSent: Boolean(data.emailSent),
        });
        setInviteEmail("");
        setActiveTab("invitations");
        setStatusFilter("all");
        setDrawerOpen(false);
      }
    } catch {
      setError("Network error while creating invitation.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRevokeInvitation(inv: AdminInvitationRecord) {
    setError(null);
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
    } catch {
      setError("Network error while revoking invitation.");
    } finally {
      setRevokingId(null);
    }
  }

  const tabs: Array<{ id: WorkspaceTab; label: string; count?: number }> = [
    { id: "invitations", label: "Invitations", count: pendingCount },
    { id: "team", label: "Active Team", count: initialAdmins.length },
    ...(financialSummary
      ? [{ id: "finance" as const, label: "Finance & Settlements" }]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Top Action Bar & Tab Switcher */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="Admin team sections"
          className="inline-flex w-fit items-center gap-1 rounded-xl border border-slate-200/80 bg-[#F4F6F3] p-1"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors duration-150 cursor-pointer",
                  active
                    ? "text-slate-950"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="admin-team-active-tab"
                    transition={{
                      type: "spring",
                      stiffness: 460,
                      damping: 36,
                      mass: 0.8,
                    }}
                    className="absolute inset-0 rounded-lg bg-white shadow-xs ring-1 ring-slate-950/[0.04]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                {typeof tab.count === "number" && (
                  <span
                    className={cn(
                      "relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                      active
                        ? "bg-[#EAF3EE] text-[#1D4E38]"
                        : "bg-slate-200/70 text-slate-600"
                    )}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {canProvisionAdmins && (
          <Button
            type="button"
            onClick={() => {
              setError(null);
              setDrawerOpen(true);
            }}
            className="h-10 rounded-xl px-4 text-xs font-semibold shadow-xs"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Invite Administrator
          </Button>
        )}
      </div>

      {/* Latest Invite Confirmation Banner with One-Click Copy */}
      <AnimatePresence>
        {lastInvite && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: EASE_OUT_STRONG }}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-[#C6DFD2] bg-[#EAF3EE]/70 p-4 text-xs text-[#1D4E38] sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#2E6B4E]"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="font-semibold text-[#112A1F]">
                  Invitation ready for {lastInvite.email}
                </p>
                <p className="text-[#1D4E38]/90">
                  {lastInvite.emailSent
                    ? "An invite email was dispatched. You can also copy and share the activation link directly."
                    : "Copy the activation link below and send it to your teammate so they can sign in and activate admin access."}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 bg-white"
                onClick={() =>
                  void copyInviteLink("latest", lastInvite.invitePath)
                }
              >
                {copiedId === "latest" ? (
                  <Check
                    className="h-3.5 w-3.5 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copiedId === "latest" ? "Copied link" : "Copy invite link"}
              </Button>
              <button
                type="button"
                onClick={() => setLastInvite(null)}
                aria-label="Dismiss notification"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#1D4E38]/70 transition hover:bg-white/60 hover:text-[#112A1F] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {error && !drawerOpen && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* TAB 1: INVITATIONS */}
      {activeTab === "invitations" && (
        <Card>
          <CardHeader className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <Mail className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                Administrator Invitations
              </CardTitle>
              <CardDescription>
                Copy activation links, inspect scoped permissions, or revoke
                unused invitations.
              </CardDescription>
            </div>

            {/* Status Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: `All (${invitations.length})` },
                  { id: "pending", label: `Pending (${pendingCount})` },
                  { id: "accepted", label: `Accepted (${acceptedCount})` },
                  { id: "revoked", label: `Revoked (${revokedCount})` },
                ] as const
              ).map((f) => {
                const active = statusFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={cn(
                      "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "bg-[#112A1F] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
                    )}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {filteredInvitations.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF3EE] text-[#2E6B4E]">
                  <Mail className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900">
                    {statusFilter === "all"
                      ? "No administrator invitations yet"
                      : `No ${statusFilter} invitations`}
                  </p>
                  <p className="max-w-sm text-xs text-slate-500">
                    Invite verification officers or finance staff with scoped
                    permissions that never expose private patient records.
                  </p>
                </div>
                {canProvisionAdmins && statusFilter === "all" && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setDrawerOpen(true)}
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Send First Invitation
                  </Button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredInvitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#FAFBF9]/80 sm:flex-row sm:items-start sm:px-6"
                  >
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-950">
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

                      {/* Scoped Permission Chips */}
                      {inv.permissions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {inv.permissions.map((perm) => (
                            <span
                              key={perm}
                              className="inline-flex items-center rounded-md border border-slate-200/80 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600"
                            >
                              {PERMISSION_LABEL_MAP[perm] ??
                                perm.replace(/_/g, " ")}
                            </span>
                          ))}
                        </div>
                      )}

                      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                        <span>Sent {formatClinicalDate(inv.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          Expires {formatClinicalDate(inv.expiresAt)}
                        </span>
                      </p>
                    </div>

                    {inv.status === "pending" && canProvisionAdmins && (
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void copyInviteLink(inv.id)}
                        >
                          {copiedId === inv.id ? (
                            <Check
                              className="h-3.5 w-3.5 text-[#2E6B4E]"
                              aria-hidden="true"
                            />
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
                          className="hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                        >
                          {revokingId === inv.id ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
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
      )}

      {/* TAB 2: ACTIVE TEAM */}
      {activeTab === "team" && (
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
              <div className="px-6 py-10 text-center text-xs text-slate-500">
                No administrator accounts found.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {initialAdmins.map((admin) => (
                  <div
                    key={admin.userId}
                    className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3EE] text-xs font-semibold text-[#1D4E38]">
                        {getInitials(admin.fullName)}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-950">
                            {admin.fullName}
                          </p>
                          {admin.roles.map((r) => (
                            <Badge
                              key={r}
                              variant={
                                r === "super_admin" ? "default" : "secondary"
                              }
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
                    </div>
                    <Badge
                      variant={
                        admin.accountStatus === "active"
                          ? "default"
                          : "destructive"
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
      )}

      {/* TAB 3: FINANCE & SETTLEMENTS */}
      {activeTab === "finance" && financialSummary && (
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
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-[#FAFBF9] p-4">
                <p className="text-xs text-slate-500">Gross Transaction Value</p>
                <p className="mt-1.5 text-xl font-semibold tabular-nums text-slate-950">
                  {formatNgn(financialSummary.grossTransactionValue)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {financialSummary.completedTransactionsCount} completed ·{" "}
                  {financialSummary.failedPaymentsCount} failed
                </p>
              </div>
              <div className="rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/60 p-4">
                <p className="text-xs text-[#1D4E38]">Commission Revenue</p>
                <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#1D4E38]">
                  {formatNgn(financialSummary.commissionRevenue)}
                </p>
                <p className="mt-1 text-[11px] text-[#1D4E38]/80">
                  Eligible care transactions
                </p>
              </div>
              <div className="rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/60 p-4">
                <p className="text-xs text-[#1D4E38]">Hospital Subscriptions</p>
                <p className="mt-1.5 text-xl font-semibold tabular-nums text-[#1D4E38]">
                  {formatNgn(financialSummary.hospitalSubscriptionRevenue)}
                </p>
                <p className="mt-1 text-[11px] text-[#1D4E38]/80">
                  Outstanding:{" "}
                  {formatNgn(financialSummary.outstandingSubscriptionBalances)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#FAFBF9] p-4">
                <p className="text-xs text-slate-500">Provider Settlements</p>
                <p className="mt-1.5 text-xl font-semibold tabular-nums text-slate-950">
                  {formatNgn(financialSummary.providerSettlementsCompleted)}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Pending: {formatNgn(financialSummary.providerEarningsUnsettled)}{" "}
                  · Disputes: {financialSummary.disputesOpenCount}
                </p>
              </div>
            </CardContent>
          </Card>
        </section>
      )}

      {/* SLIDE-OVER INVITE ADMINISTRATOR DRAWER */}
      <AnimatePresence>
        {drawerOpen && canProvisionAdmins && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-slate-950/35 backdrop-blur-[2px]"
              aria-hidden="true"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="invite-drawer-title"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.28, ease: EASE_DRAWER }}
              className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 px-6 py-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#2E6B4E]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    {isSuperAdminUser
                      ? "Super Administrator Provisioning"
                      : "Delegated Provisioning"}
                  </div>
                  <h2
                    id="invite-drawer-title"
                    className="font-editorial text-2xl font-normal tracking-tight text-slate-950"
                  >
                    Invite Administrator
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-500">
                    Grant only the operational permissions needed. Admin roles
                    never expose private patient clinical records.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close invite drawer"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Drawer Body */}
              <form
                onSubmit={handleInviteAdmin}
                className="flex flex-1 flex-col overflow-hidden"
              >
                <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
                  {/* Email Field */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="invite-admin-email"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Staff work email
                    </label>
                    <Input
                      id="invite-admin-email"
                      type="email"
                      required
                      autoFocus
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="operations@eleehia.com"
                      className="h-11 rounded-xl"
                    />
                  </div>

                  {/* Quick Role Presets */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-slate-700">
                        Quick role presets
                      </p>
                      <span className="text-[11px] text-slate-400">
                        Auto-fills permissions
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      {ROLE_PRESETS.map((preset) => {
                        const active = isPresetActive(preset.permissions);
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => applyPreset(preset.permissions)}
                            className={cn(
                              "rounded-xl border p-3 text-left transition-all active:scale-[0.98] cursor-pointer",
                              active
                                ? "border-[#2E6B4E] bg-[#EAF3EE]/80 ring-1 ring-[#2E6B4E]/20"
                                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-[#FAFBF9]"
                            )}
                          >
                            <p
                              className={cn(
                                "text-xs font-semibold",
                                active ? "text-[#112A1F]" : "text-slate-900"
                              )}
                            >
                              {preset.label}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                              {preset.summary}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Scoped Permissions Grid */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <SlidersHorizontal
                          className="h-3.5 w-3.5 text-[#2E6B4E]"
                          aria-hidden="true"
                        />
                        Scoped permissions ({selectedPerms.length})
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedPerms(
                            selectedPerms.length ===
                              DELEGATABLE_PERMISSIONS.length
                              ? []
                              : DELEGATABLE_PERMISSIONS.map((p) => p.id)
                          )
                        }
                        className="text-[11px] font-medium text-[#2E6B4E] hover:underline cursor-pointer"
                      >
                        {selectedPerms.length === DELEGATABLE_PERMISSIONS.length
                          ? "Clear all"
                          : "Select all"}
                      </button>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      {DELEGATABLE_PERMISSIONS.map((perm) => {
                        const active = selectedPerms.includes(perm.id);
                        return (
                          <button
                            key={perm.id}
                            type="button"
                            onClick={() => togglePerm(perm.id)}
                            aria-pressed={active}
                            className={cn(
                              "flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-all active:scale-[0.985] cursor-pointer",
                              active
                                ? "border-[#2E6B4E] bg-[#EAF3EE]/60"
                                : "border-slate-200 bg-white hover:bg-slate-50"
                            )}
                          >
                            <div className="min-w-0">
                              <p
                                className={cn(
                                  "text-xs font-semibold",
                                  active ? "text-[#1D4E38]" : "text-slate-800"
                                )}
                              >
                                {perm.label}
                              </p>
                              <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                                {perm.description}
                              </p>
                            </div>
                            <span
                              className={cn(
                                "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors",
                                active
                                  ? "border-[#2E6B4E] bg-[#2E6B4E] text-white"
                                  : "border-slate-300 bg-white"
                              )}
                            >
                              {active && (
                                <Check className="h-3 w-3" aria-hidden="true" />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Link Expiry Selector */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-700">
                      Invitation expiry
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {EXPIRY_OPTIONS.map((opt) => {
                        const active = expiresInHours === opt.hours;
                        return (
                          <button
                            key={opt.hours}
                            type="button"
                            onClick={() => setExpiresInHours(opt.hours)}
                            className={cn(
                              "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-all active:scale-[0.98] cursor-pointer",
                              active
                                ? "border-[#2E6B4E] bg-[#EAF3EE] text-[#1D4E38]"
                                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            )}
                          >
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
                    >
                      <ShieldAlert
                        className="mt-0.5 h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{error}</span>
                    </div>
                  )}
                </div>

                {/* Drawer Footer */}
                <div className="flex items-center justify-end gap-2.5 border-t border-slate-200/80 bg-[#FAFBF9] px-6 py-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDrawerOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={loading || selectedPerms.length === 0}
                    className="min-w-[168px]"
                  >
                    {loading ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <UserPlus className="h-4 w-4" aria-hidden="true" />
                    )}
                    {loading ? "Sending..." : "Send Invitation"}
                  </Button>
                </div>
              </form>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
