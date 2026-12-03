"use client";

import * as React from "react";
import { Calendar, Clock, MapPin, Plus, Video } from "lucide-react";
import type { DiscoveryDoctor, PatientAppointment } from "@/types/domain";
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
import { Input } from "@/components/ui/input";

export function AppointmentsManager({
  initialAppointments,
  doctors,
}: {
  initialAppointments: PatientAppointment[];
  doctors: DiscoveryDoctor[];
}) {
  const [appointments, setAppointments] =
    React.useState<PatientAppointment[]>(initialAppointments);
  const [showBooking, setShowBooking] = React.useState(false);

  const [doctorId, setDoctorId] = React.useState(doctors[0]?.id ?? "");
  const [appointmentType, setAppointmentType] = React.useState<
    "in_person" | "telehealth" | "follow_up" | "antenatal"
  >("in_person");
  const [scheduledStart, setScheduledStart] = React.useState("2026-12-18T10:00");
  const [reason, setReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const selectedDoctor = doctors.find((d) => d.id === doctorId) ?? doctors[0];
    if (!selectedDoctor) {
      setError("No verified doctors are available to book yet.");
      setSubmitting(false);
      return;
    }
    try {
      const res = await fetch("/api/patient/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: selectedDoctor.id,
          doctorName: selectedDoctor.fullName,
          specialty: selectedDoctor.specialty,
          hospitalName: selectedDoctor.hospitalName,
          appointmentType,
          scheduledStart: `${scheduledStart}:00+01:00`,
          reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to book appointment.");
        setSubmitting(false);
        return;
      }

      setAppointments((prev) => [data as PatientAppointment, ...prev]);
      setReason("");
      setShowBooking(false);
    } catch {
      setError("Network error while booking appointment.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleCancel(id: string) {
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: "cancelled" } : a))
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button onClick={() => setShowBooking((v) => !v)}>
          <Plus className="h-4 w-4" />
          Book New Appointment
        </Button>
      </div>

      {showBooking && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardHeader>
            <CardTitle>Book a Doctor Visit</CardTitle>
            <CardDescription>
              Pick your preferred doctor, visit type, and time — we check
              availability automatically so slots never double-book.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleBook} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Verified Clinician
                  </label>
                  <select
                    value={doctorId}
                    onChange={(e) => setDoctorId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    {doctors.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.fullName} — {doc.specialty}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Visit Type
                  </label>
                  <select
                    value={appointmentType}
                    onChange={(e) =>
                      setAppointmentType(
                        e.target.value as
                          | "in_person"
                          | "telehealth"
                          | "follow_up"
                          | "antenatal"
                      )
                    }
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="in_person">In-Person Hospital Visit</option>
                    <option value="telehealth">Telehealth Video</option>
                    <option value="follow_up">Follow-Up Review</option>
                    <option value="antenatal">Antenatal Care</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Preferred Date &amp; Time (WAT)
                  </label>
                  <Input
                    type="datetime-local"
                    required
                    value={scheduledStart}
                    onChange={(e) => setScheduledStart(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Reason for Visit
                  </label>
                  <Input
                    required
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Lab result review & blood pressure check"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-rose-700">{error}</p>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowBooking(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Booking..." : "Confirm Booking"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {appointments.map((apt) => (
          <Card key={apt.id}>
            <CardContent className="p-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    {apt.doctorName}
                  </h3>
                  <Badge
                    variant={
                      apt.status === "cancelled"
                        ? "destructive"
                        : apt.status === "confirmed"
                          ? "default"
                          : "info"
                    }
                    className="capitalize"
                  >
                    {apt.status}
                  </Badge>
                </div>
                <p className="text-xs font-medium text-emerald-700">
                  {apt.specialty} · {apt.hospitalName}
                </p>
                <p className="text-sm text-slate-600">{apt.reason}</p>
                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {formatClinicalDate(apt.scheduledStart, true)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    {apt.appointmentType === "telehealth" ? (
                      <Video className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    )}
                    {apt.location}
                  </span>
                </div>
              </div>

              {apt.status !== "cancelled" && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCancel(apt.id)}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    Cancel
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
