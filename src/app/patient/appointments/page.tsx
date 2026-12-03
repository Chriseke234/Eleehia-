import { redirect } from "next/navigation";
import { getCurrentActor } from "@/modules/identity/service";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { getLiveDiscoveryCatalog } from "@/modules/discovery/service";
import { AppointmentsManager } from "@/components/patient/appointments-manager";

export const dynamic = "force-dynamic";

export default async function PatientAppointmentsPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const [snapshot, catalog] = await Promise.all([
    getPatientSnapshot(actor),
    getLiveDiscoveryCatalog(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          Appointments
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Book, manage, and track in-person or video visits with verified
          doctors.
        </p>
      </div>

      <AppointmentsManager
        initialAppointments={snapshot.appointments}
        doctors={catalog.doctors}
      />
    </div>
  );
}
