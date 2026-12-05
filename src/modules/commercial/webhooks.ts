import crypto from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

/**
 * Revision 1.1 Section 7.5 & AC #19:
 * Provider-Independent Payment Webhook Verification & Idempotent Processing.
 *
 * Default Provider: Paystack (HMAC-SHA512 on raw request body via `x-paystack-signature`).
 * - Uses constant-time comparison (`crypto.timingSafeEqual`) to prevent timing attacks.
 * - Never trusts browser redirect query parameters as proof of payment.
 * - Guarantees idempotent processing via unique `(provider, provider_event_id)` storage.
 */

export type PaymentProviderId = "paystack" | "flutterwave";

export interface NormalizedWebhookEvent {
  provider: PaymentProviderId;
  providerEventId: string;
  eventType: string;
  transactionReference: string | null;
  amountMajorUnit: number | null;
  currency: string;
  rawPayload: Record<string, unknown>;
}

/**
 * Verifies a Paystack webhook HMAC-SHA512 signature against the raw payload.
 */
export function verifyPaystackSignature(
  rawBody: string,
  signatureHeader: string | null,
  secretKey: string | undefined
): boolean {
  if (!signatureHeader || !secretKey) return false;

  const expectedHex = crypto
    .createHmac("sha512", secretKey)
    .update(rawBody, "utf8")
    .digest("hex");

  const expectedBuf = Buffer.from(expectedHex, "utf8");
  const receivedBuf = Buffer.from(signatureHeader.trim(), "utf8");

  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

/**
 * Normalises a raw Paystack JSON payload into a provider-independent event shape.
 */
export function normalizePaystackWebhook(
  payload: Record<string, unknown>
): NormalizedWebhookEvent {
  const eventType = String(payload.event ?? "unknown");
  const data = (payload.data ?? {}) as Record<string, unknown>;
  const reference =
    typeof data.reference === "string" ? data.reference : null;
  const rawId =
    data.id !== undefined && data.id !== null
      ? `${eventType}:${String(data.id)}`
      : reference
        ? `${eventType}:${reference}`
        : `${eventType}:${crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex").slice(0, 16)}`;

  const amountKobo = typeof data.amount === "number" ? data.amount : null;
  const amountMajorUnit = amountKobo !== null ? amountKobo / 100 : null;

  return {
    provider: "paystack",
    providerEventId: rawId,
    eventType,
    transactionReference: reference,
    amountMajorUnit,
    currency: typeof data.currency === "string" ? data.currency : "NGN",
    rawPayload: payload,
  };
}

/**
 * Pure idempotency evaluator (usable in both server processing and unit tests).
 */
export function checkWebhookIdempotency(
  seenEventKeys: Set<string>,
  provider: PaymentProviderId,
  providerEventId: string
): { isDuplicate: boolean; compositeKey: string } {
  const compositeKey = `${provider}:${providerEventId}`;
  if (seenEventKeys.has(compositeKey)) {
    return { isDuplicate: true, compositeKey };
  }
  seenEventKeys.add(compositeKey);
  return { isDuplicate: false, compositeKey };
}

/**
 * Persists and processes a verified webhook event idempotently in Supabase.
 */
export async function recordAndProcessWebhookEvent(
  event: NormalizedWebhookEvent
): Promise<{
  status: "processed" | "ignored_duplicate" | "failed";
  eventId?: string;
  error?: string;
}> {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return {
      status: "failed",
      error: "Server-side payment database credentials are not configured.",
    };
  }

  // Idempotency check via unique (provider, provider_event_id)
  const { data: existing } = await admin
    .from("payment_webhook_events")
    .select("id, processing_status")
    .eq("provider", event.provider)
    .eq("provider_event_id", event.providerEventId)
    .maybeSingle();

  if (existing) {
    return {
      status: "ignored_duplicate",
      eventId: existing.id as string,
    };
  }

  const { data: inserted, error: insertError } = await admin
    .from("payment_webhook_events")
    .insert({
      provider: event.provider,
      provider_event_id: event.providerEventId,
      event_type: event.eventType,
      signature_verified: true,
      processing_status: "received",
      payload: event.rawPayload,
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    // Handle race-condition unique violation gracefully as duplicate
    if (insertError?.code === "23505") {
      return { status: "ignored_duplicate" };
    }
    return {
      status: "failed",
      error: insertError?.message ?? "Could not store webhook event.",
    };
  }

  try {
    if (
      event.eventType === "charge.success" &&
      event.transactionReference
    ) {
      await admin
        .from("transactions")
        .update({
          payment_status: "paid",
          paid_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("reference", event.transactionReference)
        .eq("payment_status", "pending");
    }

    await admin
      .from("payment_webhook_events")
      .update({
        processing_status: "processed",
        processed_at: new Date().toISOString(),
      })
      .eq("id", inserted.id);

    return { status: "processed", eventId: inserted.id as string };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Webhook processing error";
    await admin
      .from("payment_webhook_events")
      .update({
        processing_status: "failed",
        error_message: message,
      })
      .eq("id", inserted.id);
    return { status: "failed", eventId: inserted.id as string, error: message };
  }
}
