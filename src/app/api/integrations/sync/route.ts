import {
  runEleehiaConnectSync,
  triggerSyncSchema,
} from "@/modules/integrations/service";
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
 * POST /api/integrations/sync
 * Executes a controlled Eleehia Connect sync for a connected institution.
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
      path: "/api/integrations/sync",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Sync rate limit exceeded. Please wait before retrying." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json();
    const parsed = triggerSyncSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid Eleehia Connect sync payload.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await runEleehiaConnectSync({
      actor: auth.actor,
      input: parsed.data,
    });

    if (!result.ok) {
      return privateJsonResponse(
        { error: result.error },
        { status: result.status }
      );
    }

    return privateJsonResponse(result.sync, {
      status: 200,
      headers: buildRateLimitHeaders(limit),
    });
  } catch {
    return privateJsonResponse(
      { error: "Unable to execute Eleehia Connect sync." },
      { status: 500 }
    );
  }
}
