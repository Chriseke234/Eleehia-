import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  createAppointmentSchema,
  getPatientSnapshot,
} from "@/modules/health-records/service";
import { recordAuditEvent } from "@/lib/security/audit";

/**
 * POST /api/patient/appointments
 * Validates appointment booking, checks for slot conflicts, and records audit trail.
 */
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

    // Server-side conflict guard against existing active bookings
    const existing = getPatientSnapshot().appointments;
    const conflict = existing.some(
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
          ? "Telehealth Video Consultation"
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
      patientId: "pat-001",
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
