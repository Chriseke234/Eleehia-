"use client";

import * as React from "react";
import { Plus, ShieldCheck } from "lucide-react";
import type { HealthRecordItem, RecordProvenance } from "@/types/domain";
import { formatClinicalDate } from "@/lib/utilities/format";
import {
  enqueueOfflineMutation,
  readOfflineSnapshot,
  saveOfflineSnapshot,
} from "@/lib/sync/offline-sync";
import { ProvenanceBadge } from "@/components/shared/provenance-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SelectDropdown } from "@/components/ui/select-dropdown";

export function RecordsManager({
  initialRecords,
}: {
  initialRecords: HealthRecordItem[];
}) {
  const [records, setRecords] = React.useState<HealthRecordItem[]>(initialRecords);
  const [filter, setFilter] = React.useState<RecordProvenance | "all">("all");
  const [showForm, setShowForm] = React.useState(false);

  const [category, setCategory] = React.useState("allergy");
  const [title, setTitle] = React.useState("");
  const [summary, setSummary] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [offlineNotice, setOfflineNotice] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (initialRecords.length > 0) {
      void saveOfflineSnapshot("patient_records", initialRecords);
    } else if (typeof navigator !== "undefined" && !navigator.onLine) {
      void readOfflineSnapshot<HealthRecordItem[]>("patient_records").then(
        (cached) => {
          if (cached && cached.length > 0) setRecords(cached);
        }
      );
    }
  }, [initialRecords]);

  const visibleRecords =
    filter === "all"
      ? records
      : records.filter((r) => r.provenance === filter);

  async function handleAddRecord(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOfflineNotice(null);
    setSubmitting(true);

    const payload = { category, title, summary };

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      await enqueueOfflineMutation("/api/patient/records", payload, "POST");
      const localItem: HealthRecordItem = {
        id: `offline-${Date.now()}`,
        patientId: "local",
        category: category as HealthRecordItem["category"],
        title,
        summary,
        provenance: "patient_submitted",
        verificationStatus: "pending",
        sourceInstitution: null,
        authorName: "Added by you (Saved offline)",
        recordedAt: new Date().toISOString(),
      };
      const updated = [localItem, ...records];
      setRecords(updated);
      await saveOfflineSnapshot("patient_records", updated);
      setTitle("");
      setSummary("");
      setShowForm(false);
      setOfflineNotice("Saved on this device. It will sync automatically when you reconnect.");
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/patient/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save record.");
        setSubmitting(false);
        return;
      }

      const updated = [data as HealthRecordItem, ...records];
      setRecords(updated);
      await saveOfflineSnapshot("patient_records", updated);
      setTitle("");
      setSummary("");
      setShowForm(false);
    } catch {
      await enqueueOfflineMutation("/api/patient/records", payload, "POST");
      setOfflineNotice("Connection dropped — saved on this device to sync when back online.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "All Records"],
              ["institution_verified", "Institution Verified"],
              ["clinician_authored", "Clinician Authored"],
              ["patient_submitted", "Patient Submitted"],
            ] as const
          ).map(([val, label]) => (
            <Button
              key={val}
              variant={filter === val ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(val)}
            >
              {label}
            </Button>
          ))}
        </div>

        <Button onClick={() => setShowForm((v) => !v)} size="sm">
          <Plus className="h-4 w-4" />
          Add Self-Submitted Entry
        </Button>
      </div>

      {showForm && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardHeader>
            <CardTitle>Add Patient-Submitted Record</CardTitle>
            <CardDescription>
              Self-reported entries are clearly tagged as{" "}
              <strong>Patient Submitted</strong> until reviewed by a clinician.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddRecord} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Category
                  </label>
                  <SelectDropdown
                    ariaLabel="Record category"
                    value={category}
                    onChange={setCategory}
                    options={[
                      { value: "allergy", label: "Allergy" },
                      { value: "medical_history", label: "Medical History" },
                      { value: "immunisation", label: "Immunisation" },
                      { value: "maternal", label: "Maternal Note" },
                    ]}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Record Title
                  </label>
                  <Input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Sulfa drug reaction"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Summary &amp; Context
                </label>
                <textarea
                  required
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Describe dates, symptoms, or clinical notes you want your doctor to know..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                />
              </div>

              {error && (
                <p className="text-xs font-medium text-rose-700">{error}</p>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Saving..." : "Save to Health Record"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {offlineNotice && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
          {offlineNotice}
        </p>
      )}

      <div className="space-y-4">
        {visibleRecords.length === 0 && (
          <Card>
            <CardContent className="p-8 text-center text-sm text-slate-500">
              No health records saved yet. Add your first note above, or records
              shared by your doctor or laboratory will appear here automatically.
            </CardContent>
          </Card>
        )}
        {visibleRecords.map((rec) => (
          <Card key={rec.id}>
            <CardContent className="p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    {rec.category.replace("_", " ")}
                  </p>
                  <h3 className="mt-0.5 text-base font-bold text-slate-900">
                    {rec.title}
                  </h3>
                </div>
                <ProvenanceBadge provenance={rec.provenance} />
              </div>

              <p className="text-sm leading-relaxed text-slate-600">
                {rec.summary}
              </p>

              {rec.structuredData && (
                <div className="grid gap-2 pt-1 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(rec.structuredData).map(([k, v]) => (
                    <div
                      key={k}
                      className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                    >
                      <p className="text-[11px] text-slate-500">{k}</p>
                      <p className="text-sm font-semibold text-slate-900">
                        {String(v)}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  {rec.authorName}
                  {rec.sourceInstitution ? ` · ${rec.sourceInstitution}` : ""}
                </span>
                <span>Recorded {formatClinicalDate(rec.recordedAt, true)}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
