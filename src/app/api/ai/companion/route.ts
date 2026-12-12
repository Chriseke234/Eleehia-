import { getCurrentActor } from "@/modules/identity/service";
import { aiCompanionRequestSchema, runEleehiaAI } from "@/modules/ai/engine";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";
import { privateJsonResponse } from "@/lib/security/portal-guard";
import {
  buildAuthorisedPatientContext,
  retrieveSupabaseKnowledgeContext,
} from "@/modules/ai/context/builder";
import { getProgressivePatientProfile } from "@/modules/health-records/patient-profile";
import { persistConversationExchange } from "@/modules/ai/conversations/service";
import {
  ALLOWED_CAPTURE_SOURCES,
  ALLOWED_DOCUMENT_TYPES,
  type DocumentCaptureSource,
  type MedicalDocumentType,
  savePatientMedicalDocumentToVault,
  validateAndPrepareUploadFile,
  type ValidatedUploadPayload,
} from "@/modules/health-records/document-upload";
import type { LLMAttachment, ProvenanceContextItem } from "@/modules/ai/types";

/**
 * POST /api/ai/companion
 * Hardened server-side entry point for Eleehia's Hybrid Health Guide & Report Reader.
 * Supports both JSON text queries and multipart/form-data document/image uploads
 * (PDF, JPEG, PNG, WebP up to 10 MB) with optional patient-controlled vault saving.
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return privateJsonResponse(
        { error: "Authentication required to use Eleehia Health Guide." },
        { status: 401 }
      );
    }

    if (actor.accountStatus === "suspended") {
      return privateJsonResponse(
        { error: "Your account is currently suspended." },
        { status: 403 }
      );
    }

    const limit = await checkDistributedRateLimit({
      operation: "ai_companion",
      userId: actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/ai/companion",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        {
          error:
            "Rate limit exceeded. Please wait a moment before sending another question.",
        },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    let rawPayload: Record<string, unknown>;
    let validatedUpload: ValidatedUploadPayload | null = null;
    let saveToVault = false;
    let documentType: MedicalDocumentType = "lab_report";
    let captureSource: DocumentCaptureSource = "device_upload";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const rawMode = String(formData.get("mode") || "document_reader");
      const rawMessage = String(formData.get("message") || "").trim();
      const includeMyRecords = String(formData.get("includeMyRecords") || "") === "true";
      saveToVault = String(formData.get("saveToVault") || "") === "true";

      const rawDocType = String(formData.get("documentType") || "lab_report");
      if (
        (ALLOWED_DOCUMENT_TYPES as readonly string[]).includes(rawDocType)
      ) {
        documentType = rawDocType as MedicalDocumentType;
      }

      const rawSource = String(formData.get("captureSource") || "device_upload");
      if (
        (ALLOWED_CAPTURE_SOURCES as readonly string[]).includes(rawSource)
      ) {
        captureSource = rawSource as DocumentCaptureSource;
      }

      const uploaded = formData.get("file");
      if (uploaded && uploaded instanceof File && uploaded.size > 0) {
        const prepared = await validateAndPrepareUploadFile(uploaded);
        if (!prepared.ok) {
          return privateJsonResponse(
            { error: prepared.error },
            { status: 400, headers: buildRateLimitHeaders(limit) }
          );
        }
        validatedUpload = prepared.payload;
      }

      let conversationHistory: unknown;
      const rawHistory = formData.get("conversationHistory");
      if (typeof rawHistory === "string" && rawHistory.trim()) {
        try {
          conversationHistory = JSON.parse(rawHistory);
        } catch {
          conversationHistory = undefined;
        }
      }

      const rawConversationId = String(formData.get("conversationId") || "").trim();

      const effectiveMessage =
        rawMessage ||
        (validatedUpload
          ? `Please read and explain this uploaded medical file (${validatedUpload.sanitizedFileName}) in plain English.`
          : "");

      rawPayload = {
        mode: rawMode,
        message: effectiveMessage,
        includeMyRecords,
        ...(rawConversationId ? { conversationId: rawConversationId } : {}),
        ...(conversationHistory ? { conversationHistory } : {}),
      };
    } else {
      rawPayload = (await request.json()) as Record<string, unknown>;
    }

    const parsed = aiCompanionRequestSchema.safeParse(rawPayload);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid request payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const extraContext: ProvenanceContextItem[] = [];
    const [ragItems, phrItems, patientProfile] = await Promise.all([
      retrieveSupabaseKnowledgeContext(parsed.data.message),
      parsed.data.includeMyRecords
        ? buildAuthorisedPatientContext(actor)
        : Promise.resolve([]),
      getProgressivePatientProfile(actor),
    ]);
    extraContext.push(...ragItems, ...phrItems);

    const attachments: LLMAttachment[] | undefined = validatedUpload
      ? [validatedUpload.attachment]
      : undefined;

    const result = await runEleehiaAI({
      request: parsed.data,
      actorUserId: actor.userId,
      extraContext,
      patientProfile,
      attachments,
    });

    const persisted = await persistConversationExchange({
      actor,
      conversationId: parsed.data.conversationId,
      userMessage: parsed.data.message,
      attachmentName: validatedUpload?.sanitizedFileName ?? null,
      assistantResponse: result,
      intent: result.intent ?? null,
    });

    if (persisted.conversationId) {
      result.conversationId = persisted.conversationId;
      result.conversationTitle = persisted.title;
    }

    if (validatedUpload) {
      let savedToVault = false;
      let documentId: string | undefined;
      let vaultNotice = "Analysed without saving to your vault (per your choice).";

      if (saveToVault) {
        const vaultResult = await savePatientMedicalDocumentToVault({
          actor,
          upload: validatedUpload,
          documentType,
          captureSource,
          aiSummary: `${result.headline}\n\n${result.summary}`,
        });
        savedToVault = vaultResult.saved;
        documentId = vaultResult.documentId;
        if (vaultResult.notice) {
          vaultNotice = vaultResult.notice;
        }
      }

      result.uploadedDocument = {
        fileName: validatedUpload.sanitizedFileName,
        mimeType: validatedUpload.mimeType,
        sizeBytes: validatedUpload.sizeBytes,
        savedToVault,
        documentId,
        vaultNotice,
      };
    }

    return privateJsonResponse(result, {
      status: 200,
      headers: buildRateLimitHeaders(limit),
    });
  } catch (error) {
    console.error("Eleehia AI route error:", error);
    return privateJsonResponse(
      { error: "Unable to process your request right now." },
      { status: 500 }
    );
  }
}
