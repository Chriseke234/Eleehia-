import {
  processVerificationDecision,
  verificationDecisionSchema,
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

/**
 * POST /api/admin/verifications/[id]
 * Approves or rejects an institutional or clinician verification request.
 * Enforces admin role, live active status, distributed rate limit, and private no-store headers.
 */
export async function POST(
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
      path: "/api/admin/verifications/[id]",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Administrative request limit exceeded. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = verificationDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid verification decision.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await processVerificationDecision({
      actor: auth.actor,
      verificationId: id,
      input: parsed.data,
    });

    if (!result.ok) {
      return privateJsonResponse(
        { error: result.error },
        { status: result.status }
      );
    }

    return privateJsonResponse(result, {
      status: 200,
      headers: buildRateLimitHeaders(limit),
    });
  } catch {
    return privateJsonResponse(
      { error: "Unable to update verification request." },
      { status: 500 }
    );
  }
}
