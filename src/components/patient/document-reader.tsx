"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, FileImage, FileText, Lock, ShieldAlert } from "lucide-react";
import type { PatientSnapshot } from "@/modules/health-records/service";
import { formatClinicalDate } from "@/lib/utilities/format";
import { ProvenanceBadge } from "@/components/shared/provenance-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EleehiaAIPanel } from "@/components/patient/eleehia-ai-panel";

export function DocumentReaderWorkspace({
  documents,
}: {
  documents: PatientSnapshot["documents"];
}) {
  const router = useRouter();
  const [selectedText, setSelectedText] = React.useState(
    documents[0]?.rawSampleText ?? ""
  );
  const [selectedKey, setSelectedKey] = React.useState(0);
  const [openingDocId, setOpeningDocId] = React.useState<string | null>(null);
  const [viewError, setViewError] = React.useState<string | null>(null);

  async function handleViewOriginal(docId: string) {
    setViewError(null);
    setOpeningDocId(docId);
    try {
      const res = await fetch(
        `/api/patient/documents?id=${encodeURIComponent(docId)}`
      );
      const data = await res.json();
      if (!res.ok || !data.signedUrl) {
        setViewError(
          data.error || "Unable to open this saved medical document right now."
        );
        return;
      }
      window.open(data.signedUrl as string, "_blank", "noopener,noreferrer");
    } catch {
      setViewError("Network error while opening your saved document.");
    } finally {
      setOpeningDocId(null);
    }
  }

  return (
    <div className="space-y-6">
      {viewError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{viewError}</span>
        </div>
      )}

      {documents.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {documents.map((doc) => {
            const isImage = doc.mimeType?.startsWith("image/");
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
                    <Button
                      variant="subtle"
                      size="sm"
                      className="w-full"
                      onClick={() => {
                        setSelectedText(doc.rawSampleText);
                        setSelectedKey((k) => k + 1);
                      }}
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      Explain Report
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="border-dashed border-slate-300 bg-[#FAFBF9]">
          <CardContent className="p-6 text-center text-xs text-slate-600">
            No medical reports saved in your private vault yet. Upload a file
            from your device, take a photo, or scan a paper report below to save
            it or get a plain-English explanation.
          </CardContent>
        </Card>
      )}

      <EleehiaAIPanel
        key={selectedKey}
        defaultMode="document_reader"
        initialText={selectedText}
        onDocumentSaved={() => router.refresh()}
      />
    </div>
  );
}
