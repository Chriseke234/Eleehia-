import Link from "next/link";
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
import { getPatientSnapshot } from "@/modules/health-records/service";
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
import { ProvenanceBadge } from "@/components/shared/provenance-badge";

export default function PatientDashboardPage() {
  const snapshot = getPatientSnapshot();
  const { patientProfile, appointments, medications, records, consents } =
    snapshot;

  return (
    <div className="space-y-8">
      {/* Editorial Clinical Identity Header (Calm, High-Contrast, Zero Loud Gradient) */}
      <section className="rounded-xl border border-slate-200/90 bg-white p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
              <span className="clinical-mono font-semibold text-emerald-800">
                {patientProfile.eleehiaHealthId}
              </span>
              <span className="text-slate-300">|</span>
              <span>
                Blood Group:{" "}
                <strong className="clinical-mono text-slate-900">
                  {patientProfile.bloodGroup}
                </strong>
              </span>
              <span className="text-slate-300">|</span>
              <span>
                Genotype:{" "}
                <strong className="clinical-mono text-slate-900">
                  {patientProfile.genotype}
                </strong>
              </span>
            </div>

            <h1 className="font-editorial text-3xl font-medium tracking-tight text-slate-950 sm:text-4xl">
              Good day, {patientProfile.fullName}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600">
              Your longitudinal health records, clinician prescriptions, and
              revocable consent controls — organised in one place.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link href="/patient/ai-companion">
              <Button>
                <Sparkles className="h-4 w-4" />
                Ask Eleehia AI
              </Button>
            </Link>
            <Link href="/patient/appointments">
              <Button variant="outline">
                <Calendar className="h-4 w-4" />
                Book Appointment
              </Button>
            </Link>
          </div>
        </div>

        {/* Hairline Tabular Metrics Strip (Eliminates 4-Box Clutter) */}
        <div className="mt-7 grid grid-cols-2 divide-y divide-slate-200/80 border-t border-slate-200/80 pt-5 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="py-2 sm:py-0 sm:pr-5">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <FileHeart className="h-3.5 w-3.5 text-emerald-700" />
              Health Records
            </p>
            <p className="clinical-mono mt-1.5 text-2xl font-semibold text-slate-950">
              {records.length}
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-800">
              Provenance tracked
            </p>
          </div>

          <div className="py-2 sm:py-0 sm:px-5">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-slate-500" />
              Upcoming Visits
            </p>
            <p className="clinical-mono mt-1.5 text-2xl font-semibold text-slate-950">
              {appointments.length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Next: 8 Dec, 10:00 AM
            </p>
          </div>

          <div className="py-2 sm:py-0 sm:px-5">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <Pill className="h-3.5 w-3.5 text-teal-700" />
              Active Medications
            </p>
            <p className="clinical-mono mt-1.5 text-2xl font-semibold text-slate-950">
              {medications.length}
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-800">
              92% avg adherence
            </p>
          </div>

          <div className="py-2 sm:py-0 sm:pl-5">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
              Active Consents
            </p>
            <p className="clinical-mono mt-1.5 text-2xl font-semibold text-slate-950">
              {consents.filter((c) => c.isActive).length}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Revocable anytime
            </p>
          </div>
        </div>
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Longitudinal Records — Clean Hairline Rows (Zero Card-in-Card) */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-slate-100">
            <div>
              <CardTitle>Recent Health Records</CardTitle>
              <CardDescription>
                Verified institutional results and self-reported entries
              </CardDescription>
            </div>
            <Link href="/patient/records">
              <Button variant="ghost" size="sm">
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-slate-200/80 p-0">
            {records.slice(0, 3).map((rec) => (
              <div key={rec.id} className="p-5 sm:px-6 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-950">
                    {rec.title}
                  </p>
                  <ProvenanceBadge provenance={rec.provenance} />
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  {rec.summary}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <span>{rec.authorName}</span>
                  {rec.sourceInstitution && <span>· {rec.sourceInstitution}</span>}
                  <span className="clinical-mono">
                    · {formatClinicalDate(rec.recordedAt)}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Right Column: Appointments & Care Shortcuts */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-slate-100">
              <div>
                <CardTitle>Upcoming Appointments</CardTitle>
                <CardDescription>Confirmed &amp; scheduled visits</CardDescription>
              </div>
              <Link href="/patient/appointments">
                <Button variant="ghost" size="sm">
                  Manage
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="divide-y divide-slate-200/80 p-0">
              {appointments.map((apt) => (
                <div key={apt.id} className="p-5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-950">
                      {apt.doctorName}
                    </p>
                    <Badge variant="default" className="capitalize">
                      {apt.status}
                    </Badge>
                  </div>
                  <p className="text-xs font-medium text-emerald-800">
                    {apt.specialty}
                  </p>
                  <p className="clinical-mono pt-1 text-xs text-slate-600">
                    {formatClinicalDate(apt.scheduledStart, true)} ·{" "}
                    {apt.location}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="divide-y divide-slate-200/80 p-0">
              <Link
                href="/patient/documents"
                className="flex items-center justify-between p-4 hover:bg-slate-50/80 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-emerald-700 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      Medical Document Reader
                    </p>
                    <p className="text-xs text-slate-500">
                      Explain lab reports &amp; prescriptions with Eleehia AI
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>

              <Link
                href="/patient/family"
                className="flex items-center justify-between p-4 hover:bg-slate-50/80 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Users className="h-4 w-4 text-teal-700 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      Family &amp; Dependant Care
                    </p>
                    <p className="text-xs text-slate-500">
                      2 linked family profiles with caregiver access
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>

              <Link
                href="/patient/maternal"
                className="flex items-center justify-between p-4 hover:bg-slate-50/80 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Baby className="h-4 w-4 text-emerald-700 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      Maternal Health · Week{" "}
                      {snapshot.maternalProfile.gestationalWeeks}
                    </p>
                    <p className="text-xs text-slate-500">
                      Next antenatal check with{" "}
                      {snapshot.maternalProfile.primaryClinician}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
