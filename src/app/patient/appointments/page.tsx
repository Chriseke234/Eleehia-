import { getPatientSnapshot } from "@/modules/health-records/service";
import { VERIFIED_DOCTORS } from "@/modules/discovery/service";
import { AppointmentsManager } from "@/components/patient/appointments-manager";

export default function PatientAppointmentsPage() {
  const snapshot = getPatientSnapshot();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Appointments &amp; Scheduling
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Book, manage, and track in-person or telehealth consultations with
          verified doctors across Nigeria.
        </p>
      </div>

      <AppointmentsManager
        initialAppointments={snapshot.appointments}
        doctors={VERIFIED_DOCTORS}
      />
    </div>
  );
}
