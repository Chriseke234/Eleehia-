import { NextResponse } from "next/server";
import {
  normalizePaystackWebhook,
  recordAndProcessWebhookEvent,
  verifyPaystackSignature,
} from "@/modules/commercial/webhooks";

/**
 * Signed, Idempotent Payment Webhook Endpoint (Revision 1.1 Section 7.5 & AC #19).
 * Verifies HMAC-SHA512 signature using server-side secret key before accepting any event.
 */
export async function POST(request: Request) {
  const rawBody = await request.text();
  const paystackSignature = request.headers.get("x-paystack-signature");
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!verifyPaystackSignature(rawBody, paystackSignature, secretKey)) {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 401 }
    );
  }

  let parsedPayload: Record<string, unknown>;
  try {
    parsedPayload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON payload." },
      { status: 400 }
    );
  }

  const normalized = normalizePaystackWebhook(parsedPayload);
  const outcome = await recordAndProcessWebhookEvent(normalized);

  if (outcome.status === "failed") {
    return NextResponse.json(
      { error: outcome.error ?? "Webhook processing failed." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    received: true,
    status: outcome.status,
    eventId: outcome.eventId ?? null,
  });
}
