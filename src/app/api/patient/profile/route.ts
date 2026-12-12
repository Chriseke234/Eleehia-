import {
  getProgressivePatientProfile,
  updatePatientProfileSchema,
  updateProgressivePatientProfile,
} from "@/modules/health-records/patient-profile";
import {
  privateJsonResponse,
  requireApiPortalAccess,
} from "@/lib/security/portal-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireApiPortalAccess("patient");
  if (!auth.ok) return auth.response;

  const profile = await getProgressivePatientProfile(auth.actor);
  return privateJsonResponse({ profile }, { status: 200 });
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireApiPortalAccess("patient");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "clinical_write",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/patient/profile",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Too many profile updates. Please wait a moment and try again." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json();
    const parsed = updatePatientProfileSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Please check your profile inputs.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await updateProgressivePatientProfile(auth.actor, parsed.data);
    if (!result.ok) {
      return privateJsonResponse(
        { error: result.error },
        { status: 500, headers: buildRateLimitHeaders(limit) }
      );
    }

    return privateJsonResponse(
      { profile: result.profile },
      { status: 200, headers: buildRateLimitHeaders(limit) }
    );
  } catch {
    return privateJsonResponse(
      { error: "Unable to update your health profile right now." },
      { status: 500 }
    );
  }
}
