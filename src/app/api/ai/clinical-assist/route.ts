import {
  clinicalAssistRequestSchema,
  runClinicalAdminAssist,
} from "@/modules/ai/clinical-assist";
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
 * POST /api/ai/clinical-assist
 * Hardened Eleehia AI clinical administration assistant for authorised clinicians.
 */
export async function POST(request: Request) {
  try {
    const auth = await requireApiPortalAccess("professional");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "ai_clinical_assist",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/ai/clinical-assist",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Rate limit exceeded. Please wait briefly before retrying." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json();
    const parsed = clinicalAssistRequestSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid clinical draft input.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await runClinicalAdminAssist({
      request: parsed.data,
      actorUserId: auth.actor.userId,
    });

    return privateJsonResponse(result, {
      status: 200,
      headers: buildRateLimitHeaders(limit),
    });
  } catch {
    return privateJsonResponse(
      { error: "Unable to run clinical admin assistant." },
      { status: 500 }
    );
  }
}
