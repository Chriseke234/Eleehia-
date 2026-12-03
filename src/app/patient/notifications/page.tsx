import { redirect } from "next/navigation";
import { getCurrentActor } from "@/modules/identity/service";
import { getLiveNotifications } from "@/modules/notifications/service";
import { NotificationsCenter } from "@/components/patient/notifications-center";

export const dynamic = "force-dynamic";

export default async function PatientNotificationsPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const { items, preferences } = await getLiveNotifications(actor.userId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          Reminders &amp; Alerts
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Appointment confirmations, medication reminders, lab alerts, and
          account notices — always kept private on lock screens.
        </p>
      </div>

      <NotificationsCenter
        initialItems={items}
        initialPreferences={preferences}
      />
    </div>
  );
}
