import { redirect } from "next/navigation";
import { Bell, Pill, ShieldCheck } from "lucide-react";
import { getCurrentActor } from "@/modules/identity/service";
import { getPatientSnapshot } from "@/modules/health-records/service";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProvenanceBadge } from "@/components/shared/provenance-badge";

export const dynamic = "force-dynamic";

export default async function PatientMedicationsPage() {
  const actor = await getCurrentActor();
  if (!actor) redirect("/login");

  const { medications } = await getPatientSnapshot(actor);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-balance text-3xl font-normal tracking-tight text-slate-950">
          Medications &amp; Reminders
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-600">
          Your active prescriptions, daily schedules, and reminder preferences.
        </p>
      </div>

      {medications.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-slate-500">
            No active medications on your profile yet. Prescriptions issued by
            your doctor will appear here automatically.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {medications.map((med) => (
            <Card key={med.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#2E6B4E]">
                      <Pill className="h-5 w-5" aria-hidden="true" />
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
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
                    {med.prescribedBy}
                  </span>
                  <Badge variant="info">
                    <Bell className="h-3 w-3" aria-hidden="true" />
                    {med.nextReminder}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
