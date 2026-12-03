import { getInitialNotifications } from "@/modules/notifications/service";
import { NotificationsCenter } from "@/components/patient/notifications-center";

export default function PatientNotificationsPage() {
  const { items, preferences } = getInitialNotifications();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Notifications &amp; Reminders
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Privacy-safe appointment confirmations, medication reminders, lab
          alerts, and account security notices.
        </p>
      </div>

      <NotificationsCenter
        initialItems={items}
        initialPreferences={preferences}
      />
    </div>
  );
}
