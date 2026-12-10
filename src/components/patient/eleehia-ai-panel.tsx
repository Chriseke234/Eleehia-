"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  HelpCircle,
  Lock,
  Send,
  ShieldAlert,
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
import {
  type AttachedMedicalDocument,
  formatDocumentFileSize,
  MedicalDocumentCapture,
} from "@/components/patient/medical-document-capture";

const QUICK_PROMPTS = [
  "My lab result shows Haemoglobin 10.4 g/dL, Fasting Glucose 118 mg/dL, Creatinine 1.5 mg/dL, and LDL 138 mg/dL. Explain these.",
  "I have fever and chills — should I get a Malaria RDT or a Widal test for typhoid?",
  "Can I take Lisinopril or Ibuprofen during pregnancy?",
  "What should someone with Sickle Cell genotype SS watch out for?",
];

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
  const [attachedDoc, setAttachedDoc] =
    React.useState<AttachedMedicalDocument | null>(null);
  const [saveToVault, setSaveToVault] = React.useState(false);
  const [documentType, setDocumentType] = React.useState<string>("lab_report");
  const [documentTitle, setDocumentTitle] = React.useState<string>("");
  const [loading, setLoading] = React.useState(false);
  const [savingVaultOnly, setSavingVaultOnly] = React.useState(false);
  const [vaultSavedNotice, setVaultSavedNotice] = React.useState<string | null>(
    null
  );
  const [error, setError] = React.useState<string | null>(null);
  const [response, setResponse] = React.useState<EleehiaAIResponse | null>(null);

  function clearSelectedFile() {
    setAttachedDoc(null);
    setSaveToVault(false);
    setDocumentTitle("");
  }

  async function handleSaveDirectlyToVault() {
    if (!attachedDoc) return;
    setError(null);
    setVaultSavedNotice(null);
    setSavingVaultOnly(true);

    try {
      const formData = new FormData();
      formData.append("file", attachedDoc.file);
      formData.append("documentType", documentType);
      formData.append("captureSource", attachedDoc.captureSource);
      if (documentTitle.trim()) {
        formData.append("title", documentTitle.trim());
      }

      const res = await fetch("/api/patient/documents", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save this medical report right now.");
        return;
      }

      setVaultSavedNotice(
        data.notice || "Saved privately to your Medical Documents vault."
      );
      clearSelectedFile();
      if (onDocumentSaved) {
        onDocumentSaved();
      }
    } catch {
      setError("Network error while saving your medical document.");
    } finally {
      setSavingVaultOnly(false);
    }
  }

  async function submitPrompt(
    promptText: string,
    activeMode = mode,
    attached: AttachedMedicalDocument | null = attachedDoc
  ) {
    setError(null);
    setVaultSavedNotice(null);
    setLoading(true);

    try {
      let res: Response;

      if (attached) {
        const formData = new FormData();
        formData.append("mode", activeMode);
        formData.append("message", promptText.trim());
        formData.append("includeMyRecords", String(includeMyRecords));
        formData.append("saveToVault", String(saveToVault));
        formData.append("documentType", documentType);
        formData.append("captureSource", attached.captureSource);
        formData.append("file", attached.file);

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
        setError(data.error || "Unable to process your request right now.");
        setLoading(false);
        return;
      }

      const aiResponse = data as EleehiaAIResponse;
      setResponse(aiResponse);

      if (aiResponse.uploadedDocument?.savedToVault && onDocumentSaved) {
        onDocumentSaved();
      }
    } catch {
      setError("Network error while processing your request.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() && !attachedDoc) return;
    void submitPrompt(message, mode, attachedDoc);
  }

  const busy = loading || savingVaultOnly;
  const canSubmit = Boolean(message.trim() || attachedDoc) && !busy;

  return (
    <div className="space-y-6">
      <Card className="border-slate-200/90">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
                Evidence-Based Health Guide
              </p>
              <CardTitle>
                {mode === "companion"
                  ? "Ask a Health Question"
                  : "Understand a Lab Report or Prescription"}
              </CardTitle>
              <CardDescription>
                Type your question, paste lab lines, upload a report from your
                device, take a photo, or scan a paper document for a clear
                plain-English explanation or private vault storage.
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
                attachedDoc
                  ? "Optional: ask a specific question about your uploaded or scanned document..."
                  : mode === "companion"
                    ? "Describe your question, symptom context, or medical term you want explained..."
                    : "Paste lab result lines (e.g., Haemoglobin: 12.6 g/dL, Fasting Glucose: 92 mg/dL, LDL: 134 mg/dL) or upload/scan a report below..."
              }
              className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            />

            {/* Unified Device Upload, Camera Photo & Guided Document Scanner */}
            <MedicalDocumentCapture
              attached={attachedDoc}
              onAttach={(doc) => {
                setAttachedDoc(doc);
                setVaultSavedNotice(null);
              }}
              onClear={clearSelectedFile}
              onValidationError={setError}
              documentType={documentType}
              onDocumentTypeChange={setDocumentType}
              saveToVault={saveToVault}
              onSaveToVaultChange={setSaveToVault}
              showVaultToggle={true}
              title={documentTitle}
              onTitleChange={setDocumentTitle}
              showTitleInput={true}
            />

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
              <div className="flex flex-wrap items-center gap-2">
                {attachedDoc && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleSaveDirectlyToVault()}
                    disabled={busy}
                  >
                    <Lock className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
                    {savingVaultOnly ? "Saving..." : "Save to Vault Only"}
                  </Button>
                )}
                <Button
                  type="submit"
                  className="bg-[#2E6B4E] hover:bg-[#24553E]"
                  disabled={!canSubmit}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {loading
                    ? attachedDoc
                      ? "Reading file..."
                      : "Checking..."
                    : attachedDoc
                      ? "Read & Explain"
                      : "Explain"}
                </Button>
              </div>
            </div>
          </form>

          {vaultSavedNotice && (
            <div className="flex items-center gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/70 p-3 text-xs font-medium text-[#1D4E38]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
              <span>{vaultSavedNotice}</span>
            </div>
          )}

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
                  <FileText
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
                  {formatDocumentFileSize(response.uploadedDocument.sizeBytes)})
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
