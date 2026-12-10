"use client";

import * as React from "react";
import { Activity, AlertTriangle, Plus } from "lucide-react";
import type { MaternalCheckinItem } from "@/modules/maternal-health/service";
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
import { SelectDropdown } from "@/components/ui/select-dropdown";

export function MaternalCheckinLogger({
  currentWeek,
}: {
  currentWeek: number;
}) {
  const [checkins, setCheckins] = React.useState<MaternalCheckinItem[]>([
    {
      id: "mat-init-1",
      gestationalWeek: currentWeek,
      bloodPressure: "118/76 mmHg",
      fetalMovement: "normal",
      symptomsNote: "Feeling well; iron & folic acid taken daily.",
      urgentFlag: false,
      recordedAt: "2026-12-01T09:00:00Z",
    },
  ]);
  const [systolicBp, setSystolicBp] = React.useState("120");
  const [diastolicBp, setDiastolicBp] = React.useState("78");
  const [fetalMovement, setFetalMovement] = React.useState<
    "normal" | "reduced" | "not_applicable"
  >("normal");
  const [symptomsNote, setSymptomsNote] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleLog(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/patient/maternal/checkins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gestationalWeek: currentWeek,
          systolicBp: Number(systolicBp),
          diastolicBp: Number(diastolicBp),
          fetalMovement,
          symptomsNote,
        }),
      });
      if (res.ok) {
        const created = (await res.json()) as MaternalCheckinItem;
        setCheckins((prev) => [created, ...prev]);
        setSymptomsNote("");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-emerald-600" />
          Antenatal Self-Check Log (Week {currentWeek})
        </CardTitle>
        <CardDescription>
          Log home blood pressure and baby movements between antenatal visits.
          Elevated readings automatically trigger safety guidance.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={handleLog} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Systolic BP (mmHg)
              </label>
              <Input
                type="number"
                required
                min={70}
                max={240}
                value={systolicBp}
                onChange={(e) => setSystolicBp(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Diastolic BP (mmHg)
              </label>
              <Input
                type="number"
                required
                min={40}
                max={150}
                value={diastolicBp}
                onChange={(e) => setDiastolicBp(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">
                Baby Movements
              </label>
              <SelectDropdown
                ariaLabel="Baby Movements"
                value={fetalMovement}
                onChange={(val) =>
                  setFetalMovement(
                    val as "normal" | "reduced" | "not_applicable"
                  )
                }
                options={[
                  { value: "normal", label: "Normal / Active" },
                  { value: "reduced", label: "Reduced (Needs Review)" },
                  { value: "not_applicable", label: "Too Early to Feel" },
                ]}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={symptomsNote}
              onChange={(e) => setSymptomsNote(e.target.value)}
              placeholder="Optional symptoms note (e.g. mild fatigue, headache, swelling)..."
              className="flex-1"
            />
            <Button type="submit" disabled={saving}>
              <Plus className="h-4 w-4" />
              {saving ? "Logging..." : "Log Check-In"}
            </Button>
          </div>
        </form>

        <div className="space-y-3 border-t border-slate-100 pt-4">
          {checkins.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
                item.urgentFlag
                  ? "border-rose-300 bg-rose-50/60"
                  : "border-slate-200 bg-slate-50/60"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">
                  Week {item.gestationalWeek} · BP {item.bloodPressure}
                </span>
                <Badge variant={item.urgentFlag ? "destructive" : "default"}>
                  {item.urgentFlag ? "Urgent Review Flagged" : "Routine"}
                </Badge>
              </div>
              <p className="text-slate-600">{item.symptomsNote}</p>
              {item.urgentGuidance && (
                <p className="flex items-start gap-2 font-medium text-rose-800 pt-1">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{item.urgentGuidance}</span>
                </p>
              )}
              <p className="text-[11px] text-slate-400">
                Logged {formatClinicalDate(item.recordedAt, true)}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
