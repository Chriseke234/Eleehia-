/**
 * Client-side Medical Document Scan Processor & Multi-Page PDF Builder.
 *
 * Zero external dependencies:
 * - Uses HTML5 Canvas for rotation, margin cropping, and legibility filters
 *   (Original, Enhanced Document, High-Contrast Black & White).
 * - Compiles multi-page scanned JPEG buffers into a standards-compliant PDF 1.4
 *   binary (`%PDF-1.4`) using native `/DCTDecode` image streams so every file
 *   passes server-side magic-byte verification and works across browsers and AI models.
 */

export type ScanFilterPreset = "original" | "enhanced" | "bw";

export type RotationDegrees = 0 | 90 | 180 | 270;

export interface CropInsets {
  /** Percentage (0-40) trimmed from each edge */
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ScanPageInput {
  jpegBytes: Uint8Array;
  width: number;
  height: number;
}

export const DEFAULT_CROP_INSETS: CropInsets = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};

function concatUint8Arrays(chunks: Uint8Array[]): Uint8Array {
  const totalLength = chunks.reduce((sum, c) => sum + c.byteLength, 0);
  const output = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return output;
}

function clampByte(value: number): number {
  if (value < 0) return 0;
  if (value > 255) return 255;
  return Math.round(value);
}

/**
 * Builds a valid multi-page PDF 1.4 document from one or more JPEG page buffers.
 * Pure binary implementation (works in both browser and Node/Vitest).
 */
export function buildPdfFromJpegPages(pages: ScanPageInput[]): Uint8Array {
  if (pages.length === 0) {
    throw new Error("At least one scanned page is required to build a PDF.");
  }

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let byteOffset = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteOffset += bytes.byteLength;
  };

  const pushText = (text: string) => {
    pushBytes(encoder.encode(text));
  };

  // PDF header + binary marker comment
  pushBytes(
    new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, // %PDF-1.4\n
      0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a, // %binary\n
    ])
  );

  // Object layout:
  // 1: Catalog
  // 2: Pages
  // For each page i (0-indexed):
  //   3 + i*3: Page object
  //   4 + i*3: Image XObject (JPEG /DCTDecode)
  //   5 + i*3: Content stream placing the image full-bleed on the page
  const totalObjects = 2 + pages.length * 3;
  const offsets: number[] = new Array(totalObjects + 1).fill(0);

  const pageObjectIds = pages.map((_, idx) => 3 + idx * 3);

  // Object 1: Catalog
  offsets[1] = byteOffset;
  pushText("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // Object 2: Pages
  offsets[2] = byteOffset;
  const kidsList = pageObjectIds.map((id) => `${id} 0 R`).join(" ");
  pushText(
    `2 0 obj\n<< /Type /Pages /Kids [${kidsList}] /Count ${pages.length} >>\nendobj\n`
  );

  // Fit each page within standard A4 point bounds (595 x 842 pt) preserving aspect ratio
  const MAX_PT_WIDTH = 595.28;
  const MAX_PT_HEIGHT = 841.89;

  pages.forEach((page, idx) => {
    const pageObjId = 3 + idx * 3;
    const imgObjId = 4 + idx * 3;
    const contentObjId = 5 + idx * 3;

    const safeW = Math.max(1, Math.round(page.width));
    const safeH = Math.max(1, Math.round(page.height));
    const scale = Math.min(MAX_PT_WIDTH / safeW, MAX_PT_HEIGHT / safeH);
    const pageW = Number((safeW * scale).toFixed(2));
    const pageH = Number((safeH * scale).toFixed(2));

    // Page object
    offsets[pageObjId] = byteOffset;
    pushText(
      `${pageObjId} 0 obj\n` +
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
        `/Resources << /XObject << /Im0 ${imgObjId} 0 R >> >> ` +
        `/Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    // Image XObject
    offsets[imgObjId] = byteOffset;
    pushText(
      `${imgObjId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image /Width ${safeW} /Height ${safeH} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode ` +
        `/Length ${page.jpegBytes.byteLength} >>\nstream\n`
    );
    pushBytes(page.jpegBytes);
    pushText("\nendstream\nendobj\n");

    // Content stream
    const streamBody = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
    const streamBytes = encoder.encode(streamBody);
    offsets[contentObjId] = byteOffset;
    pushText(
      `${contentObjId} 0 obj\n<< /Length ${streamBytes.byteLength} >>\nstream\n`
    );
    pushBytes(streamBytes);
    pushText("endstream\nendobj\n");
  });

  // Cross-reference table
  const xrefStart = byteOffset;
  pushText(`xref\n0 ${totalObjects + 1}\n`);
  pushText("0000000000 65535 f \n");
  for (let id = 1; id <= totalObjects; id += 1) {
    const padded = String(offsets[id]).padStart(10, "0");
    pushText(`${padded} 00000 n \n`);
  }

  pushText(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\n` +
      `startxref\n${xrefStart}\n%%EOF\n`
  );

  return concatUint8Arrays(chunks);
}

/**
 * Applies pixel-level clarity enhancement to a 2D canvas context in-place.
 * - `enhanced`: boosts contrast and paper whiteness so printed lab values pop.
 * - `bw`: converts to crisp high-contrast grayscale suitable for paper scans.
 */
export function applyScanFilterToCanvas(
  canvas: HTMLCanvasElement,
  filter: ScanFilterPreset
): void {
  if (filter === "original") return;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  if (filter === "enhanced") {
    const contrast = 1.28;
    const brightness = 10;
    for (let i = 0; i < data.length; i += 4) {
      data[i] = clampByte((data[i] - 128) * contrast + 128 + brightness);
      data[i + 1] = clampByte((data[i + 1] - 128) * contrast + 128 + brightness);
      data[i + 2] = clampByte((data[i + 2] - 128) * contrast + 128 + brightness);
    }
  } else if (filter === "bw") {
    const contrast = 1.55;
    const brightness = 16;
    for (let i = 0; i < data.length; i += 4) {
      const lum =
        0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const adjusted = clampByte((lum - 128) * contrast + 128 + brightness);
      data[i] = adjusted;
      data[i + 1] = adjusted;
      data[i + 2] = adjusted;
    }
  }

  ctx.putImageData(imageData, 0, 0);
}

/**
 * Renders a source image or video frame onto an offscreen canvas with
 * edge cropping, 90-degree rotation, downscaling, and scan clarity filter.
 */
export function renderProcessedScanCanvas(params: {
  source: HTMLImageElement | HTMLVideoElement;
  rotation: RotationDegrees;
  crop: CropInsets;
  filter: ScanFilterPreset;
  maxDimension?: number;
}): HTMLCanvasElement {
  const { source, rotation, crop, filter, maxDimension = 1800 } = params;

  const naturalW =
    source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const naturalH =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source.naturalHeight;

  const clampInset = (v: number) => Math.max(0, Math.min(40, v));
  const topPct = clampInset(crop.top) / 100;
  const rightPct = clampInset(crop.right) / 100;
  const bottomPct = clampInset(crop.bottom) / 100;
  const leftPct = clampInset(crop.left) / 100;

  const sx = Math.round(naturalW * leftPct);
  const sy = Math.round(naturalH * topPct);
  const sw = Math.max(16, Math.round(naturalW * (1 - leftPct - rightPct)));
  const sh = Math.max(16, Math.round(naturalH * (1 - topPct - bottomPct)));

  const isQuarterTurn = rotation === 90 || rotation === 270;
  const targetUnscaledW = isQuarterTurn ? sh : sw;
  const targetUnscaledH = isQuarterTurn ? sw : sh;

  const scale = Math.min(
    1,
    maxDimension / Math.max(targetUnscaledW, targetUnscaledH)
  );
  const outW = Math.max(16, Math.round(targetUnscaledW * scale));
  const outH = Math.max(16, Math.round(targetUnscaledH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return canvas;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, outW, outH);

  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((rotation * Math.PI) / 180);

  const drawW = isQuarterTurn ? outH : outW;
  const drawH = isQuarterTurn ? outW : outH;
  ctx.drawImage(source, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  applyScanFilterToCanvas(canvas, filter);
  return canvas;
}

/**
 * Encodes a canvas into a JPEG Uint8Array with its pixel dimensions.
 */
export async function canvasToJpegPage(
  canvas: HTMLCanvasElement,
  quality = 0.86
): Promise<ScanPageInput> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Failed to encode image."))),
      "image/jpeg",
      quality
    );
  });

  const buffer = await blob.arrayBuffer();
  return {
    jpegBytes: new Uint8Array(buffer),
    width: canvas.width,
    height: canvas.height,
  };
}

/**
 * Packages one or more scanned pages into a standard File object:
 * - 1 page  -> `.jpg` (`image/jpeg`)
 * - 2+ pages -> `.pdf` (`application/pdf`) assembled via `buildPdfFromJpegPages`
 */
export function packageScannedPagesToFile(
  pages: ScanPageInput[],
  options?: { baseName?: string; forcePdf?: boolean }
): File {
  if (pages.length === 0) {
    throw new Error("No scanned pages to package.");
  }

  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  const cleanBase =
    (options?.baseName || "medical-report-scan")
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 60) || "medical-report-scan";

  if (pages.length === 1 && !options?.forcePdf) {
    const singleBytes = new Uint8Array(pages[0].jpegBytes);
    return new File([singleBytes], `${cleanBase}-${stamp}.jpg`, {
      type: "image/jpeg",
    });
  }

  const pdfBytes = new Uint8Array(buildPdfFromJpegPages(pages));
  return new File([pdfBytes], `${cleanBase}-${stamp}.pdf`, {
    type: "application/pdf",
  });
}
