import {
  createDepartmentSchema,
  createHospitalDepartment,
} from "@/modules/hospitals/service";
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
 * Creates and persists a new department in `public.hospital_departments`
 * within the hospital's isolated organisation scope.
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

    const body = await request.json().catch(() => null);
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

    const result = await createHospitalDepartment(auth.actor, parsed.data);
    if (!result.ok) {
      return privateJsonResponse(
        { error: result.error },
        { status: result.status, headers: buildRateLimitHeaders(limit) }
      );
    }

    return privateJsonResponse(result.department, {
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
