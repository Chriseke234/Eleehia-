import {
  transitionLabOrder,
  transitionLabOrderSchema,
} from "@/modules/laboratories/service";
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
 * POST /api/laboratory/orders/[id]/transition
 * Advances a laboratory test order stage with strict sign-off authorisation.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiPortalAccess("laboratory");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "clinical_write",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/laboratory/orders/[id]/transition",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Rate limit exceeded. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = transitionLabOrderSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid laboratory order transition.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await transitionLabOrder({
      actor: auth.actor,
      orderId: id,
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
      { error: "Unable to transition laboratory order." },
      { status: 500 }
    );
  }
}
