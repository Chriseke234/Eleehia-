import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  type AllowedDocumentMime,
  type AllowedHealthRecordMime,
  createShortLivedDocumentUrl,
  validateHealthRecordAttachment,
  validateMedicalDocumentUpload,
} from "@/lib/security/document-guard";
import { recordAuditEvent } from "@/lib/security/audit";
import type { LLMAttachment } from "@/modules/ai/types";
import type { AuthenticatedActor } from "@/types/domain";

export const ALLOWED_CAPTURE_SOURCES = [
  "device_upload",
  "camera_photo",
  "document_scan",
] as const;

export type DocumentCaptureSource = (typeof ALLOWED_CAPTURE_SOURCES)[number];

export const ALLOWED_DOCUMENT_TYPES = [
  "lab_report",
  "prescription",
  "discharge_summary",
  "imaging_report",
  "immunisation_card",
  "other",
] as const;

export type MedicalDocumentType = (typeof ALLOWED_DOCUMENT_TYPES)[number];

export interface ValidatedUploadPayload {
  sanitizedFileName: string;
  mimeType: AllowedDocumentMime;
  sizeBytes: number;
  buffer: Buffer;
  attachment: LLMAttachment;
}

/**
 * Validates an uploaded medical file (PDF, JPEG, PNG, WebP) using strict
 * allowlist, filename sanitization, 10 MB ceiling, and binary magic-byte checks.
 */
export async function validateAndPrepareUploadFile(
  file: File
): Promise<
  | { ok: true; payload: ValidatedUploadPayload }
  | { ok: false; error: string }
> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const headerBytes = new Uint8Array(buffer.subarray(0, 16));

  const validation = validateMedicalDocumentUpload({
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: buffer.byteLength,
    headerBytes,
  });

  if (!validation.valid || !validation.sanitizedFileName) {
    return {
      ok: false,
      error: validation.reason || "Invalid medical document upload.",
    };
  }

  const mimeType = file.type as AllowedDocumentMime;
  const attachment: LLMAttachment = {
    fileName: validation.sanitizedFileName,
    mimeType,
    base64Data: buffer.toString("base64"),
    sizeBytes: buffer.byteLength,
  };

  return {
    ok: true,
    payload: {
      sanitizedFileName: validation.sanitizedFileName,
      mimeType,
      sizeBytes: buffer.byteLength,
      buffer,
      attachment,
    },
  };
}

/**
 * Saves a validated patient document into the private `medical-documents`
 * Supabase Storage bucket (`<auth.uid()>/...`) and records metadata + AI summary
 * in `public.medical_documents`. Only called when the patient explicitly opts in.
 */
export async function savePatientMedicalDocumentToVault(params: {
  actor: AuthenticatedActor;
  upload: ValidatedUploadPayload;
  documentType: MedicalDocumentType;
  aiSummary?: string;
  title?: string;
  captureSource?: DocumentCaptureSource;
}): Promise<{
  saved: boolean;
  documentId?: string;
  title?: string;
  notice?: string;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      saved: false,
      notice:
        "Supabase storage is not configured in this environment, so the file could not be saved.",
    };
  }

  const { data: patientRow } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", params.actor.userId)
    .maybeSingle();

  if (!patientRow?.id) {
    return {
      saved: false,
      notice:
        "No patient vault profile was found to store this medical document.",
    };
  }

  const storagePath = `${params.actor.userId}/${Date.now()}-${params.upload.sanitizedFileName}`;

  const { error: storageError } = await supabase.storage
    .from("medical-documents")
    .upload(storagePath, params.upload.buffer, {
      contentType: params.upload.mimeType,
      upsert: false,
    });

  if (storageError) {
    return {
      saved: false,
      notice:
        "Could not save the file to your private vault right now. Please try again.",
    };
  }

  const fallbackTitle =
    params.upload.sanitizedFileName
      .replace(/\.[^.]+$/, "")
      .replace(/[_-]+/g, " ")
      .trim()
      .slice(0, 120) || "Uploaded Medical Document";

  const title = params.title?.trim().slice(0, 120) || fallbackTitle;
  const trimmedAiSummary = params.aiSummary?.trim() || null;
  const captureSource = params.captureSource ?? "device_upload";

  const { data: insertedDoc, error: dbError } = await supabase
    .from("medical_documents")
    .insert({
      patient_id: patientRow.id,
      title,
      document_type: params.documentType,
      storage_bucket: "medical-documents",
      storage_path: storagePath,
      mime_type: params.upload.mimeType,
      file_size_bytes: params.upload.sizeBytes,
      provenance: "patient_submitted",
      uploaded_by_user_id: params.actor.userId,
      ai_summary: trimmedAiSummary ? trimmedAiSummary.slice(0, 4000) : null,
      ai_extracted_at: trimmedAiSummary ? new Date().toISOString() : null,
    })
    .select("id")
    .maybeSingle();

  if (dbError) {
    // Roll back orphaned storage object if DB insert fails
    await supabase.storage.from("medical-documents").remove([storagePath]);
    return {
      saved: false,
      notice:
        "Saving document metadata to your vault failed. Please try again.",
    };
  }

  await recordAuditEvent({
    actorUserId: params.actor.userId,
    patientId: String(patientRow.id),
    action: trimmedAiSummary
      ? "medical_document.uploaded_for_ai"
      : "medical_document.uploaded_to_vault",
    resourceType: "medical_document",
    resourceId: insertedDoc?.id ? String(insertedDoc.id) : undefined,
    accessContext: trimmedAiSummary
      ? "patient_document_ai_upload"
      : "patient_direct_vault_upload",
    metadata: {
      documentType: params.documentType,
      captureSource,
      mimeType: params.upload.mimeType,
      sizeBytes: params.upload.sizeBytes,
    },
  });

  return {
    saved: true,
    documentId: insertedDoc?.id ? String(insertedDoc.id) : undefined,
    title,
    notice: "Saved privately to your Medical Documents vault.",
  };
}

export interface ValidatedHealthRecordFile {
  sanitizedFileName: string;
  mimeType: AllowedHealthRecordMime;
  sizeBytes: number;
  buffer: Buffer;
}

/**
 * Validates a multi-format Health Record file upload (PDF, Word, Pictures,
 * Spreadsheets, Videos up to 50 MB) with strict magic-byte checks.
 */
export async function validateAndPrepareHealthRecordFile(
  file: File
): Promise<
  | { ok: true; payload: ValidatedHealthRecordFile }
  | { ok: false; error: string }
> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const headerBytes = new Uint8Array(buffer.subarray(0, 64));

  const validation = validateHealthRecordAttachment({
    fileName: file.name,
    mimeType: file.type,
    sizeBytes: buffer.byteLength,
    headerBytes,
  });

  if (!validation.valid || !validation.sanitizedFileName) {
    return {
      ok: false,
      error: validation.reason || "Invalid health record file upload.",
    };
  }

  return {
    ok: true,
    payload: {
      sanitizedFileName: validation.sanitizedFileName,
      mimeType: file.type as AllowedHealthRecordMime,
      sizeBytes: buffer.byteLength,
      buffer,
    },
  };
}

/**
 * Stores a validated Health Record file in the private `medical-documents`
 * Supabase Storage bucket and registers it in `public.medical_documents`.
 */
export async function saveHealthRecordFileToStorage(params: {
  actor: AuthenticatedActor;
  upload: ValidatedHealthRecordFile;
  title?: string;
}): Promise<{
  saved: boolean;
  documentId?: string;
  fileName: string;
  mimeType: AllowedHealthRecordMime;
  sizeBytes: number;
  notice?: string;
}> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      saved: false,
      fileName: params.upload.sanitizedFileName,
      mimeType: params.upload.mimeType,
      sizeBytes: params.upload.sizeBytes,
      notice: "Storage service is not configured in this environment.",
    };
  }

  const { data: patientRow } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", params.actor.userId)
    .maybeSingle();

  if (!patientRow?.id) {
    return {
      saved: false,
      fileName: params.upload.sanitizedFileName,
      mimeType: params.upload.mimeType,
      sizeBytes: params.upload.sizeBytes,
      notice: "Patient profile not found.",
    };
  }

  const storagePath = `${params.actor.userId}/records/${Date.now()}-${params.upload.sanitizedFileName}`;

  const { error: storageError } = await supabase.storage
    .from("medical-documents")
    .upload(storagePath, params.upload.buffer, {
      contentType: params.upload.mimeType,
      upsert: false,
    });

  if (storageError) {
    return {
      saved: false,
      fileName: params.upload.sanitizedFileName,
      mimeType: params.upload.mimeType,
      sizeBytes: params.upload.sizeBytes,
      notice: "Could not upload the file to private storage right now.",
    };
  }

  const docTitle =
    params.title?.trim().slice(0, 120) ||
    params.upload.sanitizedFileName
      .replace(/\.[^.]+$/, "")
      .replace(/[_-]+/g, " ")
      .trim()
      .slice(0, 120) ||
    "Health Record Attachment";

  const { data: insertedDoc, error: dbError } = await supabase
    .from("medical_documents")
    .insert({
      patient_id: patientRow.id,
      title: docTitle,
      document_type: "other",
      storage_bucket: "medical-documents",
      storage_path: storagePath,
      mime_type: params.upload.mimeType,
      file_size_bytes: params.upload.sizeBytes,
      provenance: "patient_submitted",
      uploaded_by_user_id: params.actor.userId,
    })
    .select("id")
    .maybeSingle();

  if (dbError) {
    await supabase.storage.from("medical-documents").remove([storagePath]);
    return {
      saved: false,
      fileName: params.upload.sanitizedFileName,
      mimeType: params.upload.mimeType,
      sizeBytes: params.upload.sizeBytes,
      notice: "Failed to save file metadata.",
    };
  }

  await recordAuditEvent({
    actorUserId: params.actor.userId,
    actorRole: "patient",
    patientId: String(patientRow.id),
    action: "health_record.file_uploaded",
    resourceType: "medical_document",
    resourceId: insertedDoc?.id ? String(insertedDoc.id) : undefined,
    accessContext: "patient_self",
    metadata: {
      mimeType: params.upload.mimeType,
      sizeBytes: params.upload.sizeBytes,
    },
  });

  return {
    saved: true,
    documentId: insertedDoc?.id ? String(insertedDoc.id) : undefined,
    fileName: params.upload.sanitizedFileName,
    mimeType: params.upload.mimeType,
    sizeBytes: params.upload.sizeBytes,
  };
}

/**
 * Generates a short-lived signed URL (120s) for a medical document owned by
 * the authenticated patient. Enforces strict ownership and records an audit event.
 */
export async function getPatientDocumentSignedUrl(params: {
  actor: AuthenticatedActor;
  documentId: string;
}): Promise<
  | { ok: true; signedUrl: string; title: string; mimeType: string }
  | { ok: false; status: number; error: string }
> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      status: 503,
      error: "Document storage is not configured in this environment.",
    };
  }

  const { data: patientRow } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", params.actor.userId)
    .maybeSingle();

  if (!patientRow?.id) {
    return { ok: false, status: 404, error: "Patient vault not found." };
  }

  const { data: docRow } = await supabase
    .from("medical_documents")
    .select("id, title, storage_path, mime_type")
    .eq("id", params.documentId)
    .eq("patient_id", patientRow.id)
    .maybeSingle();

  if (!docRow?.storage_path) {
    return { ok: false, status: 404, error: "Medical document not found." };
  }

  const signed = await createShortLivedDocumentUrl({
    storagePath: String(docRow.storage_path),
    expiresInSeconds: 120,
  });

  if (!signed.ok || !signed.signedUrl) {
    return {
      ok: false,
      status: 500,
      error: signed.error ?? "Unable to generate secure document link.",
    };
  }

  await recordAuditEvent({
    actorUserId: params.actor.userId,
    actorRole: "patient",
    patientId: String(patientRow.id),
    action: "medical_document.viewed",
    resourceType: "medical_document",
    resourceId: String(docRow.id),
    accessContext: "patient_self",
  });

  return {
    ok: true,
    signedUrl: signed.signedUrl,
    title: String(docRow.title || "Medical Document"),
    mimeType: String(docRow.mime_type || "application/octet-stream"),
  };
}
