import {
  ALLOWED_CAPTURE_SOURCES,
  ALLOWED_DOCUMENT_TYPES,
  type DocumentCaptureSource,
  getPatientDocumentSignedUrl,
  type MedicalDocumentType,
  savePatientMedicalDocumentToVault,
  validateAndPrepareUploadFile,
} from "@/modules/health-records/document-upload";
import {
  privateJsonResponse,
  requireApiPortalAccess,
} from "@/lib/security/portal-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /api/patient/documents?id=<uuid>
 * Returns a short-lived signed URL (120s) for a medical document owned by
 * the authenticated patient.
 */
export async function GET(request: Request) {
  try {
    const auth = await requireApiPortalAccess("patient");
    if (!auth.ok) return auth.response;

    const url = new URL(request.url);
    const documentId = (url.searchParams.get("id") || "").trim();
    if (!UUID_REGEX.test(documentId)) {
      return privateJsonResponse(
        { error: "A valid medical document ID is required." },
        { status: 400 }
      );
    }

    const result = await getPatientDocumentSignedUrl({
      actor: auth.actor,
      documentId,
    });

    if (!result.ok) {
      return privateJsonResponse(
        { error: result.error },
        { status: result.status }
      );
    }

    return privateJsonResponse(
      {
        signedUrl: result.signedUrl,
        title: result.title,
        mimeType: result.mimeType,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Patient document signed URL error:", error);
    return privateJsonResponse(
      { error: "Unable to open this medical document right now." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/patient/documents
 * Direct patient medical document upload (device file, camera photo, or
 * scanned multi-page PDF) saved privately to Supabase Storage without
 * requiring AI analysis.
 */
export async function POST(request: Request) {
  try {
    const auth = await requireApiPortalAccess("patient");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "clinical_write",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/patient/documents",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        {
          error:
            "Too many document uploads. Please wait a moment and try again.",
        },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    if (!contentType.includes("multipart/form-data")) {
      return privateJsonResponse(
        { error: "Expected multipart/form-data document upload." },
        { status: 400, headers: buildRateLimitHeaders(limit) }
      );
    }

    const formData = await request.formData();
    const uploaded = formData.get("file");

    if (!uploaded || !(uploaded instanceof File) || uploaded.size <= 0) {
      return privateJsonResponse(
        { error: "Please select, photograph, or scan a medical report first." },
        { status: 400, headers: buildRateLimitHeaders(limit) }
      );
    }

    const prepared = await validateAndPrepareUploadFile(uploaded);
    if (!prepared.ok) {
      return privateJsonResponse(
        { error: prepared.error },
        { status: 400, headers: buildRateLimitHeaders(limit) }
      );
    }

    const rawDocType = String(formData.get("documentType") || "lab_report");
    const documentType: MedicalDocumentType = (
      ALLOWED_DOCUMENT_TYPES as readonly string[]
    ).includes(rawDocType)
      ? (rawDocType as MedicalDocumentType)
      : "lab_report";

    const rawSource = String(formData.get("captureSource") || "device_upload");
    const captureSource: DocumentCaptureSource = (
      ALLOWED_CAPTURE_SOURCES as readonly string[]
    ).includes(rawSource)
      ? (rawSource as DocumentCaptureSource)
      : "device_upload";

    const customTitle = String(formData.get("title") || "").trim() || undefined;

    const saved = await savePatientMedicalDocumentToVault({
      actor: auth.actor,
      upload: prepared.payload,
      documentType,
      title: customTitle,
      captureSource,
    });

    if (!saved.saved) {
      return privateJsonResponse(
        {
          error:
            saved.notice ||
            "Unable to save your medical document to the vault.",
        },
        { status: 500, headers: buildRateLimitHeaders(limit) }
      );
    }

    return privateJsonResponse(
      {
        documentId: saved.documentId,
        title: saved.title,
        fileName: prepared.payload.sanitizedFileName,
        mimeType: prepared.payload.mimeType,
        sizeBytes: prepared.payload.sizeBytes,
        documentType,
        captureSource,
        notice: saved.notice,
      },
      { status: 201, headers: buildRateLimitHeaders(limit) }
    );
  } catch (error) {
    console.error("Patient document upload error:", error);
    return privateJsonResponse(
      { error: "Unable to upload your medical document right now." },
      { status: 500 }
    );
  }
}
