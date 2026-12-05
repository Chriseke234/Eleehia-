import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAdminPermission } from "@/lib/security/portal-guard";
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

  const raw = await request.json().catch(() => null);
  const parsed = inviteSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid administrator invitation request.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const result = await createAdminInvitation({
    actor: auth.actor,
    targetEmail: parsed.data.email,
    targetTier: parsed.data.targetTier,
    requestedPermissions: parsed.data.permissions,
    expiresInHours: parsed.data.expiresInHours,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 403 });
  }

  return NextResponse.json(result, { status: 201 });
}
