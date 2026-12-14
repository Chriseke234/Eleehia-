"use client";

import * as React from "react";
import {
  Camera,
  FileImage,
  FileText,
  Lock,
  Paperclip,
  ScanLine,
  UploadCloud,
  X,
} from "lucide-react";
import type { DocumentCaptureSource } from "@/modules/health-records/document-upload";
import { DocumentScannerModal } from "@/components/patient/document-scanner-modal";
import { SelectDropdown } from "@/components/ui/select-dropdown";
import { ToggleSwitch } from "@/components/ui/toggle-switch";

export const MAX_MEDICAL_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
export const ACCEPTED_MEDICAL_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const DOCUMENT_TYPE_OPTIONS = [
  { value: "lab_report", label: "Lab Report" },
  { value: "prescription", label: "Prescription" },
  { value: "imaging_report", label: "Imaging / Scan Report" },
  { value: "discharge_summary", label: "Discharge Summary" },
  { value: "immunisation_card", label: "Immunisation Card" },
  { value: "other", label: "Other Medical Document" },
] as const;

export function formatDocumentFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function captureSourceLabel(
  source: DocumentCaptureSource,
  pageCount: number
): string {
  if (source === "document_scan") {
    return pageCount > 1
      ? `Scanned PDF (${pageCount} pages)`
      : "Scanned document";
  }
  if (source === "camera_photo") return "Camera photo";
  return "Uploaded from device";
}

export interface AttachedMedicalDocument {
  file: File;
  captureSource: DocumentCaptureSource;
  pageCount: number;
}

export interface MedicalDocumentCaptureProps {
  attached: AttachedMedicalDocument | null;
  onAttach: (doc: AttachedMedicalDocument) => void;
  onClear: () => void;
  onValidationError: (message: string | null) => void;
  documentType: string;
  onDocumentTypeChange: (value: string) => void;
  saveToVault?: boolean;
  onSaveToVaultChange?: (value: boolean) => void;
  showVaultToggle?: boolean;
  title?: string;
  onTitleChange?: (value: string) => void;
  showTitleInput?: boolean;
  compact?: boolean;
}

/**
 * Unified, responsive medical report input supporting:
 * 1. Device file upload (drag & drop or browse PDF, JPG, PNG, WebP)
 * 2. Live camera photo capture
 * 3. Guided single- or multi-page document scanning
 */
export function MedicalDocumentCapture({
  attached,
  onAttach,
  onClear,
  onValidationError,
  documentType,
  onDocumentTypeChange,
  saveToVault = false,
  onSaveToVaultChange,
  showVaultToggle = true,
  title = "",
  onTitleChange,
  showTitleInput = false,
  compact = false,
}: MedicalDocumentCaptureProps) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const inputId = React.useId();

  const [isDragging, setIsDragging] = React.useState(false);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [scannerMode, setScannerMode] = React.useState<"photo" | "scan" | null>(
    null
  );

  React.useEffect(() => {
    if (!attached?.file || !attached.file.type.startsWith("image/")) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(attached.file);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [attached]);

  function validateAndAttach(
    file: File | null | undefined,
    captureSource: DocumentCaptureSource,
    pageCount = 1
  ) {
    onValidationError(null);
    if (!file) return;

    if (!ACCEPTED_MEDICAL_MIMES.includes(file.type)) {
      onValidationError(
        "Unsupported file format. Please upload a PDF, JPG, PNG, or WebP file."
      );
      return;
    }

    if (file.size <= 0 || file.size > MAX_MEDICAL_UPLOAD_BYTES) {
      onValidationError("File must be smaller than 10 MB.");
      return;
    }

    onAttach({ file, captureSource, pageCount });
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    validateAndAttach(droppedFile, "device_upload", 1);
  }

  function handleClear() {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onClear();
  }

  return (
    <>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border border-dashed transition ${
          compact ? "p-3.5" : "p-4"
        } ${
          isDragging
            ? "border-[#2E6B4E] bg-[#EAF3EE]/60"
            : "border-slate-300 bg-[#FAFBF9]"
        }`}
      >
        <input
          ref={fileInputRef}
          id={inputId}
          type="file"
          accept=".pdf,image/jpeg,image/png,image/webp"
          onChange={(e) => {
            validateAndAttach(e.target.files?.[0], "device_upload", 1);
            e.target.value = "";
          }}
          className="sr-only"
        />

        {!attached ? (
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#2E6B4E] shadow-2xs ring-1 ring-slate-200">
                <UploadCloud className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-slate-800">
                  Upload, photograph, or scan a medical report
                </p>
                <p className="text-[11px] text-slate-500">
                  PDF, JPG, PNG, or WebP · up to 10 MB · Drag &amp; drop a file
                  or use your camera below
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <label
                htmlFor={inputId}
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition hover:border-[#C6DFD2] hover:bg-[#EAF3EE]/50"
              >
                <Paperclip
                  className="h-3.5 w-3.5 text-[#2E6B4E]"
                  aria-hidden="true"
                />
                Upload from Device
              </label>

              <button
                type="button"
                onClick={() => setScannerMode("photo")}
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 transition hover:border-[#C6DFD2] hover:bg-[#EAF3EE]/50"
              >
                <Camera
                  className="h-3.5 w-3.5 text-[#2E6B4E]"
                  aria-hidden="true"
                />
                Take a Photo
              </button>

              <button
                type="button"
                onClick={() => setScannerMode("scan")}
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/70 px-3.5 text-xs font-semibold text-[#1D4E38] transition hover:bg-[#EAF3EE]"
              >
                <ScanLine
                  className="h-3.5 w-3.5 text-[#2E6B4E]"
                  aria-hidden="true"
                />
                Scan Document
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C6DFD2] bg-white p-3">
              <div className="flex min-w-0 items-center gap-3">
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt="Attached medical report preview"
                    className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#EAF3EE] text-[#2E6B4E]">
                    {attached.file.type.startsWith("image/") ? (
                      <FileImage className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <FileText className="h-5 w-5" aria-hidden="true" />
                    )}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {attached.file.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {captureSourceLabel(
                      attached.captureSource,
                      attached.pageCount
                    )}{" "}
                    · {formatDocumentFileSize(attached.file.size)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClear}
                aria-label="Remove attached medical report"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {(showVaultToggle || showTitleInput) && (
              <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-white p-3">
                {showTitleInput && onTitleChange && (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => onTitleChange(e.target.value)}
                      placeholder="Optional report title (e.g. Lagos Lab CBC)"
                      className="h-9 rounded-lg border border-slate-200 bg-[#FAFBF9] px-3 text-xs text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E]"
                    />
                    <SelectDropdown
                      ariaLabel="Document category"
                      size="sm"
                      value={documentType}
                      onChange={onDocumentTypeChange}
                      options={DOCUMENT_TYPE_OPTIONS}
                    />
                  </div>
                )}

                {showVaultToggle && onSaveToVaultChange && (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="inline-flex items-center gap-2.5 text-xs text-slate-700 select-none">
                      <ToggleSwitch
                        id="save-copy-to-vault-toggle"
                        size="sm"
                        checked={saveToVault}
                        onChange={onSaveToVaultChange}
                        ariaLabel="Also save privately to my Medical Documents"
                      />
                      <label
                        htmlFor="save-copy-to-vault-toggle"
                        className="inline-flex cursor-pointer items-center gap-1.5"
                      >
                        <Lock
                          className="h-3.5 w-3.5 text-[#2E6B4E]"
                          aria-hidden="true"
                        />
                        Also save privately to my Medical Documents
                      </label>
                    </div>

                    {!showTitleInput && (
                      <SelectDropdown
                        ariaLabel="Document category"
                        size="sm"
                        value={documentType}
                        onChange={onDocumentTypeChange}
                        options={DOCUMENT_TYPE_OPTIONS}
                        className="sm:w-52"
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <DocumentScannerModal
        open={scannerMode !== null}
        mode={scannerMode ?? "scan"}
        onClose={() => setScannerMode(null)}
        onComplete={({ file, captureSource, pageCount }) => {
          validateAndAttach(file, captureSource, pageCount);
        }}
      />
    </>
  );
}
