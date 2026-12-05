"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  HelpCircle,
  Send,
  ShieldAlert,
  Sparkles,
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

const QUICK_PROMPTS = [
  "My lab result shows Haemoglobin 10.4 g/dL, Fasting Glucose 118 mg/dL, Creatinine 1.5 mg/dL, and LDL 138 mg/dL. Explain these.",
  "I have fever and chills — should I get a Malaria RDT or a Widal test for typhoid?",
  "Can I take Lisinopril or Ibuprofen during pregnancy?",
  "What should someone with Sickle Cell genotype SS watch out for?",
];

export function EleehiaAIPanel({
  defaultMode = "companion",
  initialText = "",
}: {
  defaultMode?: "companion" | "document_reader";
  initialText?: string;
}) {
  const [mode, setMode] = React.useState<"companion" | "document_reader">(
    defaultMode
  );
  const [message, setMessage] = React.useState(initialText);
  const [includeMyRecords, setIncludeMyRecords] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [response, setResponse] = React.useState<EleehiaAIResponse | null>(null);

  async function submitPrompt(promptText: string, activeMode = mode) {
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/ai/companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: activeMode,
          message: promptText,
          includeMyRecords,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to get Eleehia AI response.");
        setLoading(false);
        return;
      }
      setResponse(data as EleehiaAIResponse);
    } catch {
      setError("Network error while contacting Eleehia AI.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    void submitPrompt(message);
  }

  return (
    <div className="space-y-6">
      <Card className="border-teal-200/80">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="ai">
                  <Sparkles className="h-3 w-3" />
                  Evidence-Based Health Guide
                </Badge>
              </div>
              <CardTitle>
                {mode === "companion"
                  ? "Ask a Health Question"
                  : "Understand a Lab Report or Prescription"}
              </CardTitle>
              <CardDescription>
                Type your question, symptoms, or paste lines from a lab report
                to get a clear, everyday explanation.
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
          <form onSubmit={handleSubmit} className="space-y-3">
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                mode === "companion"
                  ? "Describe your question, symptom context, or medical term you want explained..."
                  : "Paste lab result lines (e.g., Haemoglobin: 12.6 g/dL, Fasting Glucose: 92 mg/dL, LDL: 134 mg/dL)..."
              }
              className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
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
              <Button
                type="submit"
                className="bg-[#2E6B4E] hover:bg-[#24553E]"
                disabled={loading || !message.trim()}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {loading ? "Checking..." : "Explain"}
              </Button>
            </div>
          </form>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <ShieldAlert className="h-4 w-4 shrink-0" />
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
                    void submitPrompt(sample);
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
                  <AlertTriangle className="h-5 w-5 text-rose-600" />
                ) : (
                  <Sparkles className="h-5 w-5 text-emerald-600" />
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
            {/* Key Findings */}
            <div className="space-y-2.5">
              <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <FileText className="h-3.5 w-3.5" />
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
                  <HelpCircle className="h-3.5 w-3.5 text-emerald-600" />
                  Questions to Ask Your Doctor
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {response.questionsForDoctor.map((q) => (
                    <li key={q} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                  Recommended Next Steps
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {response.nextSteps.map((step) => (
                    <li key={step} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-teal-600 shrink-0" />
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
