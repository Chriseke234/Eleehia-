import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  type AllowedDocumentMime,
  validateMedicalDocumentUpload,
} from "@/lib/security/document-guard";
import { recordAuditEvent } from "@/lib/security/audit";
import type { LLMAttachment } from "@/modules/ai/types";
import type { AuthenticatedActor } from "@/types/domain";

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
  aiSummary: string;
}): Promise<{ saved: boolean; documentId?: string; notice?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      saved: false,
      notice:
        "Supabase storage is not configured in this environment, so the file was analysed without being saved.",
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
        "File was analysed, but no patient vault profile was found to store it.",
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
        "File was analysed, but could not be saved to your private vault right now.",
    };
  }

  const title = params.upload.sanitizedFileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim()
    .slice(0, 120) || "Uploaded Medical Document";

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
      ai_summary: params.aiSummary.slice(0, 4000),
      ai_extracted_at: new Date().toISOString(),
    })
    .select("id")
    .maybeSingle();

  if (dbError) {
    // Roll back orphaned storage object if DB insert fails
    await supabase.storage.from("medical-documents").remove([storagePath]);
    return {
      saved: false,
      notice:
        "File was analysed, but saving document metadata to your vault failed.",
    };
  }

  await recordAuditEvent({
    actorUserId: params.actor.userId,
    patientId: String(patientRow.id),
    action: "medical_document.uploaded_for_ai",
    resourceType: "medical_document",
    resourceId: insertedDoc?.id ? String(insertedDoc.id) : undefined,
    accessContext: "patient_document_ai_upload",
    metadata: {
      documentType: params.documentType,
      mimeType: params.upload.mimeType,
      sizeBytes: params.upload.sizeBytes,
    },
  });

  return {
    saved: true,
    documentId: insertedDoc?.id ? String(insertedDoc.id) : undefined,
    notice: "Saved privately to your Medical Documents vault.",
  };
}
