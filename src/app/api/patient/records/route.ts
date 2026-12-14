import {
  createSelfRecordSchema,
  getPatientSnapshot,
} from "@/modules/health-records/service";
import {
  saveHealthRecordFileToStorage,
  validateAndPrepareHealthRecordFile,
} from "@/modules/health-records/document-upload";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recordAuditEvent } from "@/lib/security/audit";
import {
  privateJsonResponse,
  requireApiPortalAccess,
} from "@/lib/security/portal-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

export async function GET() {
  const auth = await requireApiPortalAccess("patient");
  if (!auth.ok) return auth.response;

  const snapshot = await getPatientSnapshot(auth.actor);

  await recordAuditEvent({
    actorUserId: auth.actor.userId,
    actorRole: "patient",
    patientId: snapshot.patientProfile.id,
    action: "phr.read",
    resourceType: "health_records",
    accessContext: "patient_self",
  });

  return privateJsonResponse(snapshot, { status: 200 });
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiPortalAccess("patient");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "clinical_write",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/patient/records",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Too many record updates. Please wait a moment and try again." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const contentType = request.headers.get("content-type") || "";
    let body: Record<string, unknown>;
    let uploadedFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const rawFile = formData.get("file");
      if (rawFile && rawFile instanceof File && rawFile.size > 0) {
        uploadedFile = rawFile;
      }

      const rawCategory = String(formData.get("category") || "document");
      const rawTitle = String(formData.get("title") || "").trim();
      const rawSummary = String(formData.get("summary") || "").trim();

      const fallbackTitle = uploadedFile
        ? uploadedFile.name
            .replace(/\.[^.]+$/, "")
            .replace(/[_-]+/g, " ")
            .trim()
            .slice(0, 120) || "Uploaded Health File"
        : "";

      body = {
        category: rawCategory,
        title: rawTitle || fallbackTitle,
        summary:
          rawSummary ||
          (uploadedFile
            ? `Patient-uploaded health record file (${uploadedFile.name}).`
            : ""),
      };
    } else {
      body = (await request.json()) as Record<string, unknown>;
    }

    const parsed = createSelfRecordSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    let structuredData: Record<string, string | number | boolean> | undefined;

    if (uploadedFile) {
      const prepared = await validateAndPrepareHealthRecordFile(uploadedFile);
      if (!prepared.ok) {
        return privateJsonResponse(
          { error: prepared.error },
          { status: 400, headers: buildRateLimitHeaders(limit) }
        );
      }

      const stored = await saveHealthRecordFileToStorage({
        actor: auth.actor,
        upload: prepared.payload,
        title: parsed.data.title,
      });

      if (!stored.saved) {
        return privateJsonResponse(
          {
            error:
              stored.notice || "Unable to store your uploaded health file.",
          },
          { status: 500, headers: buildRateLimitHeaders(limit) }
        );
      }

      structuredData = {
        attachmentFileName: stored.fileName,
        attachmentMimeType: stored.mimeType,
        attachmentSizeKb: Math.max(1, Math.round(stored.sizeBytes / 1024)),
        ...(stored.documentId ? { attachmentDocumentId: stored.documentId } : {}),
      };
    }

    const supabase = await createSupabaseServerClient();
    const snapshot = await getPatientSnapshot(auth.actor);
    const patientId = snapshot.patientProfile.id;

    let id = `rec-${Date.now()}`;
    let recordedAt = parsed.data.recordedAt || new Date().toISOString();

    if (supabase) {
      const { data, error } = await supabase
        .from("health_records")
        .insert({
          patient_id: patientId,
          category: parsed.data.category,
          title: parsed.data.title,
          summary: parsed.data.summary,
          structured_data: structuredData ?? {},
          provenance: "patient_submitted",
          verification_status: "pending",
          author_user_id: auth.actor.userId,
          recorded_at: recordedAt,
        })
        .select("id, recorded_at")
        .maybeSingle();

      if (error) {
        return privateJsonResponse(
          { error: "Unable to save record to your profile." },
          { status: 500 }
        );
      }

      if (data) {
        id = data.id as string;
        recordedAt = data.recorded_at as string;
      }
    }

    const createdRecord = {
      id,
      patientId,
      category: parsed.data.category,
      title: parsed.data.title,
      summary: parsed.data.summary,
      provenance: "patient_submitted" as const,
      verificationStatus: "pending" as const,
      sourceInstitution: null,
      authorName: `${auth.actor.fullName} (Added by you)`,
      recordedAt,
      structuredData,
    };

    await recordAuditEvent({
      actorUserId: auth.actor.userId,
      actorRole: "patient",
      patientId,
      action: "phr.create_self_submitted",
      resourceType: "health_records",
      accessContext: "patient_self",
      metadata: { category: parsed.data.category },
    });

    return privateJsonResponse(createdRecord, {
      status: 201,
      headers: buildRateLimitHeaders(limit),
    });
  } catch {
    return privateJsonResponse(
      { error: "Unable to save health record." },
      { status: 500 }
    );
  }
}
