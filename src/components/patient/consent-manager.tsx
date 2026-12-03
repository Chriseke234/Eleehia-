"use client";

import * as React from "react";
import { Lock, ShieldCheck, ShieldOff } from "lucide-react";
import type { PatientConsentItem } from "@/types/domain";
import { formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function ConsentManager({
  initialConsents,
}: {
  initialConsents: PatientConsentItem[];
}) {
  const [consents, setConsents] =
    React.useState<PatientConsentItem[]>(initialConsents);

  function toggleConsent(id: string) {
    setConsents((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c))
    );
  }

  return (
    <div className="space-y-4">
      {consents.map((item) => (
        <Card key={item.id}>
          <CardContent className="p-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-base font-bold text-slate-900">
                  {item.granteeName}
                </p>
                <Badge variant="secondary" className="capitalize">
                  {item.granteeType}
                </Badge>
                <Badge variant={item.isActive ? "default" : "destructive"}>
                  {item.isActive ? "Active Consent" : "Revoked"}
                </Badge>
              </div>
              <p className="text-sm text-slate-600">{item.purpose}</p>
              <p className="text-xs text-slate-400">
                Scope: <strong className="text-slate-600">{item.scope}</strong>{" "}
                · Granted {formatClinicalDate(item.grantedAt)}
                {item.expiresAt
                  ? ` · Expires ${formatClinicalDate(item.expiresAt)}`
                  : " · Until revoked"}
              </p>
            </div>

            <Button
              variant={item.isActive ? "outline" : "default"}
              size="sm"
              onClick={() => toggleConsent(item.id)}
            >
              {item.isActive ? (
                <>
                  <ShieldOff className="h-3.5 w-3.5" />
                  Revoke Access
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Restore Access
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      ))}

      <Card className="border-emerald-200/70 bg-emerald-50/40">
        <CardContent className="p-4 flex items-start gap-3 text-xs text-emerald-950">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
          <p className="text-pretty">
            <strong>Your Privacy Comes First:</strong> Nobody — not even hospital
            staff or Eleehia support — can open your medical records unless you
            have approved them. Every view is recorded in your access history.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
