import { NextResponse } from "next/server";
import { getCurrentActor } from "@/modules/identity/service";
import {
  dispatchSafeNotification,
  getLiveNotifications,
  updatePreferencesSchema,
} from "@/modules/notifications/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await getLiveNotifications(actor.userId);
  return NextResponse.json(data, { status: 200 });
}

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
        title: "Privacy-Safe Reminder",
        rawPreview: "Time for your Amlodipine 5mg dose",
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

    const supabase = await createSupabaseServerClient();
    if (supabase) {
      await supabase.from("notification_preferences").upsert({
        user_id: actor.userId,
        in_app_enabled: parsed.data.inApp,
        email_enabled: parsed.data.email,
        sms_enabled: parsed.data.sms,
        web_push_enabled: parsed.data.webPush,
        mask_sensitive_previews: true,
      });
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
