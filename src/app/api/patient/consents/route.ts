import {
  createConsentSchema,
  createPatientConsent,
  listPatientAccessHistory,
  listPatientConsents,
} from "@/modules/privacy/service";
import {
  privateJsonResponse,
  requireApiPortalAccess,
} from "@/lib/security/portal-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

export async function GET(request: Request) {
  try {
    const auth = await requireApiPortalAccess("patient");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "search_discovery",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/patient/consents",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Too many requests. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const [consents, accessHistory] = await Promise.all([
      listPatientConsents(auth.actor),
      listPatientAccessHistory(auth.actor, 15),
    ]);

    return privateJsonResponse(
      { consents, accessHistory },
      { status: 200, headers: buildRateLimitHeaders(limit) }
    );
  } catch {
    return privateJsonResponse(
      { error: "Unable to load privacy permissions." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiPortalAccess("patient");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "clinical_write",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/patient/consents",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Too many requests. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json();
    const parsed = createConsentSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        {
          error: "Please check the sharing details and try again.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await createPatientConsent(auth.actor, parsed.data);
    if (!result.ok) {
      return privateJsonResponse(
        { error: result.error },
        { status: result.status, headers: buildRateLimitHeaders(limit) }
      );
    }

    return privateJsonResponse(
      { consent: result.consent },
      { status: 201, headers: buildRateLimitHeaders(limit) }
    );
  } catch {
    return privateJsonResponse(
      { error: "Unable to create sharing permission." },
      { status: 500 }
    );
  }
}
