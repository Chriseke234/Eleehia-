import {
  createMaternalCheckinSchema,
  logMaternalCheckin,
} from "@/modules/maternal-health/service";
import {
  privateJsonResponse,
  requireApiPortalAccess,
} from "@/lib/security/portal-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  try {
    const auth = await requireApiPortalAccess("patient");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "clinical_write",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/patient/maternal/checkins",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Too many check-in submissions. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json();
    const parsed = createMaternalCheckinSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid antenatal check-in data.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const checkin = await logMaternalCheckin({
      actorUserId: auth.actor.userId,
      input: parsed.data,
    });

    return privateJsonResponse(checkin, {
      status: 201,
      headers: buildRateLimitHeaders(limit),
    });
  } catch {
    return privateJsonResponse(
      { error: "Unable to save maternal check-in." },
      { status: 500 }
    );
  }
}
