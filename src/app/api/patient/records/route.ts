import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  createSelfRecordSchema,
  getPatientSnapshot,
} from "@/modules/health-records/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recordAuditEvent } from "@/lib/security/audit";

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const snapshot = await getPatientSnapshot(actor);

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

    const supabase = await createSupabaseServerClient();
    const snapshot = await getPatientSnapshot(actor);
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
          provenance: "patient_submitted",
          verification_status: "pending",
          author_user_id: actor.userId,
          recorded_at: recordedAt,
        })
        .select("id, recorded_at")
        .maybeSingle();

      if (error) {
        return NextResponse.json(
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
      authorName: `${actor.fullName} (Added by you)`,
      recordedAt,
    };

    await recordAuditEvent({
      actorUserId: actor.userId,
      actorRole: "patient",
      patientId,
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
