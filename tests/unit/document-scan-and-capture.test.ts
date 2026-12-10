import { describe, expect, it } from "vitest";
import {
  buildPdfFromJpegPages,
  packageScannedPagesToFile,
} from "@/lib/documents/scan-processor";
import { matchesMagicBytes } from "@/lib/security/document-guard";
import { validateAndPrepareUploadFile } from "@/modules/health-records/document-upload";

// Minimal valid JPEG SOI + APP0 header bytes for testing magic-byte & PDF embedding
const SAMPLE_JPEG_BYTES = new Uint8Array([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01,
  0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
]);

describe("Document scan processor & multi-page PDF packager", () => {
  it("packages a single scanned page as a valid JPEG passing server-side magic-byte validation", async () => {
    const file = packageScannedPagesToFile(
      [{ jpegBytes: SAMPLE_JPEG_BYTES, width: 1200, height: 1600 }],
      { baseName: "cbc-lab-photo" }
    );

    expect(file.type).toBe("image/jpeg");
    expect(file.name.endsWith(".jpg")).toBe(true);

    const prepared = await validateAndPrepareUploadFile(file);
    expect(prepared.ok).toBe(true);
    if (prepared.ok) {
      expect(prepared.payload.mimeType).toBe("image/jpeg");
    }
  });

  it("compiles multiple scanned pages into a valid PDF 1.4 passing magic-byte and server validation", async () => {
    const pdfBytes = buildPdfFromJpegPages([
      { jpegBytes: SAMPLE_JPEG_BYTES, width: 1200, height: 1600 },
      { jpegBytes: SAMPLE_JPEG_BYTES, width: 1200, height: 1600 },
    ]);

    expect(matchesMagicBytes("application/pdf", pdfBytes.subarray(0, 16))).toBe(
      true
    );

    const pdfText = new TextDecoder().decode(pdfBytes);
    expect(pdfText).toContain("/Count 2");
    expect(pdfText).toContain("/Filter /DCTDecode");
    expect(pdfText).toContain("%%EOF");

    const file = packageScannedPagesToFile(
      [
        { jpegBytes: SAMPLE_JPEG_BYTES, width: 1200, height: 1600 },
        { jpegBytes: SAMPLE_JPEG_BYTES, width: 1200, height: 1600 },
      ],
      { baseName: "multi-page-lab-scan" }
    );

    expect(file.type).toBe("application/pdf");
    expect(file.name.endsWith(".pdf")).toBe(true);

    const prepared = await validateAndPrepareUploadFile(file);
    expect(prepared.ok).toBe(true);
    if (prepared.ok) {
      expect(prepared.payload.mimeType).toBe("application/pdf");
      expect(prepared.payload.sizeBytes).toBe(pdfBytes.byteLength);
    }
  });

  it("throws when attempting to build a PDF with zero pages", () => {
    expect(() => buildPdfFromJpegPages([])).toThrow();
  });
});
