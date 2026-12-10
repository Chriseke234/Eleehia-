"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  FileImage,
  FileText,
  HelpCircle,
  Lock,
  Paperclip,
  Send,
  ShieldAlert,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import type { EleehiaAIResponse } from "@/modules/ai/engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProvenanceBadge } from "@/components/shared/provenance-badge";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const ACCEPTED_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

const DOCUMENT_TYPE_OPTIONS = [
  { value: "lab_report", label: "Lab Report" },
  { value: "prescription", label: "Prescription" },
  { value: "imaging_report", label: "Imaging / Scan Report" },
  { value: "discharge_summary", label: "Discharge Summary" },
  { value: "immunisation_card", label: "Immunisation Card" },
  { value: "other", label: "Other Medical Document" },
] as const;

const QUICK_PROMPTS = [
  "My lab result shows Haemoglobin 10.4 g/dL, Fasting Glucose 118 mg/dL, Creatinine 1.5 mg/dL, and LDL 138 mg/dL. Explain these.",
  "I have fever and chills — should I get a Malaria RDT or a Widal test for typhoid?",
  "Can I take Lisinopril or Ibuprofen during pregnancy?",
  "What should someone with Sickle Cell genotype SS watch out for?",
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function EleehiaAIPanel({
  defaultMode = "companion",
  initialText = "",
  onDocumentSaved,
}: {
  defaultMode?: "companion" | "document_reader";
  initialText?: string;
  onDocumentSaved?: () => void;
}) {
  const [mode, setMode] = React.useState<"companion" | "document_reader">(
    defaultMode
  );
  const [message, setMessage] = React.useState(initialText);
  const [includeMyRecords, setIncludeMyRecords] = React.useState(false);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [saveToVault, setSaveToVault] = React.useState(false);
  const [documentType, setDocumentType] = React.useState<string>("lab_report");
  const [isDragging, setIsDragging] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [response, setResponse] = React.useState<EleehiaAIResponse | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (!selectedFile || !selectedFile.type.startsWith("image/")) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [selectedFile]);

  function handleFileSelection(file: File | null | undefined) {
    setError(null);
    if (!file) return;

    if (!ACCEPTED_MIMES.includes(file.type)) {
      setError(
        "Unsupported file format. Please upload a PDF, JPG, PNG, or WebP file."
      );
      return;
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      setError("File must be smaller than 10 MB.");
      return;
    }

    setSelectedFile(file);
  }

  function clearSelectedFile() {
    setSelectedFile(null);
    setSaveToVault(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function submitPrompt(
    promptText: string,
    activeMode = mode,
    attachedFile: File | null = selectedFile
  ) {
    setError(null);
    setLoading(true);

    try {
      let res: Response;

      if (attachedFile) {
        const formData = new FormData();
        formData.append("mode", activeMode);
        formData.append("message", promptText.trim());
        formData.append("includeMyRecords", String(includeMyRecords));
        formData.append("saveToVault", String(saveToVault));
        formData.append("documentType", documentType);
        formData.append("file", attachedFile);

        res = await fetch("/api/ai/companion", {
          method: "POST",
          body: formData,
        });
      } else {
        res = await fetch("/api/ai/companion", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: activeMode,
            message: promptText,
            includeMyRecords,
          }),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to get Eleehia AI response.");
        setLoading(false);
        return;
      }

      const aiResponse = data as EleehiaAIResponse;
      setResponse(aiResponse);

      if (aiResponse.uploadedDocument?.savedToVault && onDocumentSaved) {
        onDocumentSaved();
      }
    } catch {
      setError("Network error while contacting Eleehia AI.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() && !selectedFile) return;
    void submitPrompt(message, mode, selectedFile);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    handleFileSelection(droppedFile);
  }

  const canSubmit = Boolean(message.trim() || selectedFile) && !loading;

  return (
    <div className="space-y-6">
      <Card className="border-slate-200/90">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="ai">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Evidence-Based Health Guide
                </Badge>
              </div>
              <CardTitle>
                {mode === "companion"
                  ? "Ask a Health Question"
                  : "Understand a Lab Report or Prescription"}
              </CardTitle>
              <CardDescription>
                Type your question, paste lab lines, or upload a medical
                document or photo (PDF, JPG, PNG, WebP) for a clear
                plain-English explanation.
              </CardDescription>
            </div>

            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setMode("companion")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === "companion"
                    ? "bg-white text-emerald-800 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Health Companion
              </button>
              <button
                type="button"
                onClick={() => setMode("document_reader")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  mode === "document_reader"
                    ? "bg-white text-emerald-800 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Document Reader
              </button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                selectedFile
                  ? "Optional: ask a specific question about your uploaded document or image..."
                  : mode === "companion"
                    ? "Describe your question, symptom context, or medical term you want explained..."
                    : "Paste lab result lines (e.g., Haemoglobin: 12.6 g/dL, Fasting Glucose: 92 mg/dL, LDL: 134 mg/dL) or upload a report below..."
              }
              className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            />

            {/* Document & Image Upload Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-xl border border-dashed p-4 transition ${
                isDragging
                  ? "border-[#2E6B4E] bg-[#EAF3EE]/60"
                  : "border-slate-300 bg-[#FAFBF9]"
              }`}
            >
              <input
                ref={fileInputRef}
                id="eleehia-ai-file-upload"
                type="file"
                accept=".pdf,image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileSelection(e.target.files?.[0])}
                className="sr-only"
              />

              {!selectedFile ? (
                <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#2E6B4E] shadow-2xs ring-1 ring-slate-200">
                      <UploadCloud className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-slate-800">
                        Attach a medical document or photo (optional)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        PDF, JPG, PNG, or WebP · up to 10 MB · Drag &amp; drop
                        or browse from your device
                      </p>
                    </div>
                  </div>

                  <label
                    htmlFor="eleehia-ai-file-upload"
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition hover:border-[#C6DFD2] hover:bg-[#EAF3EE]/50"
                  >
                    <Paperclip
                      className="h-3.5 w-3.5 text-[#2E6B4E]"
                      aria-hidden="true"
                    />
                    Choose File
                  </label>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C6DFD2] bg-white p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {previewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={previewUrl}
                          alt="Uploaded medical image preview"
                          className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#EAF3EE] text-[#2E6B4E]">
                          {selectedFile.type.startsWith("image/") ? (
                            <FileImage className="h-5 w-5" aria-hidden="true" />
                          ) : (
                            <FileText className="h-5 w-5" aria-hidden="true" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {selectedFile.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {selectedFile.type === "application/pdf"
                            ? "PDF Document"
                            : "Image"}{" "}
                          · {formatFileSize(selectedFile.size)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={clearSelectedFile}
                      aria-label="Remove attached file"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Patient choice: whether to save the uploaded file to private Supabase vault */}
                  <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700 select-none">
                      <input
                        type="checkbox"
                        checked={saveToVault}
                        onChange={(e) => setSaveToVault(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-[#2E6B4E] focus:ring-[#2E6B4E]"
                      />
                      <span className="inline-flex items-center gap-1.5">
                        <Lock
                          className="h-3.5 w-3.5 text-[#2E6B4E]"
                          aria-hidden="true"
                        />
                        Save this file privately to my Medical Documents vault
                      </span>
                    </label>

                    {saveToVault && (
                      <select
                        aria-label="Document category"
                        value={documentType}
                        onChange={(e) => setDocumentType(e.target.value)}
                        className="h-9 rounded-lg border border-slate-200 bg-[#FAFBF9] px-2.5 text-xs font-medium text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E]"
                      >
                        {DOCUMENT_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeMyRecords}
                    onChange={(e) => setIncludeMyRecords(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#2E6B4E] focus:ring-[#2E6B4E]"
                  />
                  <span>
                    Include my saved health records for a more tailored answer
                  </span>
                </label>
                <p className="text-[11px] text-slate-500">
                  Files are processed privately on our server.{" "}
                  <Link
                    href="/third-party-disclosure"
                    className="text-[#2E6B4E] underline underline-offset-2 hover:text-[#1D4E38]"
                  >
                    Third-Party Disclosure
                  </Link>
                </p>
              </div>
              <Button
                type="submit"
                className="bg-[#2E6B4E] hover:bg-[#24553E]"
                disabled={!canSubmit}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {loading
                  ? selectedFile
                    ? "Reading file..."
                    : "Checking..."
                  : selectedFile
                    ? "Read & Explain"
                    : "Explain"}
              </Button>
            </div>
          </form>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500">
              Try a sample query:
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setMessage(sample);
                    void submitPrompt(sample, mode, null);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/60 transition cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Structured AI Output */}
      {response && (
        <Card
          className={
            response.redFlagDetected
              ? "border-rose-300 bg-rose-50/40"
              : "border-emerald-200"
          }
        >
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {response.redFlagDetected ? (
                  <AlertTriangle
                    className="h-5 w-5 text-rose-600"
                    aria-hidden="true"
                  />
                ) : (
                  <Sparkles
                    className="h-5 w-5 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                )}
                <CardTitle>{response.headline}</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <ProvenanceBadge provenance={response.provenanceTag} />
              </div>
            </div>
            <CardDescription className="text-slate-700 pt-1">
              {response.summary}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {response.uploadedDocument && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/60 px-3.5 py-2.5 text-xs text-[#1D4E38]">
                <span className="inline-flex items-center gap-2 font-medium">
                  <FileText className="h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
                  Analysed file: {response.uploadedDocument.fileName} (
                  {formatFileSize(response.uploadedDocument.sizeBytes)})
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px]">
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {response.uploadedDocument.vaultNotice}
                </span>
              </div>
            )}

            {/* Key Findings */}
            <div className="space-y-2.5">
              <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Structured Breakdown
              </h4>
              <div className="grid gap-3 sm:grid-cols-2">
                {response.keyFindings.map((finding, idx) => (
                  <div
                    key={`${finding.label}-${idx}`}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {finding.label}
                      </p>
                      <Badge
                        variant={
                          finding.status === "urgent"
                            ? "destructive"
                            : finding.status === "attention"
                              ? "warning"
                              : finding.status === "normal"
                                ? "default"
                                : "info"
                        }
                      >
                        {finding.value || finding.status}
                      </Badge>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {finding.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Questions for Doctor + Next Steps */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <HelpCircle
                    className="h-3.5 w-3.5 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                  Questions to Ask Your Doctor
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {response.questionsForDoctor.map((q) => (
                    <li key={q} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#2E6B4E] shrink-0" />
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-[#2E6B4E]"
                    aria-hidden="true"
                  />
                  Recommended Next Steps
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {response.nextSteps.map((step) => (
                    <li key={step} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#2E6B4E] shrink-0" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {response.evidenceSources && response.evidenceSources.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5">
                <p className="clinical-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Clinical Evidence Sources Cited
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {response.evidenceSources.map((src) => (
                    <Badge key={src} variant="secondary">
                      {src}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
              <strong>Clinical Safety Notice:</strong>{" "}
              {response.safetyDisclaimer}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
