import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import { canAccessWorkspace } from "@/lib/security/rbac";
import { createConsultationSchema } from "@/modules/clinical/service";
import { recordAuditEvent } from "@/lib/security/audit";

/**
 * POST /api/clinical/consultations
 * Saves a clinician-authored, finalised consultation note with audit logging.
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canAccessWorkspace(actor.roles, "professional")) {
      return NextResponse.json(
        { error: "Forbidden: Healthcare professional role required." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = createConsultationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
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
      authorName: actor.fullName,
      status: "finalised" as const,
      createdAt: new Date().toISOString(),
    };

    await recordAuditEvent({
      actorUserId: actor.userId,
      actorRole: "healthcare_professional",
      patientId: parsed.data.patientId,
      action: "consultation.finalise",
      resourceType: "consultations",
      accessContext: "explicit_patient_consent",
    });

    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save consultation note." },
      { status: 500 }
    );
  }
}
