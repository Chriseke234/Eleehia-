import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { recordAuditEvent } from "@/lib/security/audit";

export type NotificationChannel = "in_app" | "email" | "sms" | "push";

export type NotificationCategory =
  | "appointment"
  | "medication"
  | "lab_result"
  | "follow_up"
  | "security";

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  safePreview: string;
  actionUrl: string;
  channel: NotificationChannel;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  inApp: boolean;
  email: boolean;
  sms: boolean;
  webPush: boolean;
  maskSensitivePreviews: true;
}

export const updatePreferencesSchema = z.object({
  inApp: z.boolean(),
  email: z.boolean(),
  sms: z.boolean(),
  webPush: z.boolean(),
});

const SENSITIVE_TERMS_PATTERN =
  /\b(hiv|aids|cancer|carcinoma|hepatitis|tuberculosis|syphilis|pregnancy|miscarriage|psychiatric|depression|amlodipine|metformin|insulin|positive|reactive|hba1c|ldl)\b/gi;

export function buildPrivacySafePreview(
  category: NotificationCategory,
  rawText?: string
): string {
  if (rawText && !SENSITIVE_TERMS_PATTERN.test(rawText)) {
    return rawText.slice(0, 140);
  }

  switch (category) {
    case "lab_result":
      return "A new confirmed lab update is ready in Eleehia. Sign in to view.";
    case "medication":
      return "You have a scheduled medication reminder in Eleehia. Open the app to confirm.";
    case "appointment":
      return "You have an upcoming appointment update in Eleehia. Sign in for details.";
    case "follow_up":
      return "Your doctor shared a new follow-up note in Eleehia. Open the app to read.";
    case "security":
      return "Account notice: Review recent sign-in or sharing activity in Eleehia.";
  }
}

export async function getLiveNotifications(userId: string): Promise<{
  items: NotificationItem[];
  preferences: NotificationPreferences;
}> {
  const defaultPrefs: NotificationPreferences = {
    inApp: true,
    email: true,
    sms: true,
    webPush: false,
    maskSensitivePreviews: true,
  };

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { items: [], preferences: defaultPrefs };
  }

  const [{ data: rows }, { data: prefRow }] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  const items: NotificationItem[] = (rows ?? []).map((n) => ({
    id: n.id as string,
    category: (n.category as NotificationCategory) || "appointment",
    title: n.title as string,
    safePreview: n.safe_preview as string,
    actionUrl: (n.action_url as string) || "/patient",
    channel: (n.channel as NotificationChannel) || "in_app",
    isRead: Boolean(n.is_read),
    createdAt: n.created_at as string,
  }));

  return {
    items,
    preferences: prefRow
      ? {
          inApp: Boolean(prefRow.in_app_enabled),
          email: Boolean(prefRow.email_enabled),
          sms: Boolean(prefRow.sms_enabled),
          webPush: Boolean(prefRow.web_push_enabled),
          maskSensitivePreviews: true,
        }
      : defaultPrefs,
  };
}

export async function dispatchSafeNotification(params: {
  actorUserId: string;
  category: NotificationCategory;
  title: string;
  rawPreview?: string;
  channel: NotificationChannel;
  actionUrl: string;
}): Promise<NotificationItem> {
  const safePreview = buildPrivacySafePreview(params.category, params.rawPreview);
  const supabase = await createSupabaseServerClient();

  let id = `ntf-${Date.now()}`;
  let createdAt = new Date().toISOString();

  if (supabase) {
    const { data } = await supabase
      .from("notifications")
      .insert({
        user_id: params.actorUserId,
        category: params.category,
        title: params.title,
        safe_preview: safePreview,
        action_url: params.actionUrl,
        channel: params.channel,
      })
      .select("id, created_at")
      .maybeSingle();

    if (data) {
      id = data.id as string;
      createdAt = data.created_at as string;
    }
  }

  await recordAuditEvent({
    actorUserId: params.actorUserId,
    action: "notification.dispatch",
    resourceType: "notifications",
    accessContext: `channel_${params.channel}`,
    metadata: { category: params.category, channel: params.channel },
  });

  return {
    id,
    category: params.category,
    title: params.title,
    safePreview,
    actionUrl: params.actionUrl,
    channel: params.channel,
    isRead: false,
    createdAt,
  };
}
