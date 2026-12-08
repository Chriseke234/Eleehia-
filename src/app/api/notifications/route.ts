import {
  dispatchSafeNotification,
  getLiveNotifications,
  updatePreferencesSchema,
} from "@/modules/notifications/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  privateJsonResponse,
  requireApiPortalAccess,
} from "@/lib/security/portal-guard";
import {
  buildRateLimitHeaders,
  checkDistributedRateLimit,
  extractClientIp,
} from "@/lib/security/rate-limit";

export async function GET() {
  const auth = await requireApiPortalAccess("patient");
  if (!auth.ok) return auth.response;

  const data = await getLiveNotifications(auth.actor.userId);
  return privateJsonResponse(data, { status: 200 });
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiPortalAccess("patient");
    if (!auth.ok) return auth.response;

    const limit = await checkDistributedRateLimit({
      operation: "clinical_write",
      userId: auth.actor.userId,
      ipAddress: extractClientIp(request),
      path: "/api/notifications",
    });

    if (!limit.allowed) {
      return privateJsonResponse(
        { error: "Too many notification updates. Please wait briefly." },
        { status: 429, headers: buildRateLimitHeaders(limit) }
      );
    }

    const body = await request.json();

    if (body.action === "test_dispatch") {
      const created = await dispatchSafeNotification({
        actorUserId: auth.actor.userId,
        category: "medication",
        title: "Privacy-Safe Reminder",
        rawPreview: "Time for your Amlodipine 5mg dose",
        channel: body.channel ?? "in_app",
        actionUrl: "/patient/medications",
      });
      return privateJsonResponse(created, {
        status: 201,
        headers: buildRateLimitHeaders(limit),
      });
    }

    const parsed = updatePreferencesSchema.safeParse(body);
    if (!parsed.success) {
      return privateJsonResponse(
        { error: "Invalid notification preferences." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (supabase) {
      await supabase.from("notification_preferences").upsert({
        user_id: auth.actor.userId,
        in_app_enabled: parsed.data.inApp,
        email_enabled: parsed.data.email,
        sms_enabled: parsed.data.sms,
        web_push_enabled: parsed.data.webPush,
        mask_sensitive_previews: true,
      });
    }

    return privateJsonResponse(
      { ...parsed.data, maskSensitivePreviews: true },
      { status: 200, headers: buildRateLimitHeaders(limit) }
    );
  } catch {
    return privateJsonResponse(
      { error: "Unable to update notifications." },
      { status: 500 }
    );
  }
}
