import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Baby,
  Calendar,
  FileHeart,
  FileText,
  Pill,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { getCurrentActor } from "@/modules/identity/service";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProvenanceBadge } from "@/components/shared/provenance-badge";

export const dynamic = "force-dynamic";

export default async function PatientDashboardPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const snapshot = await getPatientSnapshot(actor);
  const { patientProfile, appointments, medications, records, consents } =
    snapshot;

  const nextApt = appointments.find((a) => a.status !== "cancelled");

  return (
    <div className="space-y-7">
      <section className="rounded-xl border border-slate-200/90 bg-white p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="tabular-nums font-semibold text-[#2E6B4E]">
                Health ID: {patientProfile.eleehiaHealthId}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Blood Group{" "}
                <strong className="tabular-nums text-slate-900">
                  {patientProfile.bloodGroup}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Genotype{" "}
                <strong className="tabular-nums text-slate-900">
                  {patientProfile.genotype}
                </strong>
              </span>
            </div>

            <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950 sm:text-4xl">
              Good day, {patientProfile.fullName}
            </h1>
            <p className="max-w-lg text-pretty text-sm leading-relaxed text-slate-600">
              Here is a clear look at your upcoming visits, daily medications,
              and recent medical reports.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/patient/ai-companion"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#2E6B4E] px-4 text-sm font-medium text-white shadow-xs transition-colors duration-150 hover:bg-[#24553E]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Ask Health Guide
            </Link>
            <Link
              href="/patient/appointments"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition-colors duration-150 hover:bg-slate-50"
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Book a Visit
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-200/80 pt-5 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-slate-200/80">
          <div className="py-2 sm:py-0 sm:pr-5">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <FileHeart className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
              Saved Records
            </p>
            <p className="tabular-nums mt-1.5 text-2xl font-semibold text-slate-950">
              {records.length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Lab reports &amp; visit notes
            </p>
          </div>

          <div className="py-2 sm:py-0 sm:px-5">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Upcoming Visits
            </p>
            <p className="tabular-nums mt-1.5 text-2xl font-semibold text-slate-950">
              {appointments.length}
            </p>
            <p className="tabular-nums mt-0.5 text-[11px] text-slate-500">
              {nextApt ? formatClinicalDate(nextApt.scheduledStart) : "None scheduled"}
            </p>
          </div>

          <div className="py-2 sm:py-0 sm:px-5">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <Pill className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
              Daily Medications
            </p>
            <p className="tabular-nums mt-1.5 text-2xl font-semibold text-slate-950">
              {medications.length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {medications.length > 0 ? "Active schedule" : "None active"}
            </p>
          </div>

          <div className="py-2 sm:py-0 sm:pl-5">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              Shared Access
            </p>
            <p className="tabular-nums mt-1.5 text-2xl font-semibold text-slate-950">
              {consents.filter((c) => c.isActive).length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">Change anytime</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-slate-100">
            <div>
              <CardTitle>Recent Health Records</CardTitle>
              <CardDescription>
                Results from your hospitals, labs, and personal notes
              </CardDescription>
            </div>
            <Link
              href="/patient/records"
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
            >
              See all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-200/80 p-0">
            {records.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500 space-y-3">
                <p>No health records yet.</p>
                <Link
                  href="/patient/records"
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                >
                  Add your first record
                </Link>
              </div>
            ) : (
              records.slice(0, 3).map((rec) => (
                <div key={rec.id} className="p-5 sm:px-6 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-950">
                      {rec.title}
                    </p>
                    <ProvenanceBadge provenance={rec.provenance} />
                  </div>
                  <p className="text-pretty text-xs leading-relaxed text-slate-600">
                    {rec.summary}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span>{rec.authorName}</span>
                    <span className="tabular-nums">
                      · {formatClinicalDate(rec.recordedAt)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-slate-100">
              <div>
                <CardTitle>Upcoming Visits</CardTitle>
                <CardDescription>Your next scheduled appointments</CardDescription>
              </div>
              <Link
                href="/patient/appointments"
                className="inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
              >
                Manage
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-200/80 p-0">
              {appointments.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500 space-y-3">
                  <p>No upcoming appointments scheduled.</p>
                  <Link
                    href="/patient/appointments"
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Book a visit
                  </Link>
                </div>
              ) : (
                appointments.map((apt) => (
                  <div key={apt.id} className="p-5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-950">
                        {apt.doctorName}
                      </p>
                      <Badge variant="default" className="capitalize">
                        {apt.status}
                      </Badge>
                    </div>
                    <p className="text-xs font-medium text-[#2E6B4E]">
                      {apt.specialty}
                    </p>
                    <p className="tabular-nums pt-1 text-xs text-slate-600">
                      {formatClinicalDate(apt.scheduledStart, true)} ·{" "}
                      {apt.location}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="divide-y divide-slate-200/80 p-0">
              <Link
                href="/patient/documents"
                className="flex items-center justify-between p-4 transition-colors duration-150 hover:bg-slate-50/80"
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-[#2E6B4E] shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      Medical Report Reader
                    </p>
                    <p className="text-xs text-slate-500">
                      Read lab results and prescriptions in plain English
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </Link>

              <Link
                href="/patient/family"
                className="flex items-center justify-between p-4 transition-colors duration-150 hover:bg-slate-50/80"
              >
                <div className="flex items-center gap-3">
                  <Users className="h-4 w-4 text-[#2E6B4E] shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      Family Care
                    </p>
                    <p className="text-xs text-slate-500">
                      {snapshot.familyMembers.length} family profiles linked
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </Link>

              <Link
                href="/patient/maternal"
                className="flex items-center justify-between p-4 transition-colors duration-150 hover:bg-slate-50/80"
              >
                <div className="flex items-center gap-3">
                  <Baby className="h-4 w-4 text-[#2E6B4E] shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      Maternal Care
                    </p>
                    <p className="text-xs text-slate-500">
                      {snapshot.maternalProfile
                        ? `Week ${snapshot.maternalProfile.gestationalWeeks}`
                        : "Track antenatal visits and home checks"}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
