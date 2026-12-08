import {
  hospitalIntelligenceRequestSchema,
  runHospitalIntelligence,
} from "@/modules/ai/hospital-intelligence";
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
 * POST /api/ai/hospital-intelligence
 * Hardened operational summary for authorised hospital administrators.
 * Strictly scoped to aggregate organisation metrics (never individual patient PHI).
 */
export async function POST(request: Request) {
  try {
    const auth = await requireApiPortalAccess("hospital");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "ai_hospital_intelligence",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      organisationId: auth.actor.organisations[0]?.organisationId ?? null,
      path: "/api/ai/hospital-intelligence",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Rate limit exceeded. Please wait before trying again." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json();
    const parsed = hospitalIntelligenceRequestSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid operational question.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await runHospitalIntelligence({
      actor: auth.actor,
      request: parsed.data,
    });

    if (!result.ok) {
      return privateJsonResponse(
        { error: result.error },
        { status: result.status }
      );
    }

    return privateJsonResponse(result.data, {
      status: 200,
      headers: buildRateLimitHeaders(limit),
    });
  } catch {
    return privateJsonResponse(
      { error: "Unable to process hospital insights request." },
      { status: 500 }
    );
  }
}
