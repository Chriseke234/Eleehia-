import { revokeFacilityStaffInvitation } from "@/modules/hospitals/service";
import {
  privateJsonResponse,
  requireApiPortalAccess,
} from "@/lib/security/portal-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiPortalAccess("hospital");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "clinical_write",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      organisationId: auth.actor.organisations[0]?.organisationId ?? null,
      path: "/api/hospital/staff-invites/[id]",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Rate limit exceeded. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const { id } = await context.params;
    const result = await revokeFacilityStaffInvitation(auth.actor, id);
    if (!result.ok) {
      return privateJsonResponse(
        { error: result.error },
        { status: result.status, headers: buildRateLimitHeaders(limit) }
      );
    }

    return privateJsonResponse(
      { revoked: true },
      { status: 200, headers: buildRateLimitHeaders(limit) }
    );
  } catch {
    return privateJsonResponse(
      { error: "Unable to revoke invitation." },
      { status: 500 }
    );
  }
}
