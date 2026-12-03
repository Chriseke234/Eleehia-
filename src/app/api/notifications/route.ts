import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  dispatchSafeNotification,
  getInitialNotifications,
  updatePreferencesSchema,
} from "@/modules/notifications/service";

/**
 * GET /api/notifications — returns privacy-safe notifications & preferences.
 */
export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(getInitialNotifications(), { status: 200 });
}

/**
 * POST /api/notifications — updates preferences or sends a test safe notification.
 */
export async function POST(request: Request) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    if (body.action === "test_dispatch") {
      const created = await dispatchSafeNotification({
        actorUserId: actor.userId,
        category: "medication",
        title: "Test Privacy-Safe Reminder",
        rawPreview: "Time for your Amlodipine 5mg dose", // intentionally contains drug name to verify redaction
        channel: body.channel ?? "in_app",
        actionUrl: "/patient/medications",
      });
      return NextResponse.json(created, { status: 201 });
    }

    const parsed = updatePreferencesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid notification preferences." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { ...parsed.data, maskSensitivePreviews: true },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to update notifications." },
      { status: 500 }
    );
  }
}
