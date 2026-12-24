import { z } from "zod";
import {
  privateJsonResponse,
  requireApiAdminPermission,
} from "@/lib/security/portal-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";
import { createAdminInvitation } from "@/modules/administration/governance";

const permissionEnum = z.enum([
  "user_management",
  "hospital_verification",
  "doctor_verification",
  "laboratory_verification",
  "pharmacy_verification",
  "subscription_management",
  "financial_operations",
  "dispute_management",
  "platform_analytics",
  "security_administration",
  "admin_provisioning",
]);

const inviteSchema = z.object({
  email: z.string().email(),
  targetTier: z.enum(["super_admin", "delegated_admin"]).default("delegated_admin"),
  permissions: z.array(permissionEnum).min(1),
  expiresInHours: z.number().int().min(1).max(168).optional(),
});

export async function POST(request: Request) {
  const auth = await requireApiAdminPermission("admin_provisioning");
  if (!auth.ok) return auth.response;

  const limit = await checkDistributedRateLimit({
    operation: "admin_operation",
    userId: auth.actor.userId,
    ipAddress: extractClientIp(request),
    path: "/api/admin/governance",
  });

  if (!limit.allowed) {
    return privateJsonResponse(
      { error: "Too many administrative provisioning requests. Please wait." },
      { status: 429, headers: buildRateLimitHeaders(limit) }
    );
  }

  const raw = await request.json().catch(() => null);
  const parsed = inviteSchema.safeParse(raw);
  if (!parsed.success) {
    return privateJsonResponse(
      { error: "Invalid administrator invitation request.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const requestOrigin = (() => {
    try {
      return new URL(request.url).origin;
    } catch {
      return undefined;
    }
  })();

  const result = await createAdminInvitation({
    actor: auth.actor,
    targetEmail: parsed.data.email,
    targetTier: parsed.data.targetTier,
    requestedPermissions: parsed.data.permissions,
    expiresInHours: parsed.data.expiresInHours,
    origin: requestOrigin,
  });

  if (!result.ok) {
    return privateJsonResponse(
      { error: result.error },
      { status: result.status ?? 403 }
    );
  }

  return privateJsonResponse(result, {
    status: 201,
    headers: buildRateLimitHeaders(limit),
  });
}
