import { privateJsonResponse } from "@/lib/security/portal-guard";
import { recordSecurityEvent } from "@/lib/security/monitor";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";
import {
  normalizePaystackWebhook,
  recordAndProcessWebhookEvent,
  verifyPaystackSignature,
} from "@/modules/commercial/webhooks";

/**
 * Signed, Idempotent Payment Webhook Endpoint (Security Spec Section 14).
 * Verifies HMAC-SHA512 signature using server-side secret key, applies IP rate
 * limiting, and logs invalid signature attempts to `security_events`.
 */
export async function POST(request: Request) {
  const clientIp = extractClientIp(request);

  const limit = await checkDistributedRateLimit({
    operation: "payment_operation",
    ipAddress: clientIp,
    path: "/api/payments/webhook",
    customLimit: 120,
    customWindowMs: 60_000,
  });

  if (!limit.allowed) {
    return privateJsonResponse(
      { error: "Webhook rate limit exceeded." },
      { status: 429, headers: buildRateLimitHeaders(limit) }
    );
  }

  const rawBody = await request.text();
  const paystackSignature = request.headers.get("x-paystack-signature");
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!verifyPaystackSignature(rawBody, paystackSignature, secretKey)) {
    await recordSecurityEvent({
      eventType: "invalid_webhook_signature",
      severity: "high",
      ipAddress: clientIp,
      path: "/api/payments/webhook",
      details: { provider: "paystack" },
    });

    return privateJsonResponse(
      { error: "Invalid webhook signature." },
      { status: 401 }
    );
  }

  let parsedPayload: Record<string, unknown>;
  try {
    parsedPayload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return privateJsonResponse(
      { error: "Malformed JSON payload." },
      { status: 400 }
    );
  }

  const normalized = normalizePaystackWebhook(parsedPayload);
  const outcome = await recordAndProcessWebhookEvent(normalized);

  if (outcome.status === "failed") {
    return privateJsonResponse(
      { error: outcome.error ?? "Webhook processing failed." },
      { status: 500 }
    );
  }

  return privateJsonResponse({
    received: true,
    status: outcome.status,
    eventId: outcome.eventId ?? null,
  });
}
