"use client";

import * as React from "react";
import {
  CheckCircle2,
  ExternalLink,
  FileImage,
  FileSpreadsheet,
  FileText,
  Film,
  Paperclip,
  Plus,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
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
import { formatDocumentFileSize } from "@/components/patient/medical-document-capture";

const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

const ACCEPTED_RECORD_MIMES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

const ACCEPT_ATTR =
  ".pdf,.doc,.docx,.xls,.xlsx,.csv,image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime";

function getFileTypeIcon(mimeType: string) {
  if (mimeType.startsWith("image/")) return FileImage;
  if (mimeType.startsWith("video/")) return Film;
  if (
    mimeType.includes("spreadsheet") ||
    mimeType.includes("excel") ||
    mimeType === "text/csv"
  ) {
    return FileSpreadsheet;
  }
  return FileText;
}

function getFileTypeLabel(mimeType: string): string {
  if (mimeType === "application/pdf") return "PDF";
  if (mimeType.startsWith("image/")) return "Picture";
  if (mimeType.startsWith("video/")) return "Video";
  if (mimeType.includes("word")) return "Word Document";
  if (
    mimeType.includes("spreadsheet") ||
    mimeType.includes("excel") ||
    mimeType === "text/csv"
  ) {
    return "Spreadsheet";
  }
  return "File";
}

function validateClientRecordFile(file: File): string | null {
  if (!ACCEPTED_RECORD_MIMES.has(file.type)) {
    return "Unsupported format. Allowed: PDF, Word (.doc/.docx), Pictures (.jpg/.png/.webp), Spreadsheets (.xls/.xlsx/.csv), and Videos (.mp4/.webm/.mov).";
  }
  const isVideo = file.type.startsWith("video/");
  const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_DOC_BYTES;
  if (file.size <= 0 || file.size > maxBytes) {
    return isVideo
      ? "Video files must be smaller than 50 MB."
      : "Documents, pictures, and spreadsheets must be smaller than 10 MB.";
  }
  return null;
}

export function RecordsManager({
  initialRecords,
}: {
  initialRecords: HealthRecordItem[];
}) {
  const [records, setRecords] = React.useState<HealthRecordItem[]>(initialRecords);
  const [filter, setFilter] = React.useState<RecordProvenance | "all">("all");
  const [activePanel, setActivePanel] = React.useState<"none" | "entry" | "upload">("none");

  // Entry form state
  const [category, setCategory] = React.useState("allergy");
  const [title, setTitle] = React.useState("");
  const [summary, setSummary] = React.useState("");
  const [entryFile, setEntryFile] = React.useState<File | null>(null);

  // Quick file upload state
  const [quickFile, setQuickFile] = React.useState<File | null>(null);
  const [quickTitle, setQuickTitle] = React.useState("");
  const [quickNote, setQuickNote] = React.useState("");
  const [quickDragging, setQuickDragging] = React.useState(false);

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successNotice, setSuccessNotice] = React.useState<string | null>(null);
  const [offlineNotice, setOfflineNotice] = React.useState<string | null>(null);
  const [openingDocId, setOpeningDocId] = React.useState<string | null>(null);

  const entryFileInputId = React.useId();
  const quickFileInputId = React.useId();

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

  async function handleViewAttachment(docId: string) {
    setError(null);
    setOpeningDocId(docId);
    try {
      const res = await fetch(
        `/api/patient/documents?id=${encodeURIComponent(docId)}`
      );
      const data = await res.json();
      if (!res.ok || !data.signedUrl) {
        setError(data.error || "Unable to open this attached file right now.");
        return;
      }
      window.open(data.signedUrl as string, "_blank", "noopener,noreferrer");
    } catch {
      setError("Network error while opening your attached file.");
    } finally {
      setOpeningDocId(null);
    }
  }

  async function handleAddRecord(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessNotice(null);
    setOfflineNotice(null);
    setSubmitting(true);

    if (entryFile && typeof navigator !== "undefined" && !navigator.onLine) {
      setError("You need an internet connection to upload attached files.");
      setSubmitting(false);
      return;
    }

    const payload = { category, title, summary };

    if (!entryFile && typeof navigator !== "undefined" && !navigator.onLine) {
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
      setActivePanel("none");
      setOfflineNotice(
        "Saved on this device. It will sync automatically when you reconnect."
      );
      setSubmitting(false);
      return;
    }

    try {
      let res: Response;
      if (entryFile) {
        const formData = new FormData();
        formData.append("category", category);
        formData.append("title", title);
        formData.append("summary", summary);
        formData.append("file", entryFile);
        res = await fetch("/api/patient/records", {
          method: "POST",
          body: formData,
        });
      } else {
        res = await fetch("/api/patient/records", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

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
      setEntryFile(null);
      setActivePanel("none");
      setSuccessNotice("Health record saved to your profile.");
    } catch {
      if (!entryFile) {
        await enqueueOfflineMutation("/api/patient/records", payload, "POST");
        setOfflineNotice(
          "Connection dropped — saved on this device to sync when back online."
        );
      } else {
        setError("Network error while uploading your file. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickFileUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!quickFile) return;

    setError(null);
    setSuccessNotice(null);
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("category", "document");
      if (quickTitle.trim()) formData.append("title", quickTitle.trim());
      if (quickNote.trim()) formData.append("summary", quickNote.trim());
      formData.append("file", quickFile);

      const res = await fetch("/api/patient/records", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to upload this health file.");
        return;
      }

      const updated = [data as HealthRecordItem, ...records];
      setRecords(updated);
      await saveOfflineSnapshot("patient_records", updated);
      setQuickFile(null);
      setQuickTitle("");
      setQuickNote("");
      setActivePanel("none");
      setSuccessNotice("Health file uploaded privately to your records.");
    } catch {
      setError("Network error while uploading your file.");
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

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={activePanel === "upload" ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setError(null);
              setActivePanel((p) => (p === "upload" ? "none" : "upload"));
            }}
          >
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            Upload Health File
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setError(null);
              setActivePanel((p) => (p === "entry" ? "none" : "entry"));
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Self-Submitted Entry
          </Button>
        </div>
      </div>

      {/* Quick Multi-Format Health File Upload Panel */}
      {activePanel === "upload" && (
        <Card className="border-[#C6DFD2] bg-[#EAF3EE]/35">
          <CardHeader>
            <CardTitle>Upload Health File</CardTitle>
            <CardDescription>
              Upload PDFs, Word documents (.doc, .docx), pictures (.jpg, .png,
              .webp), spreadsheets (.xls, .xlsx, .csv), or medical videos (.mp4,
              .webm, .mov). Up to 10 MB for files/pictures and 50 MB for videos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleQuickFileUpload} className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setQuickDragging(true);
                }}
                onDragLeave={() => setQuickDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setQuickDragging(false);
                  const dropped = e.dataTransfer.files?.[0];
                  if (!dropped) return;
                  const err = validateClientRecordFile(dropped);
                  if (err) {
                    setError(err);
                    return;
                  }
                  setError(null);
                  setQuickFile(dropped);
                }}
                className={`rounded-xl border border-dashed p-5 transition ${
                  quickDragging
                    ? "border-[#2E6B4E] bg-white"
                    : "border-slate-300 bg-white/80"
                }`}
              >
                <input
                  id={quickFileInputId}
                  type="file"
                  accept={ACCEPT_ATTR}
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    e.target.value = "";
                    if (!picked) return;
                    const err = validateClientRecordFile(picked);
                    if (err) {
                      setError(err);
                      return;
                    }
                    setError(null);
                    setQuickFile(picked);
                  }}
                  className="sr-only"
                />

                {!quickFile ? (
                  <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                        <UploadCloud className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-slate-900">
                          Drop your health file here or browse from your device
                        </p>
                        <p className="text-[11px] text-slate-500">
                          PDF, Word, Pictures, Spreadsheets (10 MB max) · Videos
                          (50 MB max)
                        </p>
                      </div>
                    </div>

                    <label
                      htmlFor={quickFileInputId}
                      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:border-[#C6DFD2] hover:bg-[#EAF3EE]/50"
                    >
                      <Paperclip
                        className="h-3.5 w-3.5 text-[#2E6B4E]"
                        aria-hidden="true"
                      />
                      Choose File
                    </label>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                        {React.createElement(getFileTypeIcon(quickFile.type), {
                          className: "h-5 w-5",
                          "aria-hidden": true,
                        })}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {quickFile.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {getFileTypeLabel(quickFile.type)} ·{" "}
                          {formatDocumentFileSize(quickFile.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuickFile(null)}
                      aria-label="Remove selected file"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  placeholder="Optional title (e.g. Physiotherapy Exercise Video)"
                />
                <Input
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  placeholder="Optional short note about this file"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActivePanel("none")}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!quickFile || submitting}
                  className="bg-[#2E6B4E] hover:bg-[#24553E]"
                >
                  {submitting ? "Uploading..." : "Save File to Health Records"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Self-Submitted Entry Form with Optional Multi-Format Attachment */}
      {activePanel === "entry" && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardHeader>
            <CardTitle>Add Patient-Submitted Record</CardTitle>
            <CardDescription>
              Self-reported entries are clearly tagged as{" "}
              <strong>Patient Submitted</strong> until reviewed by a clinician.
              You can also attach a PDF, Word doc, picture, spreadsheet, or
              video.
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
                      { value: "document", label: "Medical File / Report" },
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

              {/* Optional Multi-Format File Attachment */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Attach Supporting File (Optional)
                </label>
                <input
                  id={entryFileInputId}
                  type="file"
                  accept={ACCEPT_ATTR}
                  onChange={(e) => {
                    const picked = e.target.files?.[0];
                    e.target.value = "";
                    if (!picked) return;
                    const err = validateClientRecordFile(picked);
                    if (err) {
                      setError(err);
                      return;
                    }
                    setError(null);
                    setEntryFile(picked);
                  }}
                  className="sr-only"
                />
                {!entryFile ? (
                  <label
                    htmlFor={entryFileInputId}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-white px-3.5 py-2.5 text-xs text-slate-600 hover:border-[#2E6B4E]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Paperclip
                        className="h-3.5 w-3.5 text-[#2E6B4E]"
                        aria-hidden="true"
                      />
                      Attach PDF, Word doc, picture, spreadsheet, or video
                    </span>
                    <span className="font-semibold text-[#1D4E38]">Browse</span>
                  </label>
                ) : (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C6DFD2] bg-white px-3.5 py-2 text-xs">
                    <span className="truncate font-medium text-slate-800">
                      {entryFile.name} ({getFileTypeLabel(entryFile.type)} ·{" "}
                      {formatDocumentFileSize(entryFile.size)})
                    </span>
                    <button
                      type="button"
                      onClick={() => setEntryFile(null)}
                      aria-label="Remove attachment"
                      className="text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActivePanel("none")}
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

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {successNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/70 p-3 text-xs font-medium text-[#1D4E38]">
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-[#2E6B4E]"
            aria-hidden="true"
          />
          <span>{successNotice}</span>
        </div>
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
              No health records saved yet. Upload a health file or add your
              first note above, and records shared by your doctor or laboratory
              will appear here automatically.
            </CardContent>
          </Card>
        )}
        {visibleRecords.map((rec) => {
          const sd = rec.structuredData;
          const attachmentDocId =
            typeof sd?.attachmentDocumentId === "string"
              ? sd.attachmentDocumentId
              : null;
          const attachmentFileName =
            typeof sd?.attachmentFileName === "string"
              ? sd.attachmentFileName
              : null;
          const attachmentMimeType =
            typeof sd?.attachmentMimeType === "string"
              ? sd.attachmentMimeType
              : "application/octet-stream";
          const attachmentSizeKb =
            typeof sd?.attachmentSizeKb === "number"
              ? sd.attachmentSizeKb
              : null;

          const displayEntries = sd
            ? Object.entries(sd).filter(
                ([k]) => !k.startsWith("attachment")
              )
            : [];

          const AttachmentIcon = getFileTypeIcon(attachmentMimeType);

          return (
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

                {attachmentFileName && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/45 px-3.5 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#2E6B4E] ring-1 ring-[#C6DFD2]">
                        <AttachmentIcon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {attachmentFileName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {getFileTypeLabel(attachmentMimeType)}
                          {attachmentSizeKb ? ` · ${attachmentSizeKb} KB` : ""}
                        </p>
                      </div>
                    </div>

                    {attachmentDocId && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={openingDocId === attachmentDocId}
                        onClick={() => void handleViewAttachment(attachmentDocId)}
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        {openingDocId === attachmentDocId
                          ? "Opening..."
                          : "View File"}
                      </Button>
                    )}
                  </div>
                )}

                {displayEntries.length > 0 && (
                  <div className="grid gap-2 pt-1 sm:grid-cols-2 lg:grid-cols-4">
                    {displayEntries.map(([k, v]) => (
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
          );
        })}
      </div>
    </div>
  );
}
