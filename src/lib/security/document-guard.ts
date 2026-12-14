import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Security Spec Section 12: File & Medical Document Security Guard.
 *
 * Guarantees:
 * - Strictly allowlists safe medical document MIME types (PDF, JPEG, PNG, WebP).
 * - Validates binary magic bytes so renamed HTML/SVG/script/executable files are rejected.
 * - Enforces a strict 10 MB upload ceiling.
 * - Prevents path traversal (`..`, leading `/`, null bytes, control chars) in filenames and object paths.
 * - Issues short-lived signed URLs (max 300 seconds) from the private `medical-documents` bucket.
 */

export const MAX_MEDICAL_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_HEALTH_RECORD_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

export const ALLOWED_DOCUMENT_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_HEALTH_RECORD_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  // Word documents
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  // Spreadsheets
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  // Videos
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;

export type AllowedDocumentMime = (typeof ALLOWED_DOCUMENT_MIMES)[number];
export type AllowedHealthRecordMime =
  (typeof ALLOWED_HEALTH_RECORD_MIMES)[number];

export interface DocumentValidationInput {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  headerBytes: Uint8Array;
}

export interface DocumentValidationResult {
  valid: boolean;
  sanitizedFileName?: string;
  reason?: string;
}

/**
 * Sanitizes a filename and rejects path traversal attempts.
 */
export function sanitizeDocumentFileName(rawName: string): {
  safe: boolean;
  sanitized?: string;
  reason?: string;
} {
  if (!rawName || rawName.includes("\0")) {
    return { safe: false, reason: "Invalid filename." };
  }

  if (
    rawName.includes("..") ||
    rawName.includes("/") ||
    rawName.includes("\\")
  ) {
    return {
      safe: false,
      reason: "Path traversal characters are not permitted in filenames.",
    };
  }

  const cleaned = rawName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 140);
  if (cleaned.length < 3 || !cleaned.includes(".")) {
    return { safe: false, reason: "Filename must include a valid file extension." };
  }

  return { safe: true, sanitized: cleaned };
}

/**
 * Verifies that the actual file header magic bytes match the declared MIME type.
 */
export function matchesMagicBytes(
  mimeType: AllowedDocumentMime,
  bytes: Uint8Array
): boolean {
  if (bytes.length < 4) return false;

  switch (mimeType) {
    case "application/pdf":
      // %PDF
      return (
        bytes[0] === 0x25 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x44 &&
        bytes[3] === 0x46
      );
    case "image/jpeg":
      // FF D8 FF
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case "image/png":
      // 89 50 4E 47
      return (
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47
      );
    case "image/webp":
      // RIFF....WEBP
      return (
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      );
    default:
      return false;
  }
}

/**
 * Full server-side document upload validator.
 */
export function validateMedicalDocumentUpload(
  input: DocumentValidationInput
): DocumentValidationResult {
  const nameCheck = sanitizeDocumentFileName(input.fileName);
  if (!nameCheck.safe || !nameCheck.sanitized) {
    return { valid: false, reason: nameCheck.reason };
  }

  if (input.sizeBytes <= 0 || input.sizeBytes > MAX_MEDICAL_DOCUMENT_BYTES) {
    return {
      valid: false,
      reason: "Document size must be between 1 byte and 10 MB.",
    };
  }

  if (
    !(ALLOWED_DOCUMENT_MIMES as readonly string[]).includes(input.mimeType)
  ) {
    return {
      valid: false,
      reason: "Only PDF, JPEG, PNG, and WebP medical documents are permitted.",
    };
  }

  if (
    !matchesMagicBytes(input.mimeType as AllowedDocumentMime, input.headerBytes)
  ) {
    return {
      valid: false,
      reason:
        "File content signature does not match the declared document type.",
    };
  }

  return { valid: true, sanitizedFileName: nameCheck.sanitized };
}

/**
 * Verifies binary magic bytes for all Health Record attachment formats
 * (PDF, Images, Word .doc/.docx, Spreadsheets .xls/.xlsx/.csv, Videos .mp4/.webm/.mov).
 */
export function matchesHealthRecordMagicBytes(
  mimeType: AllowedHealthRecordMime,
  bytes: Uint8Array
): boolean {
  if ((ALLOWED_DOCUMENT_MIMES as readonly string[]).includes(mimeType)) {
    return matchesMagicBytes(mimeType as AllowedDocumentMime, bytes);
  }

  switch (mimeType) {
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    case "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
      // OOXML ZIP header: PK\x03\x04
      return (
        bytes.length >= 4 &&
        bytes[0] === 0x50 &&
        bytes[1] === 0x4b &&
        bytes[2] === 0x03 &&
        bytes[3] === 0x04
      );
    case "application/msword":
    case "application/vnd.ms-excel":
      // Legacy OLE2 Compound Binary File: D0 CF 11 E0 A1 B1 1A E1
      return (
        bytes.length >= 8 &&
        bytes[0] === 0xd0 &&
        bytes[1] === 0xcf &&
        bytes[2] === 0x11 &&
        bytes[3] === 0xe0 &&
        bytes[4] === 0xa1 &&
        bytes[5] === 0xb1 &&
        bytes[6] === 0x1a &&
        bytes[7] === 0xe1
      );
    case "text/csv": {
      if (bytes.length === 0) return false;
      // Reject binary NUL bytes and disguised HTML/SVG/scripts
      for (let i = 0; i < Math.min(bytes.length, 64); i += 1) {
        if (bytes[i] === 0x00) return false;
      }
      const snippet = new TextDecoder("utf-8", { fatal: false })
        .decode(bytes.subarray(0, 64))
        .trimStart()
        .toLowerCase();
      if (
        snippet.startsWith("<script") ||
        snippet.startsWith("<html") ||
        snippet.startsWith("<!doctype") ||
        snippet.startsWith("<svg")
      ) {
        return false;
      }
      return true;
    }
    case "video/mp4":
    case "video/quicktime":
      // ISO Base Media File Format: bytes 4..7 == 'ftyp' (66 74 79 70)
      return (
        bytes.length >= 8 &&
        bytes[4] === 0x66 &&
        bytes[5] === 0x74 &&
        bytes[6] === 0x79 &&
        bytes[7] === 0x70
      );
    case "video/webm":
      // Matroska / WebM EBML header: 1A 45 DF A3
      return (
        bytes.length >= 4 &&
        bytes[0] === 0x1a &&
        bytes[1] === 0x45 &&
        bytes[2] === 0xdf &&
        bytes[3] === 0xa3
      );
    default:
      return false;
  }
}

/**
 * Validates multi-format Health Record attachments:
 * - Up to 10 MB for PDF, Images, Word docs, and Spreadsheets
 * - Up to 50 MB for Videos (MP4, WebM, MOV)
 * - Enforces filename sanitization and strict magic-byte checks
 */
export function validateHealthRecordAttachment(
  input: DocumentValidationInput
): DocumentValidationResult {
  const nameCheck = sanitizeDocumentFileName(input.fileName);
  if (!nameCheck.safe || !nameCheck.sanitized) {
    return { valid: false, reason: nameCheck.reason };
  }

  if (
    !(ALLOWED_HEALTH_RECORD_MIMES as readonly string[]).includes(input.mimeType)
  ) {
    return {
      valid: false,
      reason:
        "Unsupported file type. Allowed: PDF, Word (.doc/.docx), Pictures (.jpg/.png/.webp), Spreadsheets (.xls/.xlsx/.csv), and Videos (.mp4/.webm/.mov).",
    };
  }

  const isVideo = input.mimeType.startsWith("video/");
  const maxBytes = isVideo
    ? MAX_HEALTH_RECORD_VIDEO_BYTES
    : MAX_MEDICAL_DOCUMENT_BYTES;

  if (input.sizeBytes <= 0 || input.sizeBytes > maxBytes) {
    return {
      valid: false,
      reason: isVideo
        ? "Video files must be smaller than 50 MB."
        : "Documents, images, and spreadsheets must be smaller than 10 MB.",
    };
  }

  if (
    !matchesHealthRecordMagicBytes(
      input.mimeType as AllowedHealthRecordMime,
      input.headerBytes
    )
  ) {
    return {
      valid: false,
      reason:
        "File content signature does not match the declared file type.",
    };
  }

  return { valid: true, sanitizedFileName: nameCheck.sanitized };
}

/**
 * Creates a short-lived signed URL (clamped between 30s and 300s) for a
 * private medical document after caller authorization has already passed.
 */
export async function createShortLivedDocumentUrl(params: {
  storagePath: string;
  expiresInSeconds?: number;
}): Promise<{ ok: boolean; signedUrl?: string; error?: string }> {
  if (
    params.storagePath.includes("..") ||
    params.storagePath.startsWith("/") ||
    params.storagePath.includes("\\")
  ) {
    return { ok: false, error: "Invalid document storage path." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Storage service is unavailable." };
  }

  const ttl = Math.min(300, Math.max(30, params.expiresInSeconds ?? 120));
  const { data, error } = await supabase.storage
    .from("medical-documents")
    .createSignedUrl(params.storagePath, ttl);

  if (error || !data?.signedUrl) {
    return {
      ok: false,
      error: error?.message ?? "Unable to generate signed document link.",
    };
  }

  return { ok: true, signedUrl: data.signedUrl };
}
