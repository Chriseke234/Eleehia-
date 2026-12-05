import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthenticatedActor } from "@/types/domain";

/**
 * Revision 1.1 Section 6: Directional Family Sharing & Granular Record Permissions.
 *
 * Security Invariants:
 * 1. Family membership alone NEVER exposes medical records.
 * 2. Record-sharing permissions are strictly directional:
 *    Permission(ownerUserId -> recipientUserId) NEVER grants recipient -> owner access.
 * 3. Record owners explicitly approve specific categories and can revoke access at any time.
 */

export type ShareableRecordCategory =
  | "allergies"
  | "medical_history"
  | "diagnoses"
  | "consultations"
  | "medications"
  | "lab_results"
  | "documents"
  | "appointments"
  | "maternal_health"
  | "emergency_summary";

export interface DirectionalSharePermission {
  id: string;
  ownerUserId: string;
  ownerPatientId: string;
  recipientUserId: string;
  categories: ShareableRecordCategory[];
  isActive: boolean;
  expiresAt: string | null;
  revokedAt: string | null;
}

/**
 * Pure directional access check (used both in server-side enforcement and unit tests).
 * Notice:
 * - Being in the same family group does NOT grant access (`familyMembershipExists` is ignored).
 * - Only an active, unrevoked, unexpired directional permission where
 *   `perm.ownerUserId === ownerUserId && perm.recipientUserId === accessorUserId`
 *   and `perm.categories.includes(requestedCategory)` grants access.
 */
export function evaluateDirectionalShareAccess(params: {
  ownerUserId: string;
  accessorUserId: string;
  requestedCategory: ShareableRecordCategory;
  permissions: DirectionalSharePermission[];
  now?: Date;
}): { allowed: boolean; permissionId?: string; reason: string } {
  const {
    ownerUserId,
    accessorUserId,
    requestedCategory,
    permissions,
    now = new Date(),
  } = params;

  if (ownerUserId === accessorUserId) {
    return { allowed: true, reason: "owner_self" };
  }

  const matching = permissions.find((perm) => {
    if (perm.ownerUserId !== ownerUserId) return false;
    if (perm.recipientUserId !== accessorUserId) return false;
    if (!perm.isActive || perm.revokedAt !== null) return false;
    if (perm.expiresAt && new Date(perm.expiresAt).getTime() <= now.getTime()) {
      return false;
    }
    return perm.categories.includes(requestedCategory);
  });

  if (!matching) {
    return {
      allowed: false,
      reason: "no_active_directional_permission_for_category",
    };
  }

  return {
    allowed: true,
    permissionId: matching.id,
    reason: "directional_permission_granted",
  };
}

/**
 * Sends a family connection request (does NOT grant any medical record access).
 */
export async function createFamilyConnectionRequest(params: {
  actor: AuthenticatedActor;
  recipientEmail: string;
  relationshipLabel: string;
}): Promise<{ ok: boolean; requestId?: string; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Database connection unavailable." };

  const { data, error } = await supabase
    .from("family_connection_requests")
    .insert({
      requester_user_id: params.actor.userId,
      recipient_email: params.recipientEmail.trim().toLowerCase(),
      relationship_label: params.relationshipLabel.trim(),
      status: "pending",
    })
    .select("id")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Unable to send request." };
  }

  return { ok: true, requestId: data.id as string };
}

/**
 * Grants an explicit, directional, category-scoped record-sharing permission
 * from the signed-in record owner to a specific recipient user.
 */
export async function grantDirectionalRecordShare(params: {
  actor: AuthenticatedActor;
  recipientUserId: string;
  categories: ShareableRecordCategory[];
  expiresAt?: string | null;
}): Promise<{ ok: boolean; permissionId?: string; error?: string }> {
  if (params.actor.userId === params.recipientUserId) {
    return { ok: false, error: "You cannot create a sharing permission with yourself." };
  }
  if (params.categories.length === 0) {
    return { ok: false, error: "Select at least one record category to share." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Database connection unavailable." };

  const { data: patient } = await supabase
    .from("patients")
    .select("id")
    .eq("user_id", params.actor.userId)
    .maybeSingle();

  if (!patient) {
    return { ok: false, error: "Patient profile not found." };
  }

  const { data: perm, error: permError } = await supabase
    .from("record_sharing_permissions")
    .insert({
      owner_patient_id: patient.id,
      owner_user_id: params.actor.userId,
      recipient_user_id: params.recipientUserId,
      is_active: true,
      expires_at: params.expiresAt ?? null,
    })
    .select("id")
    .single();

  if (permError || !perm) {
    return { ok: false, error: permError?.message ?? "Unable to grant permission." };
  }

  const items = params.categories.map((category) => ({
    permission_id: perm.id,
    record_category: category,
    access_level: "read_only",
  }));

  const { error: itemsError } = await supabase
    .from("record_sharing_permission_items")
    .insert(items);

  if (itemsError) {
    return { ok: false, error: itemsError.message };
  }

  return { ok: true, permissionId: perm.id as string };
}

/**
 * Immediately revokes a directional record-sharing permission owned by the actor.
 */
export async function revokeDirectionalRecordShare(params: {
  actor: AuthenticatedActor;
  permissionId: string;
  reason?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Database connection unavailable." };

  const { error } = await supabase
    .from("record_sharing_permissions")
    .update({
      is_active: false,
      revoked_at: new Date().toISOString(),
      revoked_reason: params.reason ?? "Revoked by record owner",
    })
    .eq("id", params.permissionId)
    .eq("owner_user_id", params.actor.userId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
