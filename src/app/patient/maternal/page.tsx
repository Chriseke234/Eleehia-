import { AlertTriangle, Baby, Calendar, CheckCircle2 } from "lucide-react";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MaternalCheckinLogger } from "@/components/patient/maternal-checkins";

export default function PatientMaternalPage() {
  const { maternalProfile } = getPatientSnapshot();
  const progressPercent = Math.min(
    100,
    Math.round((maternalProfile.gestationalWeeks / 40) * 100)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Pregnancy &amp; Maternal Healthcare
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Antenatal milestones, clinician-coordinated checkups, and obstetric
          safety guidance.
        </p>
      </div>

      <Card className="border-emerald-200 bg-emerald-50/40">
        <CardContent className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                <Baby className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Second Trimester
                </p>
                <h2 className="text-xl font-bold text-slate-900">
                  Week {maternalProfile.gestationalWeeks} of 40
                </h2>
              </div>
            </div>
            <Badge variant="default" className="capitalize">
              Care Pathway: {maternalProfile.riskLevel}
            </Badge>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-600">
              <span>Estimated Due Date: {maternalProfile.estimatedDueDate}</span>
              <span className="font-semibold text-emerald-800">
                {progressPercent}% complete
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-100">
              <div
                className="h-full rounded-full bg-emerald-600"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-emerald-700" />
              Next Antenatal Visit:{" "}
              {formatClinicalDate(maternalProfile.nextAntenatalVisit, true)}
            </span>
            <span>
              Primary Clinician: <strong>{maternalProfile.primaryClinician}</strong> (
              {maternalProfile.primaryHospital})
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Completed Milestones</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-slate-700">
            {maternalProfile.completedMilestones.map((item) => (
              <div key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming Antenatal Checks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-slate-700">
            {maternalProfile.upcomingChecks.map((item) => (
              <div key={item} className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 text-teal-600 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <MaternalCheckinLogger currentWeek={maternalProfile.gestationalWeeks} />

      <Card className="border-amber-200 bg-amber-50/50">
        <CardContent className="p-4 flex items-start gap-3 text-xs text-amber-950">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <strong>Obstetric Warning Signs:</strong> Seek urgent hospital care
            immediately if you experience vaginal bleeding, severe headache with
            blurred vision, sudden swelling of face/hands, severe abdominal
            pain, or noticeably reduced baby movements.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
