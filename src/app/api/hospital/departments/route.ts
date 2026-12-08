import { createDepartmentSchema } from "@/modules/hospitals/service";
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
 * POST /api/hospital/departments
 * Creates a new department within the hospital's isolated workspace.
 */
export async function POST(request: Request) {
  try {
    const auth = await requireApiPortalAccess("hospital");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "clinical_write",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      organisationId: auth.actor.organisations[0]?.organisationId ?? null,
      path: "/api/hospital/departments",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Rate limit exceeded. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json();
    const parsed = createDepartmentSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid department payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const created = {
      id: `dept-${Date.now()}`,
      name: parsed.data.name,
      headName: parsed.data.headName,
      activeClinicians: parsed.data.activeClinicians,
      dailyCapacity: parsed.data.activeClinicians * 6,
      status: "active" as const,
    };

    await recordAuditEvent({
      actorUserId: auth.actor.userId,
      actorRole: "hospital_admin",
      action: "hospital.department_create",
      resourceType: "hospital_departments",
      accessContext: "hospital_operations",
      metadata: { departmentName: created.name },
    });

    return privateJsonResponse(created, {
      status: 201,
      headers: buildRateLimitHeaders(limit),
    });
  } catch {
    return privateJsonResponse(
      { error: "Unable to create department." },
      { status: 500 }
    );
  }
}
