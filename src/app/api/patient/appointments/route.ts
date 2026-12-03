import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  createAppointmentSchema,
  getPatientSnapshot,
} from "@/modules/health-records/service";
import { recordAuditEvent } from "@/lib/security/audit";

export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid appointment details.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const snapshot = await getPatientSnapshot(actor);
    const conflict = snapshot.appointments.some(
      (apt) =>
        apt.status !== "cancelled" &&
        apt.doctorName === parsed.data.doctorName &&
        apt.scheduledStart === parsed.data.scheduledStart
    );

    if (conflict) {
      return NextResponse.json(
        {
          error:
            "That time slot is already booked with this clinician. Please choose another slot.",
        },
        { status: 409 }
      );
    }

    const startDate = new Date(parsed.data.scheduledStart);
    const endDate = new Date(startDate.getTime() + 30 * 60 * 1000);

    const created = {
      id: `apt-${Date.now()}`,
      doctorName: parsed.data.doctorName,
      specialty: parsed.data.specialty,
      hospitalName: parsed.data.hospitalName,
      location:
        parsed.data.appointmentType === "telehealth"
          ? "Video Visit"
          : parsed.data.hospitalName,
      appointmentType: parsed.data.appointmentType,
      scheduledStart: startDate.toISOString(),
      scheduledEnd: endDate.toISOString(),
      status: "scheduled" as const,
      reason: parsed.data.reason,
    };

    await recordAuditEvent({
      actorUserId: actor.userId,
      actorRole: "patient",
      patientId: snapshot.patientProfile.id,
      action: "appointment.create",
      resourceType: "appointments",
      accessContext: "patient_self",
      metadata: {
        doctorName: parsed.data.doctorName,
        appointmentType: parsed.data.appointmentType,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create appointment." },
      { status: 500 }
    );
  }
}
