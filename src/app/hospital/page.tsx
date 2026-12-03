import { CheckCircle2 } from "lucide-react";
import { getHospitalSnapshot } from "@/modules/hospitals/service";
import { getConnectIntegrations } from "@/modules/integrations/service";
import { Badge } from "@/components/ui/badge";
import { HospitalWorkspace } from "@/components/hospital/hospital-workspace";
import { AnalyticsOverviewCard } from "@/components/shared/analytics-overview";

export default function HospitalDashboardPage() {
  const snapshot = getHospitalSnapshot();
  const integrations = getConnectIntegrations();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {snapshot.hospitalProfile.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {snapshot.hospitalProfile.tier} · {snapshot.hospitalProfile.city}
          </p>
        </div>
        <Badge variant="default" className="px-3 py-1">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {snapshot.hospitalProfile.registrationNumber} · Verified
        </Badge>
      </div>

      <AnalyticsOverviewCard
        title="Hospital Operational Analytics (7-Day Rolling)"
        description="Department utilisation, appointment completion, and lab turnaround metrics."
        metrics={[
          { label: "Internal Medicine & Cardiology Slot Utilisation", value: 88, unit: "%", percent: 88 },
          { label: "Obstetrics & Maternal Care Antenatal On-Time Rate", value: 94, unit: "%", percent: 94 },
          { label: "Paediatrics & Immunisation Attendance", value: 81, unit: "%", percent: 81 },
          { label: "Digital Lab Results Delivered Within SLA", value: 96, unit: "%", percent: 96 },
        ]}
      />

      <HospitalWorkspace
        initialDepartments={snapshot.departments}
        staff={snapshot.staff}
        initialModules={snapshot.modules}
        integrations={integrations}
      />
    </div>
  );
}
