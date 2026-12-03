import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  createSelfRecordSchema,
  getPatientSnapshot,
} from "@/modules/health-records/service";
import { recordAuditEvent } from "@/lib/security/audit";

/**
 * GET /api/patient/records
 * Returns the authenticated patient's longitudinal health snapshot.
 */
export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const snapshot = getPatientSnapshot();

  await recordAuditEvent({
    actorUserId: actor.userId,
    actorRole: "patient",
    patientId: snapshot.patientProfile.id,
    action: "phr.read",
    resourceType: "health_records",
    accessContext: "patient_self",
  });

  return NextResponse.json(snapshot, { status: 200 });
}

/**
 * POST /api/patient/records
 * Creates a patient-submitted personal health record entry with explicit provenance.
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createSelfRecordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const createdRecord = {
      id: `rec-${Date.now()}`,
      patientId: "pat-001",
      category: parsed.data.category,
      title: parsed.data.title,
      summary: parsed.data.summary,
      provenance: "patient_submitted" as const,
      verificationStatus: "pending" as const,
      sourceInstitution: null,
      authorName: `${actor.fullName} (Self-reported)`,
      recordedAt: parsed.data.recordedAt || new Date().toISOString(),
    };

    await recordAuditEvent({
      actorUserId: actor.userId,
      actorRole: "patient",
      patientId: "pat-001",
      action: "phr.create_self_submitted",
      resourceType: "health_records",
      accessContext: "patient_self",
      metadata: { category: parsed.data.category },
    });

    return NextResponse.json(createdRecord, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to save health record." },
      { status: 500 }
    );
  }
}
