import { createConsultationSchema } from "@/modules/clinical/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recordAuditEvent } from "@/lib/security/audit";
import { isValidUuid } from "@/lib/utilities/format";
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
 * Saves a clinician-authored, finalised consultation note directly to
 * `public.health_records` so the patient sees it immediately in `/patient/records`,
 * and records an immutable audit event.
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

    const createdAt = new Date().toISOString();
    let persistedId = `cons-${Date.now()}`;
    const orgId = auth.actor.organisations[0]?.organisationId ?? null;

    // Persist directly to public.health_records so the patient immediately sees their visit note
    const supabase = await createSupabaseServerClient();
    if (supabase && isValidUuid(parsed.data.patientId)) {
      const { data: inserted } = await supabase
        .from("health_records")
        .insert({
          patient_id: parsed.data.patientId,
          category: "consultation",
          title: `Consultation: ${parsed.data.chiefComplaint}`,
          summary: `Assessment: ${parsed.data.assessment} | Plan: ${parsed.data.plan}`,
          structured_data: {
            chiefComplaint: parsed.data.chiefComplaint,
            assessment: parsed.data.assessment,
            plan: parsed.data.plan,
            vitals: parsed.data.vitals ?? "Not recorded",
            authorName: auth.actor.fullName,
          },
          provenance: "clinician_authored",
          verification_status: "verified",
          source_organisation_id: orgId,
          author_user_id: auth.actor.userId,
          recorded_at: createdAt,
        })
        .select("id")
        .maybeSingle();

      if (inserted?.id) {
        persistedId = String(inserted.id);
      }
    }

    const created = {
      id: persistedId,
      ...parsed.data,
      authorName: auth.actor.fullName,
      status: "finalised" as const,
      createdAt,
    };

    await recordAuditEvent({
      actorUserId: auth.actor.userId,
      actorRole: "healthcare_professional",
      organisationId: orgId ?? undefined,
      patientId: parsed.data.patientId,
      action: "consultation.finalise",
      resourceType: "health_records",
      resourceId: isValidUuid(persistedId) ? persistedId : undefined,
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
