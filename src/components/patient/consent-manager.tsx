"use client";

import * as React from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import type { ConsentScope, PatientConsentItem } from "@/types/domain";
import {
  CONSENT_SCOPE_LABEL_MAP,
  CONSENT_SCOPE_OPTIONS,
  EXPIRY_PRESET_OPTIONS,
  GRANTEE_TYPE_OPTIONS,
  type DirectoryGranteeOption,
} from "@/modules/privacy/constants";
import { cn, formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SelectDropdown } from "@/components/ui/select-dropdown";

interface ConsentManagerProps {
  initialConsents: PatientConsentItem[];
  directoryOptions?: DirectoryGranteeOption[];
  onMutated?: () => void;
}

type FilterTab = "all" | "active" | "revoked";
type GrantMode = "directory" | "manual";

const GRANTEE_TYPE_LABELS: Record<PatientConsentItem["granteeType"], string> = {
  professional: "Doctor / Specialist",
  hospital: "Hospital / Clinic",
  laboratory: "Diagnostic Lab",
  pharmacy: "Pharmacy",
  caregiver: "Family / Caregiver",
};

/**
 * Live Supabase-backed Patient Record Sharing & Consent Manager.
 * Supports granting access to verified Eleehia facilities/providers or manual
 * recipients, filtering active vs revoked shares, revoking/restoring, and deleting.
 */
export function ConsentManager({
  initialConsents,
  directoryOptions = [],
  onMutated,
}: ConsentManagerProps) {
  const [consents, setConsents] =
    React.useState<PatientConsentItem[]>(initialConsents);
  const [filter, setFilter] = React.useState<FilterTab>("all");
  const [showGrantForm, setShowGrantForm] = React.useState(false);

  const hasDirectory = directoryOptions.length > 0;
  const [grantMode, setGrantMode] = React.useState<GrantMode>(
    hasDirectory ? "directory" : "manual"
  );
  const [selectedDirectoryId, setSelectedDirectoryId] = React.useState<string>(
    directoryOptions[0]?.id ?? ""
  );
  const [manualName, setManualName] = React.useState("");
  const [manualType, setManualType] =
    React.useState<PatientConsentItem["granteeType"]>("professional");
  const [scope, setScope] = React.useState<ConsentScope>("consultations_only");
  const [purpose, setPurpose] = React.useState("");
  const [expiryPreset, setExpiryPreset] = React.useState<string>("30");

  const [submitting, setSubmitting] = React.useState(false);
  const [busyConsentId, setBusyConsentId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(
    null
  );
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const activeCount = consents.filter((c) => c.isActive).length;
  const revokedCount = consents.length - activeCount;

  const filteredConsents = React.useMemo(() => {
    if (filter === "active") return consents.filter((c) => c.isActive);
    if (filter === "revoked") return consents.filter((c) => !c.isActive);
    return consents;
  }, [consents, filter]);

  async function handleGrantAccess(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    let granteeName = manualName.trim();
    let granteeType: PatientConsentItem["granteeType"] = manualType;
    let granteeOrganisationId: string | null = null;

    if (grantMode === "directory") {
      const chosen = directoryOptions.find((o) => o.id === selectedDirectoryId);
      if (!chosen) {
        setError("Please select a verified facility or provider from the list.");
        return;
      }
      granteeName = chosen.name;
      granteeType = chosen.granteeType;
      granteeOrganisationId = chosen.kind === "organisation" ? chosen.id : null;
    } else if (granteeName.length < 2) {
      setError("Please enter the name of the doctor, facility, or caregiver.");
      return;
    }

    const trimmedPurpose = purpose.trim() || "Ongoing medical care and review";
    const expiresInDays =
      expiryPreset === "never" ? null : Number.parseInt(expiryPreset, 10);

    setSubmitting(true);
    try {
      const res = await fetch("/api/patient/consents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          granteeName,
          granteeType,
          granteeOrganisationId,
          scope,
          purpose: trimmedPurpose,
          expiresInDays,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save sharing permission.");
        return;
      }

      if (data.consent) {
        setConsents((prev) => [data.consent as PatientConsentItem, ...prev]);
      }
      setManualName("");
      setPurpose("");
      setShowGrantForm(false);
      setNotice(`Access granted to ${granteeName}.`);
      onMutated?.();
    } catch {
      setError("Network error while saving sharing permission.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleConsent(item: PatientConsentItem) {
    setError(null);
    setNotice(null);
    setBusyConsentId(item.id);
    const nextActive = !item.isActive;

    try {
      const res = await fetch(`/api/patient/consents/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update permission.");
        return;
      }

      setConsents((prev) =>
        prev.map((c) =>
          c.id === item.id
            ? ((data.consent as PatientConsentItem) ?? { ...c, isActive: nextActive })
            : c
        )
      );
      setNotice(
        nextActive
          ? `Access restored for ${item.granteeName}.`
          : `Access revoked for ${item.granteeName}.`
      );
      onMutated?.();
    } catch {
      setError("Network error while updating permission.");
    } finally {
      setBusyConsentId(null);
    }
  }

  async function handleDeleteConsent(item: PatientConsentItem) {
    setError(null);
    setNotice(null);
    setBusyConsentId(item.id);

    try {
      const res = await fetch(`/api/patient/consents/${item.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to remove permission.");
        return;
      }

      setConsents((prev) => prev.filter((c) => c.id !== item.id));
      setConfirmDeleteId(null);
      setNotice(`Removed sharing entry for ${item.granteeName}.`);
      onMutated?.();
    } catch {
      setError("Network error while removing permission.");
    } finally {
      setBusyConsentId(null);
    }
  }

  return (
    <Card>
      <CardHeader className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#2E6B4E]" aria-hidden="true" />
              Who Can View Your Records
            </CardTitle>
            <p className="mt-1 text-xs text-slate-600">
              {activeCount === 0
                ? "Your records are completely private. Only you can view them."
                : `${activeCount} active ${activeCount === 1 ? "permission" : "permissions"} currently granted.`}
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => {
              setError(null);
              setShowGrantForm((prev) => !prev);
            }}
            className="shrink-0"
          >
            {showGrantForm ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Close Form
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Share Access
              </>
            )}
          </Button>
        </div>

        {/* Filter Pills */}
        {consents.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "all", label: `All (${consents.length})` },
                { key: "active", label: `Active (${activeCount})` },
                { key: "revoked", label: `Revoked (${revokedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                  filter === tab.key
                    ? "bg-[#2E6B4E] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <div className="flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            <span className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </span>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="text-rose-600 hover:text-rose-900 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {notice && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/70 px-3.5 py-2.5 text-xs font-medium text-[#1D4E38]">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
              <span>{notice}</span>
            </span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notice"
              className="text-[#2E6B4E] hover:text-[#1D4E38] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Grant New Access Form */}
        {showGrantForm && (
          <form
            onSubmit={handleGrantAccess}
            className="space-y-4 rounded-2xl border border-[#C6DFD2] bg-[#FAFBF9] p-4 sm:p-5"
          >
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Grant Scoped Record Access
                </p>
                <p className="text-xs text-slate-600">
                  Choose exactly who can view your records, what they can see,
                  and when access expires.
                </p>
              </div>

              {hasDirectory && (
                <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setGrantMode("directory")}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                      grantMode === "directory"
                        ? "bg-[#2E6B4E] text-white"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    Verified Directory
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrantMode("manual")}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                      grantMode === "manual"
                        ? "bg-[#2E6B4E] text-white"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    Enter Manually
                  </button>
                </div>
              )}
            </div>

            {grantMode === "directory" && hasDirectory ? (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Verified Provider or Facility
                </label>
                <SelectDropdown
                  value={selectedDirectoryId}
                  onChange={setSelectedDirectoryId}
                  ariaLabel="Select verified provider or facility"
                  placeholder="Choose a verified hospital, lab, pharmacy, or doctor"
                  options={directoryOptions.map((opt) => ({
                    value: opt.id,
                    label: opt.name,
                    description: opt.subtitle,
                  }))}
                />
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="consent-grantee-name"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Doctor, Facility, or Caregiver Name
                  </label>
                  <input
                    id="consent-grantee-name"
                    type="text"
                    required
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="e.g. Dr. Adaobi Okafor or Reddington Hospital"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Recipient Type
                  </label>
                  <SelectDropdown
                    value={manualType}
                    onChange={(v) =>
                      setManualType(v as PatientConsentItem["granteeType"])
                    }
                    ariaLabel="Select recipient type"
                    options={GRANTEE_TYPE_OPTIONS}
                  />
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  What They Can View
                </label>
                <SelectDropdown
                  value={scope}
                  onChange={(v) => setScope(v as ConsentScope)}
                  ariaLabel="Select access scope"
                  options={CONSENT_SCOPE_OPTIONS}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Access Duration
                </label>
                <SelectDropdown
                  value={expiryPreset}
                  onChange={setExpiryPreset}
                  ariaLabel="Select access duration"
                  options={EXPIRY_PRESET_OPTIONS}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="consent-purpose"
                className="block text-xs font-semibold text-slate-700"
              >
                Reason for Sharing
              </label>
              <input
                id="consent-purpose"
                type="text"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="e.g. Follow-up cardiology consultation or lab review"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowGrantForm(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {submitting ? "Saving..." : "Grant Access"}
              </Button>
            </div>
          </form>
        )}

        {/* Empty State */}
        {filteredConsents.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-[#FAFBF9] px-6 py-10 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF3EE] text-[#2E6B4E]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-900">
              {consents.length === 0
                ? "No external access granted yet"
                : `No ${filter} sharing permissions`}
            </p>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              {consents.length === 0
                ? "Your medical records stay private by default. When you visit a doctor, hospital, lab, or pharmacy, you can grant temporary scoped access here and revoke it anytime."
                : "Switch tabs above to view your other permissions."}
            </p>
            {consents.length === 0 && !showGrantForm && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowGrantForm(true)}
                className="mt-4"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Share Access with a Provider
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredConsents.map((item) => {
              const isBusy = busyConsentId === item.id;
              const isConfirmingDelete = confirmDeleteId === item.id;
              return (
                <div
                  key={item.id}
                  className={cn(
                    "flex flex-col justify-between gap-4 rounded-2xl border p-4 transition-colors sm:flex-row sm:items-center",
                    item.isActive
                      ? "border-slate-200 bg-white"
                      : "border-slate-200/80 bg-slate-50/70"
                  )}
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {item.granteeName}
                      </p>
                      <Badge variant="secondary">
                        {GRANTEE_TYPE_LABELS[item.granteeType] ?? item.granteeType}
                      </Badge>
                      <Badge variant={item.isActive ? "default" : "destructive"}>
                        {item.isActive ? "Active" : "Revoked"}
                      </Badge>
                    </div>

                    <p className="text-xs text-slate-600">{item.purpose}</p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      <span>
                        Scope:{" "}
                        <strong className="font-semibold text-slate-700">
                          {CONSENT_SCOPE_LABEL_MAP[item.scope] ?? item.scope}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        Granted {formatClinicalDate(item.grantedAt)}
                      </span>
                      <span>
                        {item.expiresAt
                          ? `Expires ${formatClinicalDate(item.expiresAt)}`
                          : "Until revoked"}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant={item.isActive ? "outline" : "default"}
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void handleToggleConsent(item)}
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : item.isActive ? (
                        <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {item.isActive ? "Revoke" : "Restore"}
                    </Button>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => void handleDeleteConsent(item)}
                        >
                          Remove
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Remove permission for ${item.granteeName}`}
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Privacy Guarantee Strip */}
        <div className="flex items-start gap-3 rounded-2xl border border-[#C6DFD2] bg-[#EAF3EE]/45 p-3.5 text-xs text-[#1D4E38]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
          <p className="text-pretty leading-relaxed">
            <strong>Your Privacy Comes First:</strong> Nobody — not even
            hospital staff or Eleehia support — can open your medical records
            unless you have explicitly approved them. Every change is logged
            below in your immutable access history.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
