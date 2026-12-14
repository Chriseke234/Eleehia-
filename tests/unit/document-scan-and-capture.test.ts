import { describe, expect, it } from "vitest";
import {
  buildPdfFromJpegPages,
  packageScannedPagesToFile,
} from "@/lib/documents/scan-processor";
import {
  matchesMagicBytes,
  MAX_HEALTH_RECORD_VIDEO_BYTES,
  validateHealthRecordAttachment,
} from "@/lib/security/document-guard";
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

describe("Multi-format Health Record attachment validation", () => {
  it("accepts valid Word (.docx/.doc), Spreadsheet (.xlsx/.csv), and Video (.mp4/.webm) files", () => {
    const docx = validateHealthRecordAttachment({
      fileName: "discharge-notes.docx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      sizeBytes: 120_000,
      headerBytes: new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]),
    });
    expect(docx.valid).toBe(true);

    const legacyDoc = validateHealthRecordAttachment({
      fileName: "referral.doc",
      mimeType: "application/msword",
      sizeBytes: 85_000,
      headerBytes: new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
    });
    expect(legacyDoc.valid).toBe(true);

    const csv = validateHealthRecordAttachment({
      fileName: "bp-log.csv",
      mimeType: "text/csv",
      sizeBytes: 4_096,
      headerBytes: new TextEncoder().encode("date,systolic,diastolic\n2026-12-01,122,78"),
    });
    expect(csv.valid).toBe(true);

    const mp4 = validateHealthRecordAttachment({
      fileName: "physio-walk.mp4",
      mimeType: "video/mp4",
      sizeBytes: 32 * 1024 * 1024, // 32 MB allowed for video
      headerBytes: new Uint8Array([0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70]),
    });
    expect(mp4.valid).toBe(true);

    const webm = validateHealthRecordAttachment({
      fileName: "symptom-clip.webm",
      mimeType: "video/webm",
      sizeBytes: 18 * 1024 * 1024,
      headerBytes: new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]),
    });
    expect(webm.valid).toBe(true);
  });

  it("rejects spoofed scripts disguised as CSV and oversized videos over 50 MB", () => {
    const fakeCsv = validateHealthRecordAttachment({
      fileName: "evil.csv",
      mimeType: "text/csv",
      sizeBytes: 512,
      headerBytes: new TextEncoder().encode("<script>alert(1)</script>"),
    });
    expect(fakeCsv.valid).toBe(false);

    const hugeVideo = validateHealthRecordAttachment({
      fileName: "huge.mp4",
      mimeType: "video/mp4",
      sizeBytes: MAX_HEALTH_RECORD_VIDEO_BYTES + 1,
      headerBytes: new Uint8Array([0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70]),
    });
    expect(hugeVideo.valid).toBe(false);
  });
});
