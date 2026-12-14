import { revokeAdminInvitation } from "@/modules/administration/service";
import {
  privateJsonResponse,
  requireApiAdminPermission,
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
    const auth = await requireApiAdminPermission("admin_provisioning");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "admin_operation",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/admin/governance/[id]",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Too many administrative requests. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const { id } = await context.params;
    const result = await revokeAdminInvitation({
      actor: auth.actor,
      invitationId: id,
    });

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
      { error: "Unable to revoke administrator invitation." },
      { status: 500 }
    );
  }
}
