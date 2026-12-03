import { Bell, Pill, ShieldCheck } from "lucide-react";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProvenanceBadge } from "@/components/shared/provenance-badge";

export default function PatientMedicationsPage() {
  const { medications } = getPatientSnapshot();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Medications &amp; Reminders
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Active clinician-authored prescriptions, dosing schedules, and
          privacy-safe reminder preferences.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {medications.map((med) => (
          <Card key={med.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <Pill className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle>{med.name}</CardTitle>
                    <p className="text-xs text-slate-500">
                      {med.dosage} · {med.frequency}
                    </p>
                  </div>
                </div>
                <ProvenanceBadge provenance={med.provenance} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs text-slate-600">
              <p className="rounded-xl bg-slate-50 p-3 leading-relaxed">
                {med.instructions}
              </p>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700">
                    30-Day Adherence
                  </span>
                  <span className="font-bold text-emerald-700">
                    {med.adherencePercent}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-600"
                    style={{ width: `${med.adherencePercent}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  {med.prescribedBy} ({med.institution})
                </span>
                <Badge variant="info">
                  <Bell className="h-3 w-3" />
                  {med.nextReminder}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
