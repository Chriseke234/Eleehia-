import {
  createAppointmentSchema,
  getPatientSnapshot,
} from "@/modules/health-records/service";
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

export async function POST(request: Request) {
  try {
    const auth = await requireApiPortalAccess("patient");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "appointment_create",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/patient/appointments",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Too many booking attempts. Please wait a moment and try again." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json();
    const parsed = createAppointmentSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid appointment details.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const snapshot = await getPatientSnapshot(auth.actor);
    const conflict = snapshot.appointments.some(
      (apt) =>
        apt.status !== "cancelled" &&
        apt.doctorName === parsed.data.doctorName &&
        apt.scheduledStart === parsed.data.scheduledStart
    );

    if (conflict) {
      return privateJsonResponse(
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
      actorUserId: auth.actor.userId,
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

    return privateJsonResponse(created, {
      status: 201,
      headers: buildRateLimitHeaders(limit),
    });
  } catch {
    return privateJsonResponse(
      { error: "Unable to create appointment." },
      { status: 500 }
    );
  }
}
