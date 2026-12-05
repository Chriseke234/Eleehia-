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
export const ALLOWED_DOCUMENT_MIMES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedDocumentMime = (typeof ALLOWED_DOCUMENT_MIMES)[number];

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
