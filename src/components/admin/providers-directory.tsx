"use client";

import * as React from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Loader2,
  Search,
  ShieldCheck,
  ShieldOff,
  Stethoscope,
  X,
} from "lucide-react";
import type {
  AdminDirectoryOrganisation,
  AdminDirectoryProfessional,
} from "@/modules/administration/service";
import type { VerificationStatus } from "@/types/domain";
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
import { SelectDropdown } from "@/components/ui/select-dropdown";

interface ProvidersDirectoryProps {
  initialOrganisations: AdminDirectoryOrganisation[];
  initialProfessionals: AdminDirectoryProfessional[];
}

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "verified", label: "Verified" },
  { value: "pending", label: "Pending" },
  { value: "suspended", label: "Suspended" },
  { value: "rejected", label: "Rejected" },
] as const;

function badgeVariantForStatus(status: VerificationStatus) {
  if (status === "verified") return "default" as const;
  if (status === "rejected" || status === "suspended") return "destructive" as const;
  return "warning" as const;
}

/**
 * Live Facilities & Healthcare Professionals Directory for Platform Admins.
 * Allows searching, filtering by verification status, and directly verifying
 * or suspending entities with audit trail logging.
 */
export function ProvidersDirectory({
  initialOrganisations,
  initialProfessionals,
}: ProvidersDirectoryProps) {
  const [tab, setTab] = React.useState<"organisations" | "professionals">(
    "organisations"
  );
  const [organisations, setOrganisations] =
    React.useState(initialOrganisations);
  const [professionals, setProfessionals] =
    React.useState(initialProfessionals);
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function changeStatus(params: {
    targetKind: "organisation" | "professional";
    id: string;
    name: string;
    nextStatus: "verified" | "suspended";
  }) {
    setBusyId(params.id);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch(`/api/admin/providers/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetKind: params.targetKind,
          status: params.nextStatus,
          reason:
            params.nextStatus === "verified"
              ? "Verified directly from Admin Providers Directory."
              : "Suspended from Admin Providers Directory pending review.",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update status.");
        return;
      }

      if (params.targetKind === "organisation") {
        setOrganisations((prev) =>
          prev.map((o) =>
            o.id === params.id
              ? { ...o, verificationStatus: data.verificationStatus }
              : o
          )
        );
      } else {
        setProfessionals((prev) =>
          prev.map((p) =>
            p.id === params.id
              ? { ...p, verificationStatus: data.verificationStatus }
              : p
          )
        );
      }
      setNotice(`${params.name} marked as ${params.nextStatus}.`);
    } catch {
      setError("Network error while updating provider status.");
    } finally {
      setBusyId(null);
    }
  }

  const filteredOrgs = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return organisations.filter((o) => {
      const matchStatus =
        statusFilter === "all" || o.verificationStatus === statusFilter;
      const matchQuery =
        !q ||
        o.name.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q) ||
        o.state.toLowerCase().includes(q) ||
        o.licenseNumber.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [organisations, query, statusFilter]);

  const filteredProfs = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return professionals.filter((p) => {
      const matchStatus =
        statusFilter === "all" || p.verificationStatus === statusFilter;
      const matchQuery =
        !q ||
        p.fullName.toLowerCase().includes(q) ||
        p.specialty.toLowerCase().includes(q) ||
        p.licenseNumber.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [professionals, query, statusFilter]);

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {notice && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/70 px-4 py-3 text-xs font-medium text-[#1D4E38]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <Card>
        <CardHeader className="space-y-4 border-b border-slate-100 pb-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <CardTitle>Live Provider &amp; Facility Directory</CardTitle>
              <CardDescription>
                Manage live verification status for registered institutions and
                licensed clinicians.
              </CardDescription>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-[#FAFBF9] p-0.5">
              <button
                type="button"
                onClick={() => setTab("organisations")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer",
                  tab === "organisations"
                    ? "bg-[#2E6B4E] text-white"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                Facilities ({organisations.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("professionals")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer",
                  tab === "professionals"
                    ? "bg-[#2E6B4E] text-white"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                Clinicians ({professionals.length})
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  tab === "organisations"
                    ? "Search facilities by name, city, state, or registration..."
                    : "Search clinicians by name, specialty, license, or email..."
                }
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
              />
            </div>

            <SelectDropdown
              value={statusFilter}
              onChange={setStatusFilter}
              ariaLabel="Filter by verification status"
              options={STATUS_FILTER_OPTIONS}
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {tab === "organisations" ? (
            filteredOrgs.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs text-slate-500">
                No registered facilities match your current filter.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredOrgs.map((org) => {
                  const isBusy = busyId === org.id;
                  const isVerified = org.verificationStatus === "verified";
                  return (
                    <div
                      key={org.id}
                      className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-950">
                            {org.name}
                          </p>
                          <Badge variant="secondary" className="capitalize">
                            {org.orgType}
                          </Badge>
                          <Badge
                            variant={badgeVariantForStatus(org.verificationStatus)}
                            className="capitalize"
                          >
                            {org.verificationStatus.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500">
                          {org.city}, {org.state} · Reg:{" "}
                          <span className="clinical-mono text-slate-700">
                            {org.licenseNumber}
                          </span>{" "}
                          · Added {formatClinicalDate(org.createdAt)}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {isVerified ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() =>
                              void changeStatus({
                                targetKind: "organisation",
                                id: org.id,
                                name: org.name,
                                nextStatus: "suspended",
                              })
                            }
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            Suspend
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            disabled={isBusy}
                            onClick={() =>
                              void changeStatus({
                                targetKind: "organisation",
                                id: org.id,
                                name: org.name,
                                nextStatus: "verified",
                              })
                            }
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            Verify
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : filteredProfs.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-slate-500">
              No registered clinicians match your current filter.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredProfs.map((prof) => {
                const isBusy = busyId === prof.id;
                const isVerified = prof.verificationStatus === "verified";
                return (
                  <div
                    key={prof.id}
                    className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-950">
                          {prof.fullName}
                        </p>
                        <Badge variant="secondary">{prof.specialty}</Badge>
                        <Badge
                          variant={badgeVariantForStatus(prof.verificationStatus)}
                          className="capitalize"
                        >
                          {prof.verificationStatus.replace("_", " ")}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        MDCN:{" "}
                        <span className="clinical-mono text-slate-700">
                          {prof.licenseNumber}
                        </span>{" "}
                        · {prof.email} · {prof.yearsExperience} yrs exp
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isVerified ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() =>
                            void changeStatus({
                              targetKind: "professional",
                              id: prof.id,
                              name: prof.fullName,
                              nextStatus: "suspended",
                            })
                          }
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          Suspend
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() =>
                            void changeStatus({
                              targetKind: "professional",
                              id: prof.id,
                              name: prof.fullName,
                              nextStatus: "verified",
                            })
                          }
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          Verify
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
