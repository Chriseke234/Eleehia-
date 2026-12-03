import { redirect } from "next/navigation";
import { AlertTriangle, Baby, Calendar } from "lucide-react";
import { getCurrentActor } from "@/modules/identity/service";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MaternalCheckinLogger } from "@/components/patient/maternal-checkins";

export const dynamic = "force-dynamic";

export default async function PatientMaternalPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const { maternalProfile } = await getPatientSnapshot(actor);
  const currentWeek = maternalProfile?.gestationalWeeks || 12;
  const progressPercent = Math.min(100, Math.round((currentWeek / 40) * 100));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          Maternal Care
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Track antenatal visits, home blood pressure, and baby movements in one
          calm place.
        </p>
      </div>

      {maternalProfile ? (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardContent className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2E6B4E] text-white">
                  <Baby className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#2E6B4E]">
                    Antenatal Care
                  </p>
                  <h2 className="tabular-nums text-xl font-bold text-slate-950">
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
                <span className="tabular-nums">
                  Estimated Due Date: {maternalProfile.estimatedDueDate}
                </span>
                <span className="tabular-nums font-semibold text-[#1D4E38]">
                  {progressPercent}% complete
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-emerald-100">
                <div
                  className="h-full rounded-full bg-[#2E6B4E]"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {maternalProfile.nextAntenatalVisit && (
              <p className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
                Next Antenatal Visit:{" "}
                <span className="tabular-nums">
                  {formatClinicalDate(maternalProfile.nextAntenatalVisit, true)}
                </span>
              </p>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6 text-sm text-slate-600">
            No active pregnancy profile recorded yet. You can still log home
            antenatal blood pressure and wellness check-ins below.
          </CardContent>
        </Card>
      )}

      <MaternalCheckinLogger currentWeek={currentWeek} />

      <Card className="border-amber-200 bg-amber-50/50">
        <CardContent className="p-4 flex items-start gap-3 text-xs text-amber-950">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p className="text-pretty">
            <strong>Warning Signs in Pregnancy:</strong> Go to the nearest
            hospital immediately if you experience vaginal bleeding, severe
            headache with blurred vision, sudden swelling of your face or hands,
            severe abdominal pain, or noticeably fewer baby movements.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
