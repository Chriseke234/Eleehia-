import { z } from "zod";
import {
  privateJsonResponse,
  requireApiPortalAccess,
} from "@/lib/security/portal-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";
import {
  listDoctorAffiliations,
  respondToAffiliationRequest,
  upsertIndependentPractice,
} from "@/modules/professionals/affiliations";

const practiceSchema = z.object({
  action: z.literal("upsert_practice"),
  practiceName: z.string().min(2).max(160),
  practiceType: z.enum(["independent", "telehealth_only", "clinic_private"]),
  address: z.string().max(240).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  consultationFeeNgn: z.number().min(0).max(5_000_000),
  acceptsTelehealth: z.boolean().default(true),
  acceptsInPerson: z.boolean().default(true),
});

const respondSchema = z.object({
  action: z.literal("respond_affiliation"),
  affiliationId: z.string().uuid(),
  decision: z.enum(["accept", "reject", "suspend", "terminate"]),
});

const bodySchema = z.discriminatedUnion("action", [
  practiceSchema,
  respondSchema,
]);

export async function GET() {
  const auth = await requireApiPortalAccess("professional");
  if (!auth.ok) return auth.response;

  const affiliations = await listDoctorAffiliations(auth.actor);
  return privateJsonResponse({ affiliations });
}

export async function POST(request: Request) {
  const auth = await requireApiPortalAccess("professional");
  if (!auth.ok) return auth.response;

  const limit = await checkDistributedRateLimit({
    operation: "clinical_write",
    userId: auth.actor.userId,
    ipAddress: extractClientIp(request),
    path: "/api/professionals/affiliations",
  });

  if (!limit.allowed) {
    return privateJsonResponse(
      { error: "Too many practice updates. Please wait briefly." },
      { status: 429, headers: buildRateLimitHeaders(limit) }
    );
  }

  const raw = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return privateJsonResponse(
      { error: "Invalid request payload.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (parsed.data.action === "upsert_practice") {
    const result = await upsertIndependentPractice(auth.actor, parsed.data);
    if (!result.ok) {
      return privateJsonResponse({ error: result.error }, { status: 400 });
    }
    return privateJsonResponse(result, {
      status: 201,
      headers: buildRateLimitHeaders(limit),
    });
  }

  const result = await respondToAffiliationRequest({
    actor: auth.actor,
    affiliationId: parsed.data.affiliationId,
    decision: parsed.data.decision,
  });

  if (!result.ok) {
    return privateJsonResponse({ error: result.error }, { status: 403 });
  }
  return privateJsonResponse(result, { headers: buildRateLimitHeaders(limit) });
}
