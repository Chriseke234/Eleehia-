import { FlaskConical } from "lucide-react";
import { requirePortalAccess } from "@/lib/security/portal-guard";
import { getLaboratorySnapshot } from "@/modules/laboratories/service";
import { formatNgn } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function LaboratoryCataloguePage() {
  const actor = await requirePortalAccess("laboratory");
  const snapshot = await getLaboratorySnapshot(actor);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          Published Services
        </p>
        <h1 className="mt-1 font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Diagnostic Test Catalogue
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Active laboratory assays, sample requirements, turnaround times, and
          published fees.
        </p>
      </div>

      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="flex items-center gap-2 text-base">
            <FlaskConical className="h-4 w-4 text-[#2E6B4E]" aria-hidden="true" />
            Active Tests ({snapshot.catalogue.length})
          </CardTitle>
          <CardDescription>
            Visible to referring clinicians and patients in Eleehia Discovery
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100 p-0">
          {snapshot.catalogue.length === 0 ? (
            <div className="px-6 py-12 text-center text-xs text-slate-500">
              No diagnostic tests have been published for your laboratory yet.
            </div>
          ) : (
            snapshot.catalogue.map((test) => (
              <div
                key={test.code}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs sm:px-6"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-950">
                      {test.name}
                    </p>
                    <Badge variant="secondary" className="clinical-mono">
                      {test.code}
                    </Badge>
                  </div>
                  <p className="text-slate-500">
                    Sample: {test.sample} · Turnaround: {test.turnaroundHours}h
                  </p>
                </div>
                <p className="clinical-mono text-sm font-semibold text-slate-900">
                  {formatNgn(test.priceNgn)}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
