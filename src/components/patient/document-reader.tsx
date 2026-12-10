"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FileText, Lock, Sparkles } from "lucide-react";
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

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        {documents.map((doc) => (
          <Card key={doc.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <FileText className="h-4 w-4" />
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
                  <Lock className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
                  Private File · {doc.fileSizeLabel}
                </span>
                <span className="tabular-nums">{formatClinicalDate(doc.uploadedAt)}</span>
              </div>
              <Button
                variant="subtle"
                size="sm"
                className="w-full"
                onClick={() => {
                  setSelectedText(doc.rawSampleText);
                  setSelectedKey((k) => k + 1);
                }}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Explain This Report
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <EleehiaAIPanel
        key={selectedKey}
        defaultMode="document_reader"
        initialText={selectedText}
        onDocumentSaved={() => router.refresh()}
      />
    </div>
  );
}
