import type { ConversationTurn, EleehiaAIResponse } from "@/modules/ai/engine";
import type { AttachedMedicalDocument } from "@/components/patient/medical-document-capture";

export interface SubmitCompanionQueryParams {
  mode: "companion" | "document_reader";
  message: string;
  includeMyRecords: boolean;
  conversationId?: string | null;
  conversationHistory?: ConversationTurn[];
  attached?: AttachedMedicalDocument | null;
  saveToVault?: boolean;
  documentType?: string;
}

/**
 * Shared client helper for submitting text or multipart medical-report queries
 * to `POST /api/ai/companion` without duplicating FormData/JSON handling.
 */
export async function submitCompanionQuery(
  params: SubmitCompanionQueryParams
): Promise<
  | { ok: true; data: EleehiaAIResponse }
  | { ok: false; error: string }
> {
  try {
    let res: Response;

    if (params.attached) {
      const formData = new FormData();
      formData.append("mode", params.mode);
      formData.append("message", params.message.trim());
      formData.append("includeMyRecords", String(params.includeMyRecords));
      formData.append("saveToVault", String(Boolean(params.saveToVault)));
      formData.append("documentType", params.documentType || "lab_report");
      formData.append("captureSource", params.attached.captureSource);
      if (params.conversationId) {
        formData.append("conversationId", params.conversationId);
      }
      if (params.conversationHistory && params.conversationHistory.length > 0) {
        formData.append(
          "conversationHistory",
          JSON.stringify(params.conversationHistory)
        );
      }
      formData.append("file", params.attached.file);

      res = await fetch("/api/ai/companion", {
        method: "POST",
        body: formData,
      });
    } else {
      res = await fetch("/api/ai/companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: params.mode,
          message: params.message,
          includeMyRecords: params.includeMyRecords,
          ...(params.conversationId
            ? { conversationId: params.conversationId }
            : {}),
          ...(params.conversationHistory &&
          params.conversationHistory.length > 0
            ? { conversationHistory: params.conversationHistory }
            : {}),
        }),
      });
    }

    const payload = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        error:
          (payload as { error?: string }).error ||
          "Unable to process your request right now.",
      };
    }

    return { ok: true, data: payload as EleehiaAIResponse };
  } catch {
    return {
      ok: false,
      error: "Network error while processing your request.",
    };
  }
}
