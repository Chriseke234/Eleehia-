"use client";

import {
  CheckCircle2,
  FileText,
  HelpCircle,
  Lock,
} from "lucide-react";
import type { EleehiaAIResponse } from "@/modules/ai/engine";
import { Badge } from "@/components/ui/badge";
import { formatDocumentFileSize } from "@/components/patient/medical-document-capture";

/**
 * Shared structured response sections rendered in both:
 * - HealthIntelligenceWorkspace (/patient/ai-companion)
 * - EleehiaAIPanel (/patient/documents)
 * Eliminates duplicated findings, doctor questions, next steps, guidelines,
 * and uploaded-document notice markup.
 */
export function HealthGuidanceUploadedBanner({
  uploadedDocument,
}: {
  uploadedDocument: NonNullable<EleehiaAIResponse["uploadedDocument"]>;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/60 px-3.5 py-2 text-xs text-[#1D4E38]">
      <span className="inline-flex items-center gap-2 font-medium">
        <FileText className="h-3.5 w-3.5 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
        Analysed file: {uploadedDocument.fileName} (
        {formatDocumentFileSize(uploadedDocument.sizeBytes)})
      </span>
      <span className="inline-flex items-center gap-1.5 text-[11px]">
        <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
        {uploadedDocument.vaultNotice}
      </span>
    </div>
  );
}

export function HealthGuidanceFindingsGrid({
  findings,
  heading,
}: {
  findings: EleehiaAIResponse["keyFindings"];
  heading?: string;
}) {
  if (findings.length === 0) return null;

  return (
    <div className="space-y-2.5">
      {heading && (
        <h4 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          {heading}
        </h4>
      )}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {findings.map((finding, idx) => (
          <div
            key={`${finding.label}-${idx}`}
            className="rounded-2xl border border-slate-200/90 bg-white p-3.5 space-y-1"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-900">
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
  );
}

export function HealthGuidanceActionColumns({
  questionsForDoctor,
  nextSteps,
}: {
  questionsForDoctor: string[];
  nextSteps: string[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-2">
        <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <CheckCircle2
            className="h-3.5 w-3.5 text-[#2E6B4E]"
            aria-hidden="true"
          />
          Recommended Next Steps
        </h4>
        <ol className="list-decimal space-y-1.5 pl-4 text-xs text-slate-700">
          {nextSteps.map((step) => (
            <li key={step} className="leading-relaxed">
              {step}
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-2">
        <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <HelpCircle
            className="h-3.5 w-3.5 text-[#2E6B4E]"
            aria-hidden="true"
          />
          Questions for Your Doctor
        </h4>
        <ul className="space-y-1.5 text-xs text-slate-700">
          {questionsForDoctor.map((q) => (
            <li key={q} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2E6B4E]" />
              <span className="leading-relaxed">{q}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function HealthGuidanceFooter({
  evidenceSources,
  safetyDisclaimer,
  compact = false,
}: {
  evidenceSources?: string[];
  safetyDisclaimer: string;
  compact?: boolean;
}) {
  return (
    <div className="space-y-2.5">
      {evidenceSources && evidenceSources.length > 0 && (
        <div
          className={
            compact
              ? "flex flex-wrap items-center gap-1.5"
              : "rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5"
          }
        >
          <span
            className={
              compact
                ? "text-[11px] font-medium text-slate-500"
                : "clinical-mono block text-[11px] font-semibold uppercase tracking-wider text-slate-500"
            }
          >
            Clinical Guidelines Referenced{compact ? ":" : ""}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {evidenceSources.map((src) => (
              <Badge key={src} variant="secondary">
                {src}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {compact ? (
        <p className="text-[11px] leading-relaxed text-slate-500">
          {safetyDisclaimer}
        </p>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
          <strong>Clinical Safety Notice:</strong> {safetyDisclaimer}
        </div>
      )}
    </div>
  );
}
