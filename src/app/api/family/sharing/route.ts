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
  createFamilyConnectionRequest,
  grantDirectionalRecordShare,
  revokeDirectionalRecordShare,
} from "@/modules/family/sharing";

const categoryEnum = z.enum([
  "allergies",
  "medical_history",
  "diagnoses",
  "consultations",
  "medications",
  "lab_results",
  "documents",
  "appointments",
  "maternal_health",
  "emergency_summary",
]);

const bodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("connect_family"),
    recipientEmail: z.string().email(),
    relationshipLabel: z.string().min(2).max(60),
  }),
  z.object({
    action: z.literal("grant_share"),
    recipientUserId: z.string().uuid(),
    categories: z.array(categoryEnum).min(1),
    expiresAt: z.string().datetime().nullable().optional(),
  }),
  z.object({
    action: z.literal("revoke_share"),
    permissionId: z.string().uuid(),
    reason: z.string().max(240).optional(),
  }),
]);

export async function POST(request: Request) {
  const auth = await requireApiPortalAccess("patient");
  if (!auth.ok) return auth.response;

  const limit = await checkDistributedRateLimit({
    operation: "clinical_write",
    userId: auth.actor.userId,
    ipAddress: extractClientIp(request),
    path: "/api/family/sharing",
  });

  if (!limit.allowed) {
    return privateJsonResponse(
      { error: "Too many sharing updates. Please wait briefly." },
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

  if (parsed.data.action === "connect_family") {
    const res = await createFamilyConnectionRequest({
      actor: auth.actor,
      recipientEmail: parsed.data.recipientEmail,
      relationshipLabel: parsed.data.relationshipLabel,
    });
    if (!res.ok) return privateJsonResponse({ error: res.error }, { status: 400 });
    return privateJsonResponse(res, {
      status: 201,
      headers: buildRateLimitHeaders(limit),
    });
  }

  if (parsed.data.action === "grant_share") {
    const res = await grantDirectionalRecordShare({
      actor: auth.actor,
      recipientUserId: parsed.data.recipientUserId,
      categories: parsed.data.categories,
      expiresAt: parsed.data.expiresAt ?? null,
    });
    if (!res.ok) return privateJsonResponse({ error: res.error }, { status: 400 });
    return privateJsonResponse(res, {
      status: 201,
      headers: buildRateLimitHeaders(limit),
    });
  }

  const res = await revokeDirectionalRecordShare({
    actor: auth.actor,
    permissionId: parsed.data.permissionId,
    reason: parsed.data.reason,
  });
  if (!res.ok) return privateJsonResponse({ error: res.error }, { status: 400 });
  return privateJsonResponse(res, { headers: buildRateLimitHeaders(limit) });
}
