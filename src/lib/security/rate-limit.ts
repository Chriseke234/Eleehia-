import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { recordSecurityEvent } from "@/lib/security/monitor";

/**
 * Security Spec Section 8: Distributed Rate Limiting & Abuse Prevention.
 *
 * - Uses Supabase PostgreSQL atomic RPC (`check_and_increment_rate_limit`) in
 *   production so multiple application instances share exact rate-limit state.
 * - Falls back cleanly to in-memory sliding windows in local/unit-test environments.
 * - Provides progressive backoff delays for repeated failed auth attempts without
 *   permanent account lockouts.
 * - Emits structured `rate_limit_exceeded` security events when triggered.
 */

export type RateLimitOperation =
  | "auth_login"
  | "auth_register"
  | "auth_password_reset"
  | "ai_companion"
  | "ai_clinical_assist"
  | "ai_hospital_intelligence"
  | "document_upload"
  | "search_discovery"
  | "appointment_create"
  | "payment_operation"
  | "admin_operation"
  | "sensitive_data_export"
  | "clinical_write";

export const RATE_LIMIT_POLICIES: Record<
  RateLimitOperation,
  { limit: number; windowMs: number }
> = {
  auth_login: { limit: 10, windowMs: 15 * 60_000 },
  auth_register: { limit: 5, windowMs: 60 * 60_000 },
  auth_password_reset: { limit: 5, windowMs: 60 * 60_000 },
  ai_companion: { limit: 20, windowMs: 60_000 },
  ai_clinical_assist: { limit: 30, windowMs: 60_000 },
  ai_hospital_intelligence: { limit: 20, windowMs: 60_000 },
  document_upload: { limit: 10, windowMs: 10 * 60_000 },
  search_discovery: { limit: 60, windowMs: 60_000 },
  appointment_create: { limit: 15, windowMs: 10 * 60_000 },
  payment_operation: { limit: 10, windowMs: 5 * 60_000 },
  admin_operation: { limit: 40, windowMs: 60_000 },
  sensitive_data_export: { limit: 5, windowMs: 15 * 60_000 },
  clinical_write: { limit: 45, windowMs: 60_000 },
};

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
  backend: "supabase_distributed" | "memory_fallback";
}

/**
 * Extracts best-effort client IP from standard proxy headers.
 */
export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

/**
 * Builds standard HTTP rate-limit response headers including Retry-After when blocked.
 */
export function buildRateLimitHeaders(
  result: RateLimitResult
): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
  if (!result.allowed) {
    headers["Retry-After"] = String(Math.max(1, result.retryAfterSeconds));
  }
  return headers;
}

/**
 * Progressive delay (ms) for repeated failed authentication attempts.
 * Never permanently locks out an account (capped at 15 seconds).
 */
export function computeProgressiveAuthDelayMs(consecutiveFailures: number): number {
  if (consecutiveFailures <= 1) return 0;
  if (consecutiveFailures === 2) return 500;
  if (consecutiveFailures === 3) return 1500;
  if (consecutiveFailures === 4) return 4000;
  if (consecutiveFailures === 5) return 8000;
  return 15000;
}

/**
 * Synchronous in-memory sliding-window rate limiter (used for fast fallback & tests).
 */
export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(params.key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + params.windowMs;
    buckets.set(params.key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, params.limit - 1),
      resetAt,
      retryAfterSeconds: 0,
      backend: "memory_fallback",
    };
  }

  if (existing.count >= params.limit) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000)
    );
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing.resetAt,
      retryAfterSeconds,
      backend: "memory_fallback",
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, params.limit - existing.count),
    resetAt: existing.resetAt,
    retryAfterSeconds: 0,
    backend: "memory_fallback",
  };
}

/**
 * Distributed rate limiter backed by Supabase PostgreSQL atomic RPC,
 * automatically logging `rate_limit_exceeded` security events when throttled.
 */
export async function checkDistributedRateLimit(params: {
  operation: RateLimitOperation;
  userId?: string | null;
  ipAddress?: string | null;
  organisationId?: string | null;
  path?: string | null;
  customLimit?: number;
  customWindowMs?: number;
}): Promise<RateLimitResult> {
  const policy = RATE_LIMIT_POLICIES[params.operation];
  const limit = params.customLimit ?? policy.limit;
  const windowMs = params.customWindowMs ?? policy.windowMs;
  const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000));

  const identityPart = params.userId
    ? `u:${params.userId}`
    : `ip:${params.ipAddress ?? "unknown"}`;
  const orgPart = params.organisationId ? `:org:${params.organisationId}` : "";
  const bucketKey = `rl:${params.operation}:${identityPart}${orgPart}`;

  let result: RateLimitResult | null = null;

  try {
    const admin = createSupabaseAdminClient();
    if (admin) {
      const { data, error } = await admin.rpc(
        "check_and_increment_rate_limit",
        {
          p_bucket_key: bucketKey,
          p_limit: limit,
          p_window_seconds: windowSeconds,
        }
      );

      if (!error && Array.isArray(data) && data.length > 0) {
        const row = data[0] as {
          allowed: boolean;
          remaining: number;
          retry_after_seconds: number;
        };
        result = {
          allowed: Boolean(row.allowed),
          remaining: Number(row.remaining ?? 0),
          retryAfterSeconds: Number(row.retry_after_seconds ?? 0),
          resetAt: Date.now() + Number(row.retry_after_seconds ?? windowSeconds) * 1000,
          backend: "supabase_distributed",
        };
      }
    }
  } catch {
    // Gracefully fall back to local sliding window if RPC is temporarily unreachable.
  }

  if (!result) {
    result = checkRateLimit({ key: bucketKey, limit, windowMs });
  }

  if (!result.allowed) {
    await recordSecurityEvent({
      userId: params.userId ?? null,
      eventType: "rate_limit_exceeded",
      severity:
        params.operation === "auth_login" || params.operation === "admin_operation"
          ? "high"
          : "medium",
      ipAddress: params.ipAddress ?? null,
      path: params.path ?? null,
      details: {
        operation: params.operation,
        retryAfterSeconds: result.retryAfterSeconds,
        backend: result.backend,
      },
    });
  }

  return result;
}

export function resetRateLimiterForTests() {
  buckets.clear();
}
