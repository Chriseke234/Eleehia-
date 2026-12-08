import {
  dispensePrescriptionSchema,
  recordPharmacyDispensing,
} from "@/modules/pharmacies/service";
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
 * POST /api/pharmacy/dispense
 * Records verified medication dispensing with pharmacist counseling notes.
 */
export async function POST(request: Request) {
  try {
    const auth = await requireApiPortalAccess("pharmacy");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "clinical_write",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/pharmacy/dispense",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Rate limit exceeded. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json();
    const parsed = dispensePrescriptionSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid dispensing details.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await recordPharmacyDispensing({
      actor: auth.actor,
      input: parsed.data,
    });

    if (!result.ok) {
      return privateJsonResponse(
        { error: result.error },
        { status: result.status }
      );
    }

    return privateJsonResponse(result.record, {
      status: 201,
      headers: buildRateLimitHeaders(limit),
    });
  } catch {
    return privateJsonResponse(
      { error: "Unable to record dispensing." },
      { status: 500 }
    );
  }
}
