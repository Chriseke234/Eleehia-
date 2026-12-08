import {
  addFamilyMemberProfile,
  createFamilyMemberSchema,
} from "@/modules/family/service";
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
      path: "/api/patient/family",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Too many requests. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json();
    const parsed = createFamilyMemberSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Invalid family member details.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const member = await addFamilyMemberProfile({
      actorUserId: auth.actor.userId,
      input: parsed.data,
    });

    return privateJsonResponse(member, {
      status: 201,
      headers: buildRateLimitHeaders(limit),
    });
  } catch {
    return privateJsonResponse(
      { error: "Unable to add family member." },
      { status: 500 }
    );
  }
}
