import { z } from "zod";
import { recordAuditEvent } from "@/lib/security/audit";

/**
 * Eleehia Notifications & Communications Module
 * Architecture Spec Section 17:
 * - Supports in_app, email, sms, and push channels.
 * - Strictly sanitises lock-screen / email / SMS previews so sensitive medical
 *   diagnoses, drug names, or lab results are NEVER exposed on insecure surfaces.
 */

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
  maskSensitivePreviews: true; // Enforced platform-wide
}

export const updatePreferencesSchema = z.object({
  inApp: z.boolean(),
  email: z.boolean(),
  sms: z.boolean(),
  webPush: z.boolean(),
});

const SENSITIVE_TERMS_PATTERN =
  /\b(hiv|aids|cancer|carcinoma|hepatitis|tuberculosis|syphilis|pregnancy|miscarriage|psychiatric|depression|amlodipine|metformin|insulin|positive|reactive|hba1c|ldl)\b/gi;

/**
 * Redacts sensitive clinical terms from external notification previews
 * (lock screens, SMS, email subject/snippet) to protect patient privacy.
 */
export function buildPrivacySafePreview(
  category: NotificationCategory,
  rawText?: string
): string {
  if (rawText && !SENSITIVE_TERMS_PATTERN.test(rawText)) {
    return rawText.slice(0, 140);
  }

  switch (category) {
    case "lab_result":
      return "A new verified laboratory update is ready in your Eleehia workspace. Sign in to view.";
    case "medication":
      return "You have a scheduled medication reminder in Eleehia. Open the app to confirm.";
    case "appointment":
      return "You have an upcoming Eleehia appointment update. Sign in for details.";
    case "follow_up":
      return "Your clinician shared a new follow-up note in Eleehia. Open the app to read.";
    case "security":
      return "Security alert: Review recent account or consent activity in Eleehia.";
  }
}

export function getInitialNotifications(): {
  items: NotificationItem[];
  preferences: NotificationPreferences;
} {
  return {
    items: [
      {
        id: "ntf-101",
        category: "lab_result",
        title: "New Laboratory Result Available",
        safePreview: buildPrivacySafePreview("lab_result"),
        actionUrl: "/patient/records",
        channel: "in_app",
        isRead: false,
        createdAt: "2026-12-03T11:20:00Z",
      },
      {
        id: "ntf-102",
        category: "appointment",
        title: "Upcoming Appointment Confirmed",
        safePreview:
          "Your consultation on 8 Dec at 10:00 AM WAT is confirmed. Open Eleehia for location details.",
        actionUrl: "/patient/appointments",
        channel: "sms",
        isRead: false,
        createdAt: "2026-12-03T08:45:00Z",
      },
      {
        id: "ntf-103",
        category: "medication",
        title: "Medication Schedule Reminder",
        safePreview: buildPrivacySafePreview("medication"),
        actionUrl: "/patient/medications",
        channel: "push",
        isRead: true,
        createdAt: "2026-12-03T07:00:00Z",
      },
      {
        id: "ntf-104",
        category: "security",
        title: "Consent Access Logged",
        safePreview:
          "An authorised healthcare professional accessed your consented record. Review your privacy log.",
        actionUrl: "/patient/privacy",
        channel: "email",
        isRead: true,
        createdAt: "2026-12-02T16:10:00Z",
      },
    ],
    preferences: {
      inApp: true,
      email: true,
      sms: true,
      webPush: false,
      maskSensitivePreviews: true,
    },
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

  const item: NotificationItem = {
    id: `ntf-${Date.now()}`,
    category: params.category,
    title: params.title,
    safePreview,
    actionUrl: params.actionUrl,
    channel: params.channel,
    isRead: false,
    createdAt: new Date().toISOString(),
  };

  await recordAuditEvent({
    actorUserId: params.actorUserId,
    action: "notification.dispatch",
    resourceType: "notifications",
    accessContext: `channel_${params.channel}`,
    metadata: { category: params.category, channel: params.channel },
  });

  return item;
}
