"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  FileImage,
  FileText,
  Lock,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import type { PatientSnapshot } from "@/modules/health-records/service";
import { formatClinicalDate } from "@/lib/utilities/format";
import { ProvenanceBadge } from "@/components/shared/provenance-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type AttachedMedicalDocument,
  MedicalDocumentCapture,
} from "@/components/patient/medical-document-capture";

/**
 * Private Medical Documents Vault (/patient/documents).
 * Dedicated solely to uploading, photographing, scanning, storing, and viewing
 * private medical files. Explanations hand off cleanly to the single Health Guide
 * (/patient/ai-companion) so there is never a duplicate chat/companion screen.
 */
export function DocumentReaderWorkspace({
  documents,
}: {
  documents: PatientSnapshot["documents"];
}) {
  const router = useRouter();
  const [attachedDoc, setAttachedDoc] =
    React.useState<AttachedMedicalDocument | null>(null);
  const [documentType, setDocumentType] = React.useState("lab_report");
  const [title, setTitle] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [savedNotice, setSavedNotice] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [openingDocId, setOpeningDocId] = React.useState<string | null>(null);

  async function handleSaveToVault(e: React.FormEvent) {
    e.preventDefault();
    if (!attachedDoc) return;

    setError(null);
    setSavedNotice(null);
    setSaving(true);

    try {
      const formData = new FormData();
      formData.append("file", attachedDoc.file);
      formData.append("documentType", documentType);
      formData.append("captureSource", attachedDoc.captureSource);
      if (title.trim()) {
        formData.append("title", title.trim());
      }

      const res = await fetch("/api/patient/documents", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to save this medical document right now.");
        return;
      }

      setSavedNotice(
        data.notice || "Saved privately to your Medical Documents vault."
      );
      setAttachedDoc(null);
      setTitle("");
      router.refresh();
    } catch {
      setError("Network error while saving your medical document.");
    } finally {
      setSaving(false);
    }
  }

  async function handleViewOriginal(docId: string) {
    setError(null);
    setOpeningDocId(docId);
    try {
      const res = await fetch(
        `/api/patient/documents?id=${encodeURIComponent(docId)}`
      );
      const data = await res.json();
      if (!res.ok || !data.signedUrl) {
        setError(
          data.error || "Unable to open this saved medical document right now."
        );
        return;
      }
      window.open(data.signedUrl as string, "_blank", "noopener,noreferrer");
    } catch {
      setError("Network error while opening your saved document.");
    } finally {
      setOpeningDocId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Direct Vault Upload, Camera Photo & Guided Document Scanner */}
      <Card className="border-slate-200/90">
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
                Private Document Vault
              </p>
              <CardTitle>Add a Medical Report or Prescription</CardTitle>
              <CardDescription>
                Upload a PDF or image from your device, take a photo, or scan a
                multi-page paper report to store privately in your Eleehia
                vault.
              </CardDescription>
            </div>
            <Link
              href="/patient/ai-companion"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/70 px-3.5 text-xs font-semibold text-[#1D4E38] transition-colors hover:bg-[#EAF3EE]"
            >
              <Stethoscope className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
              Open Health Guide
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveToVault} className="space-y-4">
            <MedicalDocumentCapture
              attached={attachedDoc}
              onAttach={(doc) => {
                setAttachedDoc(doc);
                setSavedNotice(null);
              }}
              onClear={() => {
                setAttachedDoc(null);
                setTitle("");
              }}
              onValidationError={setError}
              documentType={documentType}
              onDocumentTypeChange={setDocumentType}
              showVaultToggle={false}
              title={title}
              onTitleChange={setTitle}
              showTitleInput={true}
            />

            {attachedDoc && (
              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-[#2E6B4E] hover:bg-[#24553E]"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  {saving ? "Saving to Vault..." : "Save to Private Vault"}
                </Button>
              </div>
            )}

            {savedNotice && (
              <div className="flex items-center gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/70 p-3 text-xs font-medium text-[#1D4E38]">
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-[#2E6B4E]"
                  aria-hidden="true"
                />
                <span>{savedNotice}</span>
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Saved Documents Grid */}
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
          Saved Medical Documents ({documents.length})
        </p>

        {documents.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {documents.map((doc) => {
              const isImage = doc.mimeType?.startsWith("image/");
              const explainPrompt = doc.rawSampleText
                ? `Please explain this saved report (${doc.title}): ${doc.rawSampleText}`
                : `Help me understand my saved ${doc.documentType}: ${doc.title}`;

              return (
                <Card key={doc.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                          {isImage ? (
                            <FileImage className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <FileText className="h-4 w-4" aria-hidden="true" />
                          )}
                        </div>
                        <div>
                          <CardTitle className="text-sm">{doc.title}</CardTitle>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {doc.documentType} · {doc.sourceInstitution}
                          </p>
                        </div>
                      </div>
                      <ProvenanceBadge provenance={doc.provenance} />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Lock
                          className="h-3.5 w-3.5 text-[#2E6B4E]"
                          aria-hidden="true"
                        />
                        Private File · {doc.fileSizeLabel}
                      </span>
                      <span className="tabular-nums">
                        {formatClinicalDate(doc.uploadedAt)}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        disabled={openingDocId === doc.id}
                        onClick={() => void handleViewOriginal(doc.id)}
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        {openingDocId === doc.id ? "Opening..." : "View File"}
                      </Button>
                      <Link
                        href={`/patient/ai-companion?prompt=${encodeURIComponent(
                          explainPrompt
                        )}`}
                        className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#EAF3EE] px-3 text-xs font-semibold text-[#1D4E38] transition-colors hover:bg-[#D8EAE0]"
                      >
                        <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
                        Explain in Health Guide
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="border-dashed border-slate-300 bg-[#FAFBF9]">
            <CardContent className="p-6 text-center text-xs text-slate-600">
              No medical documents saved in your private vault yet. Upload a
              file, take a photo, or scan a paper report above to keep it stored
              securely.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
