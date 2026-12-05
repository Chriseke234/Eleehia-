import { createSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * Revision 1.1 & Security Spec Section 15:
 * Structured Security Monitoring & Sanitized Event Logging.
 *
 * Guarantees:
 * - Never logs passwords, access tokens, secrets, cookies, or full medical documents.
 * - Persists high-signal security telemetry to `public.security_events` when
 *   server-side credentials are available, and emits structured JSON logs.
 */

export type SecurityEventType =
  | "auth_failed"
  | "unauthorized_portal_attempt"
  | "unauthorized_admin_attempt"
  | "cross_user_idor_attempt"
  | "cross_org_access_attempt"
  | "rate_limit_exceeded"
  | "csrf_origin_rejected"
  | "invalid_webhook_signature"
  | "malicious_upload_blocked"
  | "admin_escalation_blocked"
  | "admin_revoked_access_attempt";

export type SecuritySeverity = "low" | "medium" | "high" | "critical";

const REDACTED_KEY_PATTERN =
  /password|secret|token|authorization|cookie|apikey|api_key|clinical_note|document_text|raw_text|prescription_body/i;

/**
 * Recursively redacts sensitive keys and truncates overly long strings
 * so security logs never accidentally store credentials or clinical PHI.
 */
export function sanitizeSecurityMetadata(
  input: Record<string, unknown> | undefined
): Record<string, unknown> {
  if (!input) return {};
  const output: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(input)) {
    if (REDACTED_KEY_PATTERN.test(key)) {
      output[key] = "[REDACTED]";
      continue;
    }

    if (typeof value === "string") {
      output[key] = value.length > 240 ? `${value.slice(0, 240)}...[TRUNCATED]` : value;
    } else if (
      typeof value === "number" ||
      typeof value === "boolean" ||
      value === null
    ) {
      output[key] = value;
    } else if (Array.isArray(value)) {
      output[key] = value.slice(0, 10).map((item) =>
        typeof item === "string" ? item.slice(0, 80) : typeof item
      );
    } else if (typeof value === "object") {
      output[key] = sanitizeSecurityMetadata(value as Record<string, unknown>);
    }
  }

  return output;
}

export interface SecurityEventInput {
  userId?: string | null;
  eventType: SecurityEventType;
  severity: SecuritySeverity;
  ipAddress?: string | null;
  path?: string | null;
  details?: Record<string, unknown>;
}

export async function recordSecurityEvent(
  event: SecurityEventInput
): Promise<void> {
  const sanitizedDetails = sanitizeSecurityMetadata(event.details);
  const payload = {
    type: "eleehia.security_event",
    timestamp: new Date().toISOString(),
    eventType: event.eventType,
    severity: event.severity,
    userId: event.userId ?? null,
    ipAddress: event.ipAddress ?? null,
    path: event.path ?? null,
    details: sanitizedDetails,
  };

  if (event.severity === "high" || event.severity === "critical") {
    console.warn(JSON.stringify(payload));
  } else {
    console.info(JSON.stringify(payload));
  }

  try {
    const admin = createSupabaseAdminClient();
    if (!admin) return;

    await admin.from("security_events").insert({
      user_id: event.userId ?? null,
      event_type: event.eventType,
      severity: event.severity,
      ip_address: event.ipAddress ?? null,
      path: event.path ?? null,
      details: sanitizedDetails,
    });
  } catch {
    // Never break the request path if telemetry storage is temporarily unavailable.
  }
}
