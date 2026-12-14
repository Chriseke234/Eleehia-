"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileCheck2,
  Loader2,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import type { VerificationQueueItem } from "@/modules/administration/service";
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

interface VerificationDeskProps {
  initialQueue: VerificationQueueItem[];
}

const STATUS_TABS = ["all", "pending", "verified", "rejected"] as const;
type StatusTab = (typeof STATUS_TABS)[number];

const TYPE_FILTER_OPTIONS = [
  { value: "all", label: "All entity types" },
  { value: "hospital", label: "Hospitals & Clinics" },
  { value: "professional", label: "Doctors & Clinicians" },
  { value: "laboratory", label: "Diagnostic Labs" },
  { value: "pharmacy", label: "Pharmacies" },
] as const;

/**
 * Real Supabase-backed Verification Desk with search, status/type filtering,
 * and a slide-over credential inspection drawer with custom review notes.
 */
export function VerificationDesk({ initialQueue }: VerificationDeskProps) {
  const [queue, setQueue] = React.useState<VerificationQueueItem[]>(initialQueue);
  const [statusFilter, setStatusFilter] = React.useState<StatusTab>("all");
  const [typeFilter, setTypeFilter] = React.useState<string>("all");
  const [query, setQuery] = React.useState("");

  const [selectedItem, setSelectedItem] =
    React.useState<VerificationQueueItem | null>(null);
  const [reviewNotes, setReviewNotes] = React.useState("");
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!selectedItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedItem(null);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedItem]);

  function openReviewDrawer(item: VerificationQueueItem) {
    setSelectedItem(item);
    setReviewNotes(
      item.reviewNotes ||
        `${item.regulatoryBody} credential ${item.credentialNumber} reviewed.`
    );
    setError(null);
  }

  async function submitDecision(
    item: VerificationQueueItem,
    decision: "verified" | "rejected" | "under_review"
  ) {
    const trimmedNotes = reviewNotes.trim();
    if (trimmedNotes.length < 5) {
      setError("Please enter at least 5 characters of review notes.");
      return;
    }

    setBusyId(item.id);
    setError(null);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/verifications/${item.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          reviewNotes: trimmedNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save verification decision.");
        return;
      }

      setQueue((prev) =>
        prev.map((q) =>
          q.id === item.id
            ? {
                ...q,
                status: data.status,
                reviewNotes: data.reviewNotes,
              }
            : q
        )
      );
      setFeedback(
        `${item.entityName} updated to "${String(data.status).replace("_", " ")}" and persisted to Supabase.`
      );
      setSelectedItem(null);
    } catch {
      setError("Network error while saving verification decision.");
    } finally {
      setBusyId(null);
    }
  }

  const filteredQueue = React.useMemo(() => {
    const qLower = query.trim().toLowerCase();
    return queue.filter((item) => {
      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "pending"
            ? item.status !== "verified" && item.status !== "rejected"
            : item.status === statusFilter;
      const matchesType =
        typeFilter === "all" ? true : item.targetType === typeFilter;
      const matchesQuery =
        !qLower ||
        item.entityName.toLowerCase().includes(qLower) ||
        item.credentialNumber.toLowerCase().includes(qLower) ||
        item.regulatoryBody.toLowerCase().includes(qLower) ||
        item.state.toLowerCase().includes(qLower);

      return matchesStatus && matchesType && matchesQuery;
    });
  }, [queue, statusFilter, typeFilter, query]);

  const pendingCount = queue.filter(
    (q) => q.status !== "verified" && q.status !== "rejected"
  ).length;

  return (
    <div className="space-y-4">
      {feedback && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/70 px-4 py-3 text-xs font-medium text-[#1D4E38]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
            <span>{feedback}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="text-[#2E6B4E] hover:text-[#1D4E38] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <Card>
        <CardHeader className="space-y-4 border-b border-slate-100 pb-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#2E6B4E]" aria-hidden="true" />
                Credential Verification Queue
              </CardTitle>
              <CardDescription>
                {pendingCount} pending{" "}
                {pendingCount === 1 ? "application" : "applications"} awaiting
                MDCN, HEFAMAA, MLSCN, or PCN verification.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-[#FAFBF9] p-0.5">
              {STATUS_TABS.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition cursor-pointer",
                    statusFilter === status
                      ? "bg-[#2E6B4E] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by facility name, doctor, license number, or state..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
              />
            </div>

            <SelectDropdown
              value={typeFilter}
              onChange={setTypeFilter}
              ariaLabel="Filter by entity type"
              options={TYPE_FILTER_OPTIONS}
            />
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filteredQueue.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF3EE] text-[#2E6B4E]">
                <FileCheck2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                No verification applications match this filter
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                New hospital, doctor, lab, and pharmacy onboarding requests will
                appear here automatically for credential review.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredQueue.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 px-5 py-4 transition-colors hover:bg-[#FAFBF9] sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-950">
                        {item.entityName}
                      </p>
                      <Badge variant="secondary" className="capitalize">
                        {item.targetType}
                      </Badge>
                      <Badge
                        variant={
                          item.status === "verified"
                            ? "default"
                            : item.status === "rejected"
                              ? "destructive"
                              : "warning"
                        }
                        className="capitalize"
                      >
                        {item.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      {item.regulatoryBody}:{" "}
                      <strong className="clinical-mono text-slate-800">
                        {item.credentialNumber}
                      </strong>
                      {item.specialty ? ` · ${item.specialty}` : ""}
                      {item.city ? ` · ${item.city}, ${item.state}` : ` · ${item.state}`}
                      {" · "}
                      Submitted {formatClinicalDate(item.submittedAt)}
                    </p>
                    {item.reviewNotes && (
                      <p className="text-xs text-slate-600">{item.reviewNotes}</p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={item.status === "verified" ? "outline" : "default"}
                      onClick={() => openReviewDrawer(item)}
                    >
                      {item.status === "verified" ? "Inspect" : "Review"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Slide-Over Inspection & Decision Drawer */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Review ${selectedItem.entityName}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedItem(null);
          }}
        >
          <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2E6B4E]">
                  Credential Review
                </p>
                <h2 className="mt-1 font-editorial text-2xl font-normal text-slate-950">
                  {selectedItem.entityName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close review drawer"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200/80 bg-[#FAFBF9] p-4 text-xs">
                <div>
                  <dt className="text-slate-500">Entity Type</dt>
                  <dd className="mt-0.5 font-semibold capitalize text-slate-900">
                    {selectedItem.targetType}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Current Status</dt>
                  <dd className="mt-0.5 font-semibold capitalize text-slate-900">
                    {selectedItem.status.replace("_", " ")}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Regulatory Body</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {selectedItem.regulatoryBody}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">License / Reg. Number</dt>
                  <dd className="clinical-mono mt-0.5 font-semibold text-slate-900">
                    {selectedItem.credentialNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Location</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {selectedItem.city
                      ? `${selectedItem.city}, ${selectedItem.state}`
                      : selectedItem.state}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Submitted</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900">
                    {formatClinicalDate(selectedItem.submittedAt)}
                  </dd>
                </div>
              </dl>

              {/* Submitted Verification Documents */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  Submitted Credential Documents (
                  {selectedItem.submittedDocuments?.length ?? 0})
                </p>
                {selectedItem.submittedDocuments &&
                selectedItem.submittedDocuments.length > 0 ? (
                  <ul className="space-y-1.5">
                    {selectedItem.submittedDocuments.map((doc) => (
                      <li
                        key={doc.name}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                      >
                        <span className="truncate font-medium text-slate-800">
                          {doc.name}
                        </span>
                        {doc.url && (
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noreferrer"
                            className="shrink-0 font-semibold text-[#2E6B4E] hover:underline"
                          >
                            View
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-xl border border-dashed border-slate-200 bg-[#FAFBF9] px-3 py-2.5 text-xs text-slate-500">
                    No credential files attached yet. Verify licence number
                    directly against the {selectedItem.regulatoryBody} register.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-review-notes"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Verification &amp; Audit Notes
                </label>
                <textarea
                  id="admin-review-notes"
                  rows={4}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Record license verification outcome, registry check reference, or reason for rejection..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
                />
                <p className="text-[11px] text-slate-500">
                  Approving immediately sets this provider&apos;s status to{" "}
                  <strong>verified</strong> across Eleehia discovery and
                  patient recommendations.
                </p>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-[#FAFBF9] px-6 py-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busyId === selectedItem.id}
                onClick={() => void submitDecision(selectedItem, "under_review")}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Under Review
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={busyId === selectedItem.id}
                  onClick={() => void submitDecision(selectedItem, "rejected")}
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Reject
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={busyId === selectedItem.id}
                  onClick={() => void submitDecision(selectedItem, "verified")}
                >
                  {busyId === selectedItem.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Approve &amp; Verify
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
