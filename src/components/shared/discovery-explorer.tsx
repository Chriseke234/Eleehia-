"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Network,
  Phone,
  Search,
  Stethoscope,
  Video,
  X,
} from "lucide-react";
import type { DiscoveryDoctor, DiscoveryHospital } from "@/types/domain";
import {
  PRACTITIONER_CATEGORIES,
  PRACTITIONER_SPECIALTIES,
  type PractitionerCategoryId,
} from "@/modules/professionals/cadres";
import { formatNgn } from "@/lib/utilities/format";
import {
  NIGERIAN_STATES,
  matchesNigerianState,
} from "@/lib/constants/nigeria-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SelectDropdown } from "@/components/ui/select-dropdown";

interface DiscoveryExplorerProps {
  initialInstitutions: DiscoveryHospital[];
  initialDoctors: DiscoveryDoctor[];
}

export function DiscoveryExplorer({
  initialInstitutions,
  initialDoctors,
}: DiscoveryExplorerProps) {
  const [query, setQuery] = React.useState("");
  const [stateFilter, setStateFilter] = React.useState("all");
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [categoryFilter, setCategoryFilter] = React.useState<
    "all" | PractitionerCategoryId
  >("all");

  // Direct Booking Drawer state
  const [bookingDoctor, setBookingDoctor] =
    React.useState<DiscoveryDoctor | null>(null);
  const [visitType, setVisitType] = React.useState<"in_person" | "telehealth">(
    "in_person"
  );
  const [visitDate, setVisitDate] = React.useState(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [visitTime, setVisitTime] = React.useState("10:00");
  const [visitReason, setVisitReason] = React.useState("");
  const [bookingLoading, setBookingLoading] = React.useState(false);
  const [bookingError, setBookingError] = React.useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = React.useState(false);
  const [bookingConfirmed, setBookingConfirmed] = React.useState(false);

  function openBookingDrawer(doc: DiscoveryDoctor) {
    setBookingDoctor(doc);
    setBookingError(null);
    setNeedsSignIn(false);
    setBookingConfirmed(false);
    setVisitReason("");
  }

  async function handleConfirmBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!bookingDoctor) return;
    setBookingLoading(true);
    setBookingError(null);
    setNeedsSignIn(false);

    try {
      const scheduledStart = new Date(`${visitDate}T${visitTime}:00`).toISOString();
      const res = await fetch("/api/patient/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: bookingDoctor.id,
          doctorName: bookingDoctor.fullName,
          specialty: bookingDoctor.specialty,
          hospitalName: bookingDoctor.hospitalName,
          appointmentType: visitType,
          scheduledStart,
          reason: visitReason.trim() || "General consultation",
        }),
      });
      if (res.status === 401 || res.status === 403) {
        setNeedsSignIn(true);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setBookingError(data.error || "Unable to complete booking.");
        return;
      }
      setBookingConfirmed(true);
    } catch {
      setBookingError("Network error while creating your appointment.");
    } finally {
      setBookingLoading(false);
    }
  }

  const allowedSpecialtiesForCategory = React.useMemo(() => {
    if (categoryFilter === "all") return null;
    return new Set(
      PRACTITIONER_SPECIALTIES.filter((s) => s.category === categoryFilter).map(
        (s) => s.value.toLowerCase()
      )
    );
  }, [categoryFilter]);

  const filteredInstitutions = initialInstitutions.filter((inst) => {
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      inst.name.toLowerCase().includes(q) ||
      inst.city.toLowerCase().includes(q) ||
      inst.specialties.some((s) => s.toLowerCase().includes(q));
    const matchesState = matchesNigerianState(inst.state, stateFilter);
    const matchesType =
      typeFilter === "all" || inst.orgType === typeFilter;
    return matchesQ && matchesState && matchesType;
  });

  const filteredDoctors = initialDoctors.filter((doc) => {
    const q = query.trim().toLowerCase();
    const matchesQ =
      !q ||
      doc.fullName.toLowerCase().includes(q) ||
      doc.specialty.toLowerCase().includes(q) ||
      doc.hospitalName.toLowerCase().includes(q);
    const matchesState = matchesNigerianState(doc.state, stateFilter);
    const matchesCategory =
      !allowedSpecialtiesForCategory ||
      allowedSpecialtiesForCategory.has(doc.specialty.toLowerCase()) ||
      PRACTITIONER_SPECIALTIES.some(
        (s) =>
          s.category === categoryFilter &&
          doc.specialty.toLowerCase().includes(s.value.toLowerCase().split(" ")[0])
      );
    return matchesQ && matchesState && matchesCategory;
  });

  return (
    <div className="space-y-10">
      {/* Filter Bar */}
      <Card>
        <CardContent className="space-y-3 p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search hospitals, specialties, labs, or practitioners..."
                className="pl-9"
              />
            </div>

            <div className="md:col-span-3">
              <SelectDropdown
                ariaLabel="Filter by practitioner category"
                value={categoryFilter}
                onChange={(v) =>
                  setCategoryFilter(v as "all" | PractitionerCategoryId)
                }
                options={[
                  { value: "all", label: "All Care Categories" },
                  ...PRACTITIONER_CATEGORIES.map((c) => ({
                    value: c.id,
                    label: c.label,
                  })),
                ]}
              />
            </div>

            <div className="md:col-span-2">
              <SelectDropdown
                ariaLabel="Filter by state"
                value={stateFilter}
                onChange={setStateFilter}
                options={[
                  { value: "all", label: "All States" },
                  ...NIGERIAN_STATES.map((state) => ({
                    value: state.toLowerCase(),
                    label: state,
                  })),
                ]}
              />
            </div>

            <div className="md:col-span-3">
              <SelectDropdown
                ariaLabel="Filter by facility type"
                value={typeFilter}
                onChange={setTypeFilter}
                options={[
                  { value: "all", label: "All Facility Types" },
                  { value: "hospital", label: "Hospitals & Clinics" },
                  { value: "laboratory", label: "Diagnostic Laboratories" },
                  { value: "pharmacy", label: "Pharmacies" },
                ]}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Verified Doctors */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
            <Stethoscope className="h-5 w-5 text-emerald-600" />
            Verified Healthcare Professionals ({filteredDoctors.length})
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredDoctors.map((doc) => (
            <Card key={doc.id} className="overflow-hidden flex flex-col">
              <div className="relative h-48 w-full bg-slate-100">
                <Image
                  src={doc.imageUrl}
                  alt={doc.fullName}
                  fill
                  className="object-cover object-top"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
              </div>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle>{doc.fullName}</CardTitle>
                    <p className="mt-0.5 text-xs font-medium text-emerald-700">
                      {doc.specialty}
                    </p>
                  </div>
                  <Badge variant="default">
                    <CheckCircle2 className="h-3 w-3" />
                    MDCN Verified
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-between space-y-4 text-xs text-slate-600">
                <div className="space-y-1.5">
                  <p className="flex items-center gap-2">
                    <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{doc.hospitalName}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{doc.city}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Next slot: {doc.nextAvailableSlot}</span>
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <div>
                    <p className="text-[11px] text-slate-400">Consultation</p>
                    <p className="text-sm font-bold text-slate-900">
                      {formatNgn(doc.consultationFeeNgn)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => openBookingDrawer(doc)}
                  >
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    Book Visit
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Verified Institutions */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          <Building2 className="h-5 w-5 text-emerald-600" />
          Verified Hospitals, Laboratories &amp; Pharmacies (
          {filteredInstitutions.length})
        </h2>

        <div className="grid gap-5 md:grid-cols-2">
          {filteredInstitutions.map((inst) => (
            <Card key={inst.id} className="overflow-hidden">
              <div className="relative h-48 w-full bg-slate-100">
                <Image
                  src={inst.imageUrl}
                  alt={inst.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                <div className="absolute left-3 top-3 flex gap-2">
                  <Badge variant="default" className="capitalize bg-white/95">
                    {inst.orgType}
                  </Badge>
                  {inst.connectEnabled && (
                    <Badge variant="info" className="bg-white/95">
                      <Network className="h-3 w-3" />
                      Eleehia Connect
                    </Badge>
                  )}
                </div>
              </div>
              <CardHeader className="pb-2">
                <CardTitle>{inst.name}</CardTitle>
                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  {inst.address}
                </p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {inst.specialties.map((spec) => (
                    <Badge key={spec} variant="secondary">
                      {spec}
                    </Badge>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-emerald-600" />
                    {inst.phone}
                  </span>
                  <span className="font-medium text-emerald-700">
                    {inst.openHours}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Direct Appointment Booking Drawer */}
      {bookingDoctor && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Book visit with ${bookingDoctor.fullName}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setBookingDoctor(null);
          }}
        >
          <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2E6B4E]">
                  Book Consultation
                </p>
                <h2 className="mt-1 font-editorial text-2xl font-normal text-slate-950">
                  {bookingDoctor.fullName}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {bookingDoctor.specialty} · {bookingDoctor.hospitalName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingDoctor(null)}
                aria-label="Close booking drawer"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {bookingConfirmed ? (
                <div className="space-y-4 rounded-2xl border border-[#C6DFD2] bg-[#EAF3EE]/55 p-5 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#2E6B4E] text-white">
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      Appointment Confirmed
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      Your {visitType === "telehealth" ? "video" : "in-person"}{" "}
                      visit with {bookingDoctor.fullName} on {visitDate} at{" "}
                      {visitTime} has been saved.
                    </p>
                  </div>
                  <Link href="/patient/appointments" className="block">
                    <Button className="w-full" size="sm">
                      View in My Appointments
                    </Button>
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleConfirmBooking} className="space-y-4">
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#FAFBF9] px-4 py-3 text-xs">
                    <span className="text-slate-600">Consultation fee</span>
                    <span className="text-sm font-bold text-slate-950">
                      {formatNgn(bookingDoctor.consultationFeeNgn)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-700">
                      Visit Type
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setVisitType("in_person")}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition cursor-pointer ${
                          visitType === "in_person"
                            ? "border-[#2E6B4E] bg-[#EAF3EE] text-[#1D4E38]"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                        In-Person
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisitType("telehealth")}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition cursor-pointer ${
                          visitType === "telehealth"
                            ? "border-[#2E6B4E] bg-[#EAF3EE] text-[#1D4E38]"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Video className="h-3.5 w-3.5" aria-hidden="true" />
                        Video Visit
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label
                        htmlFor="discover-visit-date"
                        className="text-xs font-semibold text-slate-700"
                      >
                        Date
                      </label>
                      <Input
                        id="discover-visit-date"
                        type="date"
                        required
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">
                        Time Slot
                      </label>
                      <SelectDropdown
                        value={visitTime}
                        onChange={setVisitTime}
                        ariaLabel="Select time slot"
                        options={[
                          { value: "09:00", label: "09:00 AM" },
                          { value: "10:00", label: "10:00 AM" },
                          { value: "11:30", label: "11:30 AM" },
                          { value: "14:00", label: "02:00 PM" },
                          { value: "16:00", label: "04:00 PM" },
                        ]}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="discover-visit-reason"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Reason for Visit
                    </label>
                    <textarea
                      id="discover-visit-reason"
                      required
                      minLength={5}
                      rows={3}
                      value={visitReason}
                      onChange={(e) => setVisitReason(e.target.value)}
                      placeholder="Briefly describe your symptoms, follow-up need, or health goal..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
                    />
                  </div>

                  {needsSignIn && (
                    <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
                      <p className="font-semibold">
                        Sign in to complete your booking
                      </p>
                      <p>
                        Your appointment will be linked securely to your patient
                        account.
                      </p>
                      <Link
                        href="/login?next=/discover"
                        className="inline-flex h-8 items-center rounded-lg bg-[#2E6B4E] px-3 text-xs font-semibold text-white hover:bg-[#24553E]"
                      >
                        Sign in as Patient
                      </Link>
                    </div>
                  )}

                  {bookingError && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{bookingError}</span>
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={bookingLoading}
                  >
                    {bookingLoading && (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    )}
                    {bookingLoading ? "Confirming..." : "Confirm Appointment"}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
