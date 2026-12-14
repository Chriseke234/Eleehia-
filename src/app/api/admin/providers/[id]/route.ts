import {
  providerStatusUpdateSchema,
  updateEntityVerificationStatus,
} from "@/modules/administration/service";
import {
  privateJsonResponse,
  requireApiPortalAccess,
} from "@/lib/security/portal-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiPortalAccess("admin");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "admin_operation",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/admin/providers/[id]",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Administrative request limit exceeded. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = providerStatusUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid provider status update.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await updateEntityVerificationStatus({
      actor: auth.actor,
      targetId: id,
      input: parsed.data,
    });

    if (!result.ok) {
      return privateJsonResponse(
        { error: result.error },
        { status: result.status, headers: buildRateLimitHeaders(limit) }
      );
    }

    return privateJsonResponse(result, {
      status: 200,
      headers: buildRateLimitHeaders(limit),
    });
  } catch {
    return privateJsonResponse(
      { error: "Unable to update provider status." },
      { status: 500 }
    );
  }
}
