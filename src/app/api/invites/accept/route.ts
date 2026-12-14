import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";
import { getCurrentActor } from "@/modules/identity/service";
import { recordAuditEvent } from "@/lib/security/audit";
import { privateJsonResponse } from "@/lib/security/portal-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

function workspaceForStaffRole(role: string): string {
  if (role.startsWith("laboratory_")) return "/laboratory";
  if (role.startsWith("pharmacy_")) return "/pharmacy";
  return "/hospital";
}

/**
 * POST /api/invites/accept
 * Lets a signed-in user accept a pending Facility Staff Invitation or
 * Administrator Invitation matching their verified email address,
 * provisioning their role and organisation membership server-side.
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return privateJsonResponse(
        { error: "Please sign in with the invited email address first." },
        { status: 401 }
      );
    }

    const limit = await checkDistributedRateLimit({
      operation: "auth_login",
      userId: actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/invites/accept",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Too many attempts. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const adminClient =
      createSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!adminClient) {
      return privateJsonResponse(
        { error: "Database connection unavailable." },
        { status: 503 }
      );
    }

    const normalizedEmail = actor.email.trim().toLowerCase();
    const nowIso = new Date().toISOString();

    // 1. Check pending facility staff invitations for this email
    const { data: staffInvite } = await adminClient
      .from("facility_staff_invitations")
      .select("id, organisation_id, staff_role, job_title, department, expires_at")
      .ilike("email", normalizedEmail)
      .eq("status", "pending")
      .gt("expires_at", nowIso)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (staffInvite) {
      await adminClient.from("organisation_members").upsert(
        {
          organisation_id: staffInvite.organisation_id,
          user_id: actor.userId,
          role: staffInvite.staff_role,
          job_title: staffInvite.job_title,
          department: staffInvite.department,
          is_active: true,
        },
        { onConflict: "organisation_id,user_id" }
      );

      await adminClient.from("user_roles").upsert(
        {
          user_id: actor.userId,
          role: staffInvite.staff_role,
        },
        { onConflict: "user_id,role" }
      );

      await adminClient
        .from("facility_staff_invitations")
        .update({ status: "accepted" })
        .eq("id", staffInvite.id);

      await recordAuditEvent({
        actorUserId: actor.userId,
        organisationId: String(staffInvite.organisation_id),
        action: "hospital.staff_invite_accepted",
        resourceType: "facility_staff_invitations",
        resourceId: String(staffInvite.id),
        accessContext: "invited_onboarding",
      });

      return privateJsonResponse(
        {
          accepted: true,
          kind: "facility_staff",
          role: staffInvite.staff_role,
          redirectTo: workspaceForStaffRole(String(staffInvite.staff_role)),
        },
        { status: 200, headers: buildRateLimitHeaders(limit) }
      );
    }

    // 2. Check pending administrator invitations for this email
    const { data: adminInvite } = await adminClient
      .from("admin_invitations")
      .select("id, target_tier, assigned_permissions, expires_at")
      .ilike("email", normalizedEmail)
      .eq("status", "pending")
      .gt("expires_at", nowIso)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (adminInvite) {
      const assignedRole =
        adminInvite.target_tier === "super_admin"
          ? "super_admin"
          : "platform_admin";

      await adminClient.from("user_roles").upsert(
        { user_id: actor.userId, role: assignedRole },
        { onConflict: "user_id,role" }
      );

      const perms = Array.isArray(adminInvite.assigned_permissions)
        ? (adminInvite.assigned_permissions as string[])
        : [];
      for (const perm of perms) {
        await adminClient.from("admin_permission_grants").insert({
          user_id: actor.userId,
          permission: perm,
          granted_by: actor.userId,
        });
      }

      await adminClient
        .from("admin_invitations")
        .update({
          status: "accepted",
          accepted_by: actor.userId,
          accepted_at: nowIso,
        })
        .eq("id", adminInvite.id);

      await recordAuditEvent({
        actorUserId: actor.userId,
        actorRole: assignedRole,
        action: "admin.invitation_accepted",
        resourceType: "admin_invitations",
        resourceId: String(adminInvite.id),
        accessContext: "platform_governance",
      });

      return privateJsonResponse(
        {
          accepted: true,
          kind: "admin",
          role: assignedRole,
          redirectTo: "/admin",
        },
        { status: 200, headers: buildRateLimitHeaders(limit) }
      );
    }

    return privateJsonResponse(
      {
        error:
          "No active pending invitation was found for your email address. Ask your facility or platform administrator to send a fresh invite.",
      },
      { status: 404, headers: buildRateLimitHeaders(limit) }
    );
  } catch {
    return privateJsonResponse(
      { error: "Unable to accept invitation right now." },
      { status: 500 }
    );
  }
}
