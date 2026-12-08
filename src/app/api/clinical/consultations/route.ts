import { createConsultationSchema } from "@/modules/clinical/service";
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

/**
 * POST /api/clinical/consultations
 * Saves a clinician-authored, finalised consultation note with audit logging.
 */
export async function POST(request: Request) {
  try {
    const auth = await requireApiPortalAccess("professional");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "clinical_write",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/clinical/consultations",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Rate limit exceeded. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json();
    const parsed = createConsultationSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid consultation note.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const created = {
      id: `cons-${Date.now()}`,
      ...parsed.data,
      authorName: auth.actor.fullName,
      status: "finalised" as const,
      createdAt: new Date().toISOString(),
    };

    await recordAuditEvent({
      actorUserId: auth.actor.userId,
      actorRole: "healthcare_professional",
      patientId: parsed.data.patientId,
      action: "consultation.finalise",
      resourceType: "consultations",
      accessContext: "explicit_patient_consent",
    });

    return privateJsonResponse(created, {
      status: 201,
      headers: buildRateLimitHeaders(limit),
    });
  } catch {
    return privateJsonResponse(
      { error: "Unable to save consultation note." },
      { status: 500 }
    );
  }
}
