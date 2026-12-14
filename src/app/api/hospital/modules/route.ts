import {
  updateHospitalModuleToggle,
  updateModuleSchema,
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

export async function PATCH(request: Request) {
  try {
    const auth = await requireApiPortalAccess("hospital");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "clinical_write",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      organisationId: auth.actor.organisations[0]?.organisationId ?? null,
      path: "/api/hospital/modules",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Rate limit exceeded. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = updateModuleSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        { error: "Invalid module toggle request." },
        { status: 400 }
      );
    }

    const result = await updateHospitalModuleToggle(auth.actor, parsed.data);
    if (!result.ok) {
      return privateJsonResponse(
        { error: result.error },
        { status: result.status, headers: buildRateLimitHeaders(limit) }
      );
    }

    return privateJsonResponse(
      { modules: result.modules },
      { status: 200, headers: buildRateLimitHeaders(limit) }
    );
  } catch {
    return privateJsonResponse(
      { error: "Unable to update module settings." },
      { status: 500 }
    );
  }
}
