"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, CheckCircle2, Lock, Send } from "lucide-react";
import type {
  NotificationItem,
  NotificationPreferences,
} from "@/modules/notifications/service";
import { formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function NotificationsCenter({
  initialItems,
  initialPreferences,
}: {
  initialItems: NotificationItem[];
  initialPreferences: NotificationPreferences;
}) {
  const [items, setItems] = React.useState(initialItems);
  const [prefs, setPrefs] = React.useState(initialPreferences);
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  function markAllRead() {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  async function savePreferences(next: NotificationPreferences) {
    setPrefs(next);
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inApp: next.inApp,
          email: next.email,
          sms: next.sms,
          webPush: next.webPush,
        }),
      });
      if (res.ok) {
        setFeedback("Notification channel preferences updated.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function sendTestSafeNotification() {
    setFeedback(null);
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "test_dispatch", channel: "in_app" }),
    });
    if (res.ok) {
      const created = (await res.json()) as NotificationItem;
      setItems((prev) => [created, ...prev]);
      setFeedback(
        "Dispatched privacy-safe test reminder (sensitive medication names automatically masked)."
      );
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Recent Alerts ({items.filter((i) => !i.isRead).length} unread)
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={markAllRead}>
              Mark all read
            </Button>
            <Button variant="subtle" size="sm" onClick={sendTestSafeNotification}>
              <Send className="h-3.5 w-3.5" />
              Test Safe Reminder
            </Button>
          </div>
        </div>

        {feedback && (
          <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            {feedback}
          </p>
        )}

        <div className="space-y-3">
          {items.map((item) => (
            <Card
              key={item.id}
              className={!item.isRead ? "border-emerald-200 bg-emerald-50/20" : undefined}
            >
              <CardContent className="p-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Bell className="h-4 w-4 text-emerald-600" />
                    <p className="text-sm font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <Badge variant="secondary" className="uppercase text-[10px]">
                      {item.channel}
                    </Badge>
                    {!item.isRead && <Badge variant="default">New</Badge>}
                  </div>
                  <p className="text-xs text-slate-600">{item.safePreview}</p>
                  <p className="text-[11px] text-slate-400">
                    {formatClinicalDate(item.createdAt, true)}
                  </p>
                </div>
                <Link href={item.actionUrl}>
                  <Button variant="outline" size="sm">
                    Open
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Channel Preferences */}
      <Card className="lg:col-span-4 h-fit">
        <CardHeader>
          <CardTitle>Delivery Channels</CardTitle>
          <CardDescription>
            Choose how you receive appointment, medication, and lab updates.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {(
            [
              ["inApp", "In-App Notifications"],
              ["email", "Email Updates"],
              ["sms", "SMS Reminders (Nigeria)"],
              ["webPush", "PWA Web Push"],
            ] as const
          ).map(([key, label]) => (
            <div
              key={key}
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
            >
              <span className="font-semibold text-slate-800">{label}</span>
              <Button
                type="button"
                size="sm"
                disabled={saving}
                variant={prefs[key] ? "default" : "outline"}
                onClick={() =>
                  savePreferences({ ...prefs, [key]: !prefs[key] })
                }
              >
                {prefs[key] ? "On" : "Off"}
              </Button>
            </div>
          ))}

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-[11px] text-emerald-950 flex items-start gap-2">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
            <span>
              <strong>Lock-Screen Privacy Enforced:</strong> Sensitive diagnoses,
              drug names, and lab values are automatically masked on SMS, email,
              and push previews.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
