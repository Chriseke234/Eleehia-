import type { AppRole } from "@/types/domain";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AuditEventInput {
  actorUserId: string | null;
  actorRole?: AppRole;
  organisationId?: string;
  patientId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  accessContext: string;
  metadata?: Record<string, unknown>;
}

/**
 * Server-side Audit Logger.
 * Persists sensitive healthcare access and workflow events to `public.audit_logs`
 * when Supabase is connected, and emits structured JSON logs in all environments.
 */
export async function recordAuditEvent(event: AuditEventInput): Promise<void> {
  const timestamp = new Date().toISOString();

  // Structured server log (never logs raw PHI payloads)
  console.info(
    JSON.stringify({
      type: "eleehia.audit",
      timestamp,
      action: event.action,
      resourceType: event.resourceType,
      resourceId: event.resourceId ?? null,
      actorUserId: event.actorUserId,
      accessContext: event.accessContext,
    })
  );

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return;

    await supabase.from("audit_logs").insert({
      actor_user_id: event.actorUserId,
      actor_role: event.actorRole ?? null,
      organisation_id: event.organisationId ?? null,
      patient_id: event.patientId ?? null,
      action: event.action,
      resource_type: event.resourceType,
      resource_id: event.resourceId ?? null,
      access_context: event.accessContext,
      metadata: event.metadata ?? {},
    });
  } catch (err) {
    // Audit logging must not crash user flows if DB is unreachable during local dev
    console.warn("Audit log persistence skipped:", err);
  }
}
