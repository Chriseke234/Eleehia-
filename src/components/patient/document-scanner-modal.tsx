"use client";

import * as React from "react";
import {
  Camera,
  Check,
  Crop,
  FilePlus2,
  RefreshCw,
  RotateCw,
  ScanLine,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import {
  canvasToJpegPage,
  type CropInsets,
  DEFAULT_CROP_INSETS,
  packageScannedPagesToFile,
  renderProcessedScanCanvas,
  type RotationDegrees,
  type ScanFilterPreset,
  type ScanPageInput,
} from "@/lib/documents/scan-processor";
import type { DocumentCaptureSource } from "@/modules/health-records/document-upload";
import { Button } from "@/components/ui/button";

interface CapturedPageEntry {
  id: string;
  page: ScanPageInput;
  previewUrl: string;
}

export interface DocumentScannerModalProps {
  open: boolean;
  mode: "photo" | "scan";
  onClose: () => void;
  onComplete: (result: {
    file: File;
    captureSource: Exclude<DocumentCaptureSource, "device_upload">;
    pageCount: number;
  }) => void;
}

const FILTER_OPTIONS: Array<{ value: ScanFilterPreset; label: string }> = [
  { value: "original", label: "Original" },
  { value: "enhanced", label: "Enhanced Scan" },
  { value: "bw", label: "High-Contrast B&W" },
];

/**
 * Responsive live camera & guided medical document scanner modal.
 * Supports:
 * - Instant photo capture (`mode="photo"`)
 * - Guided multi-page document scanning (`mode="scan"`) with alignment frame,
 *   90-degree rotation, edge trim/crop, clarity filters, and automatic PDF bundling
 * - Native device camera fallback if `getUserMedia` is unavailable or denied
 */
export function DocumentScannerModal({
  open,
  mode,
  onClose,
  onComplete,
}: DocumentScannerModalProps) {
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const previewCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const nativeCameraInputRef = React.useRef<HTMLInputElement | null>(null);

  const [step, setStep] = React.useState<"camera" | "review">("camera");
  const [facingMode, setFacingMode] = React.useState<"environment" | "user">(
    "environment"
  );
  const [cameraReady, setCameraReady] = React.useState(false);
  const [cameraError, setCameraError] = React.useState<string | null>(null);

  // Currently captured raw image being reviewed/edited
  const [draftImageUrl, setDraftImageUrl] = React.useState<string | null>(null);
  const [draftImageEl, setDraftImageEl] = React.useState<HTMLImageElement | null>(
    null
  );
  const [rotation, setRotation] = React.useState<RotationDegrees>(0);
  const [filter, setFilter] = React.useState<ScanFilterPreset>(
    mode === "scan" ? "enhanced" : "original"
  );
  const [crop, setCrop] = React.useState<CropInsets>(DEFAULT_CROP_INSETS);
  const [showCropControls, setShowCropControls] = React.useState(false);
  const [processing, setProcessing] = React.useState(false);

  // Multi-page scan tray
  const [savedPages, setSavedPages] = React.useState<CapturedPageEntry[]>([]);

  const stopCameraStream = React.useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  // Reset modal state whenever opened or mode changes
  React.useEffect(() => {
    if (!open) {
      stopCameraStream();
      return;
    }
    setStep("camera");
    setCameraError(null);
    setRotation(0);
    setFilter(mode === "scan" ? "enhanced" : "original");
    setCrop(DEFAULT_CROP_INSETS);
    setShowCropControls(false);
    setDraftImageUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setDraftImageEl(null);
    setSavedPages((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      return [];
    });
  }, [open, mode, stopCameraStream]);

  // Clean up object URLs on unmount
  React.useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  // Start live camera when modal is open on the camera step
  React.useEffect(() => {
    if (!open || step !== "camera") {
      stopCameraStream();
      return;
    }

    let cancelled = false;

    async function startCamera() {
      setCameraError(null);
      setCameraReady(false);

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraError(
          "Live camera preview is not available in this browser context. You can use your device camera app below."
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraReady(true);
        }
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setCameraError(
            "Camera permission was denied. Allow camera access in your browser settings or use your device camera app below."
          );
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setCameraError(
            "No camera was detected on this device. You can upload an existing file or use your device camera app below."
          );
        } else {
          setCameraError(
            "Unable to start the live camera. You can still capture a photo using your device camera app below."
          );
        }
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [open, step, facingMode, stopCameraStream]);

  // Load draft image element when a snapshot is taken or picked from native camera
  React.useEffect(() => {
    if (!draftImageUrl) {
      setDraftImageEl(null);
      return;
    }
    const img = new Image();
    img.onload = () => setDraftImageEl(img);
    img.src = draftImageUrl;
  }, [draftImageUrl]);

  // Re-render live preview canvas whenever draft image, rotation, crop, or filter changes
  React.useEffect(() => {
    if (step !== "review" || !draftImageEl || !previewCanvasRef.current) return;

    const processed = renderProcessedScanCanvas({
      source: draftImageEl,
      rotation,
      crop,
      filter,
      maxDimension: 1200,
    });

    const target = previewCanvasRef.current;
    target.width = processed.width;
    target.height = processed.height;
    const ctx = target.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.drawImage(processed, 0, 0);
    }
  }, [step, draftImageEl, rotation, crop, filter]);

  // Close on Escape key
  React.useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function loadDraftBlob(blob: Blob) {
    const url = URL.createObjectURL(blob);
    setDraftImageUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    setRotation(0);
    setCrop(DEFAULT_CROP_INSETS);
    setFilter(mode === "scan" ? "enhanced" : "original");
    setShowCropControls(false);
    setStep("review");
  }

  function handleSnapFromVideo() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const rawCanvas = document.createElement("canvas");
    rawCanvas.width = video.videoWidth;
    rawCanvas.height = video.videoHeight;
    const ctx = rawCanvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, rawCanvas.width, rawCanvas.height);

    rawCanvas.toBlob(
      (blob) => {
        if (blob) loadDraftBlob(blob);
      },
      "image/jpeg",
      0.92
    );
  }

  function handleNativeCameraFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    loadDraftBlob(file);
    e.target.value = "";
  }

  async function buildCurrentDraftPage(): Promise<CapturedPageEntry | null> {
    if (!draftImageEl) return null;
    const highResCanvas = renderProcessedScanCanvas({
      source: draftImageEl,
      rotation,
      crop,
      filter,
      maxDimension: 1800,
    });
    const page = await canvasToJpegPage(highResCanvas, 0.85);
    const previewBlob = new Blob([new Uint8Array(page.jpegBytes)], {
      type: "image/jpeg",
    });
    return {
      id: `page-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      page,
      previewUrl: URL.createObjectURL(previewBlob),
    };
  }

  async function handleAddAnotherPage() {
    setProcessing(true);
    try {
      const entry = await buildCurrentDraftPage();
      if (entry) {
        setSavedPages((prev) => [...prev, entry]);
        setDraftImageUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        setDraftImageEl(null);
        setStep("camera");
      }
    } finally {
      setProcessing(false);
    }
  }

  function handleRemoveSavedPage(id: string) {
    setSavedPages((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  }

  async function handleFinishCapture() {
    setProcessing(true);
    try {
      const finalPages: ScanPageInput[] = savedPages.map((entry) => entry.page);
      if (step === "review" && draftImageEl) {
        const current = await buildCurrentDraftPage();
        if (current) {
          finalPages.push(current.page);
          URL.revokeObjectURL(current.previewUrl);
        }
      }

      if (finalPages.length === 0) return;

      const file = packageScannedPagesToFile(finalPages, {
        baseName: mode === "scan" ? "medical-report-scan" : "medical-report-photo",
        forcePdf: finalPages.length > 1,
      });

      stopCameraStream();
      onComplete({
        file,
        captureSource: mode === "scan" ? "document_scan" : "camera_photo",
        pageCount: finalPages.length,
      });
      onClose();
    } finally {
      setProcessing(false);
    }
  }

  const totalPagesReady =
    savedPages.length + (step === "review" && draftImageEl ? 1 : 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === "scan" ? "Scan medical document" : "Take medical report photo"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-0 sm:p-4 backdrop-blur-xs"
    >
      <div className="flex h-full w-full flex-col overflow-hidden bg-[#FAFBF9] sm:h-auto sm:max-h-[92vh] sm:max-w-3xl sm:rounded-2xl sm:border sm:border-slate-200 sm:shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
              {mode === "scan" ? (
                <ScanLine className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Camera className="h-4 w-4" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-950">
                {mode === "scan"
                  ? "Scan Medical Document"
                  : "Take Photo of Medical Report"}
              </h2>
              <p className="text-[11px] text-slate-500">
                {step === "camera"
                  ? mode === "scan"
                    ? "Place your report flat in good light and align within the frame."
                    : "Hold steady and ensure all lab values or text are clearly legible."
                  : "Check legibility, rotate or enhance contrast, then attach."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close camera modal"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Hidden native camera input for mobile OS camera fallback */}
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          onChange={handleNativeCameraFile}
          className="sr-only"
        />

        {/* Main Viewport */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {step === "camera" ? (
            <div className="space-y-3">
              <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl bg-slate-950">
                {!cameraError ? (
                  <>
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      autoPlay
                      className="h-full w-full object-cover"
                    />

                    {/* Guided document alignment overlay in Scan mode */}
                    {mode === "scan" && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 sm:p-10"
                      >
                        <div className="relative h-full w-full max-w-md rounded-xl border border-white/35 shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]">
                          <span className="absolute -left-0.5 -top-0.5 h-6 w-6 rounded-tl-lg border-l-4 border-t-4 border-[#6EE7B7]" />
                          <span className="absolute -right-0.5 -top-0.5 h-6 w-6 rounded-tr-lg border-r-4 border-t-4 border-[#6EE7B7]" />
                          <span className="absolute -bottom-0.5 -left-0.5 h-6 w-6 rounded-bl-lg border-b-4 border-l-4 border-[#6EE7B7]" />
                          <span className="absolute -bottom-0.5 -right-0.5 h-6 w-6 rounded-br-lg border-b-4 border-r-4 border-[#6EE7B7]" />
                          <div className="absolute inset-x-0 bottom-3 text-center">
                            <span className="inline-block rounded-full bg-slate-950/75 px-3 py-1 text-[11px] font-medium text-white">
                              Align document edges inside frame
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {!cameraReady && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-xs font-medium text-white">
                        Starting camera...
                      </div>
                    )}
                  </>
                ) : (
                  <div className="max-w-sm space-y-3 p-6 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-white">
                      <Camera className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <p className="text-xs leading-relaxed text-slate-200">
                      {cameraError}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      className="bg-[#2E6B4E] text-white hover:bg-[#24553E]"
                      onClick={() => nativeCameraInputRef.current?.click()}
                    >
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      Open Device Camera App
                    </Button>
                  </div>
                )}
              </div>

              {/* Camera controls bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setFacingMode((prev) =>
                        prev === "environment" ? "user" : "environment"
                      )
                    }
                    disabled={Boolean(cameraError)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Switch Camera
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => nativeCameraInputRef.current?.click()}
                  >
                    <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    Device Camera
                  </Button>
                </div>

                <Button
                  type="button"
                  onClick={handleSnapFromVideo}
                  disabled={!cameraReady}
                  className="bg-[#2E6B4E] hover:bg-[#24553E]"
                >
                  {mode === "scan" ? (
                    <ScanLine className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Camera className="h-4 w-4" aria-hidden="true" />
                  )}
                  {mode === "scan"
                    ? savedPages.length > 0
                      ? `Capture Page ${savedPages.length + 1}`
                      : "Capture Scan"
                    : "Capture Photo"}
                </Button>
              </div>
            </div>
          ) : (
            /* Review & Enhance Step */
            <div className="space-y-4">
              <div className="flex max-h-[46vh] items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 p-2">
                <canvas
                  ref={previewCanvasRef}
                  className="max-h-[43vh] max-w-full rounded-lg object-contain"
                />
              </div>

              {/* Enhancement & Geometry Toolbar */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 pr-1 text-[11px] font-semibold text-slate-600">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
                      Clarity:
                    </span>
                    {FILTER_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFilter(opt.value)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                          filter === opt.value
                            ? "bg-[#EAF3EE] text-[#1D4E38] ring-1 ring-[#C6DFD2]"
                            : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setRotation(
                          (prev) => (((prev + 90) % 360) as RotationDegrees)
                        )
                      }
                    >
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Rotate
                    </Button>

                    {mode === "scan" && (
                      <Button
                        type="button"
                        variant={showCropControls ? "subtle" : "outline"}
                        size="sm"
                        onClick={() => setShowCropControls((v) => !v)}
                      >
                        <Crop className="h-3.5 w-3.5" aria-hidden="true" />
                        Trim Edges
                      </Button>
                    )}
                  </div>
                </div>

                {showCropControls && (
                  <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-4">
                    {(["top", "bottom", "left", "right"] as const).map((edge) => (
                      <label key={edge} className="space-y-1 text-[11px] text-slate-600">
                        <div className="flex justify-between">
                          <span className="capitalize font-medium">{edge}</span>
                          <span className="tabular-nums text-slate-500">
                            {crop[edge]}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={30}
                          step={1}
                          value={crop[edge]}
                          onChange={(e) =>
                            setCrop((prev) => ({
                              ...prev,
                              [edge]: Number(e.target.value),
                            }))
                          }
                          className="w-full accent-[#2E6B4E]"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Multi-page scan tray */}
          {mode === "scan" && savedPages.length > 0 && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-800">
                  Scanned Pages ({savedPages.length})
                </p>
                <p className="text-[11px] text-slate-500">
                  Multiple pages are combined automatically into one PDF
                </p>
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {savedPages.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="relative shrink-0 rounded-lg border border-slate-200 bg-slate-50 p-1"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={entry.previewUrl}
                      alt={`Scanned page ${idx + 1}`}
                      className="h-16 w-12 rounded object-cover"
                    />
                    <span className="absolute bottom-1.5 left-1.5 rounded bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSavedPage(entry.id)}
                      aria-label={`Remove page ${idx + 1}`}
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white shadow-xs hover:bg-rose-700 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:px-5">
          {step === "review" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setDraftImageUrl((prev) => {
                  if (prev) URL.revokeObjectURL(prev);
                  return null;
                });
                setDraftImageEl(null);
                setStep("camera");
              }}
              disabled={processing}
            >
              Retake
            </Button>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {mode === "scan" && step === "review" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleAddAnotherPage()}
                disabled={processing || !draftImageEl}
              >
                <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                Add Page
              </Button>
            )}

            {totalPagesReady > 0 && (
              <Button
                type="button"
                size="sm"
                className="bg-[#2E6B4E] hover:bg-[#24553E]"
                onClick={() => void handleFinishCapture()}
                disabled={processing}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {processing
                  ? "Preparing..."
                  : totalPagesReady > 1
                    ? `Use ${totalPagesReady}-Page Scan (PDF)`
                    : mode === "scan"
                      ? "Use Scanned Document"
                      : "Use Photo"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
