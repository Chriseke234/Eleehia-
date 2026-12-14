"use client";

import * as React from "react";
import {
  Building2,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Stethoscope,
  Wallet,
  XCircle,
} from "lucide-react";
import type { AffiliationRecord } from "@/modules/professionals/affiliations";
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
import { ToggleSwitch } from "@/components/ui/toggle-switch";

interface DoctorPracticeAndAffiliationsProps {
  initialAffiliations: AffiliationRecord[];
  unsettledEarningsNgn: number;
  settledEarningsNgn: number;
}

function formatNgn(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Interactive Doctor Portal panel for Revision 1.1:
 * - Independent practice registration (works without hospital membership)
 * - Multi-hospital affiliation review (requires explicit doctor acceptance)
 * - Scoped consultation earnings separating unsettled vs settled balances
 */
export function DoctorPracticeAndAffiliations({
  initialAffiliations,
  unsettledEarningsNgn,
  settledEarningsNgn,
}: DoctorPracticeAndAffiliationsProps) {
  const [affiliations, setAffiliations] =
    React.useState<AffiliationRecord[]>(initialAffiliations);
  const [practiceName, setPracticeName] = React.useState("");
  const [city, setCity] = React.useState("");
  const [fee, setFee] = React.useState("15000");
  const [acceptsTelehealth, setAcceptsTelehealth] = React.useState(true);
  const [acceptsInPerson, setAcceptsInPerson] = React.useState(true);
  const [savingPractice, setSavingPractice] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSavePractice(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSavingPractice(true);

    try {
      const res = await fetch("/api/professionals/affiliations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_practice",
          practiceName,
          practiceType: "independent",
          city,
          consultationFeeNgn: Number(fee) || 0,
          acceptsTelehealth,
          acceptsInPerson,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to save independent practice.");
      } else {
        setFeedback("Independent practice saved.");
        setPracticeName("");
      }
    } catch {
      setError("Network error while saving practice.");
    } finally {
      setSavingPractice(false);
    }
  }

  async function handleRespondAffiliation(
    affiliationId: string,
    decision: "accept" | "reject"
  ) {
    setError(null);
    setFeedback(null);
    setBusyId(affiliationId);

    try {
      const res = await fetch("/api/professionals/affiliations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "respond_affiliation",
          affiliationId,
          decision,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not update affiliation.");
      } else {
        setAffiliations((prev) =>
          prev.map((item) =>
            item.id === affiliationId
              ? { ...item, status: data.status ?? item.status }
              : item
          )
        );
        setFeedback(
          decision === "accept"
            ? "Affiliation response recorded."
            : "Affiliation request declined."
        );
      }
    } catch {
      setError("Network error while responding to affiliation.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Independent Practice + Hospital Affiliations */}
      <section
        id="affiliations"
        className="grid gap-6 lg:grid-cols-2"
        aria-label="Independent practice and hospital affiliations"
      >
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4E38]">
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
              Independent Practice
            </div>
            <CardTitle className="text-lg">
              Manage your own practice
            </CardTitle>
            <CardDescription>
              See patients independently on Eleehia without belonging to a
              hospital. Your private practice stays separate from any hospital
              affiliation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSavePractice} className="space-y-3">
              <div className="space-y-1">
                <label
                  htmlFor="practice-name"
                  className="text-xs font-semibold text-slate-700"
                >
                  Practice name
                </label>
                <Input
                  id="practice-name"
                  required
                  value={practiceName}
                  onChange={(e) => setPracticeName(e.target.value)}
                  placeholder="e.g. Victoria Island Specialist Clinic"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label
                    htmlFor="practice-city"
                    className="text-xs font-semibold text-slate-700"
                  >
                    City
                  </label>
                  <Input
                    id="practice-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Lagos"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="practice-fee"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Consultation fee (NGN)
                  </label>
                  <Input
                    id="practice-fee"
                    type="number"
                    min={0}
                    value={fee}
                    onChange={(e) => setFee(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFBF9] px-3.5 py-2.5">
                  <label
                    htmlFor="practice-telehealth-toggle"
                    className="cursor-pointer text-xs font-medium text-slate-800 select-none"
                  >
                    Telehealth visits
                  </label>
                  <ToggleSwitch
                    id="practice-telehealth-toggle"
                    size="sm"
                    checked={acceptsTelehealth}
                    onChange={setAcceptsTelehealth}
                    ariaLabel="Accept telehealth consultations"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFBF9] px-3.5 py-2.5">
                  <label
                    htmlFor="practice-inperson-toggle"
                    className="cursor-pointer text-xs font-medium text-slate-800 select-none"
                  >
                    In-person visits
                  </label>
                  <ToggleSwitch
                    id="practice-inperson-toggle"
                    size="sm"
                    checked={acceptsInPerson}
                    onChange={setAcceptsInPerson}
                    ariaLabel="Accept in-person consultations"
                  />
                </div>
              </div>

              <Button type="submit" size="sm" disabled={savingPractice}>
                {savingPractice ? "Saving..." : "Save independent practice"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4E38]">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Hospital Affiliations
            </div>
            <CardTitle className="text-lg">
              Connected hospitals ({affiliations.length})
            </CardTitle>
            <CardDescription>
              You may affiliate with multiple hospitals. An affiliation becomes
              active only after both you and the hospital approve it.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {affiliations.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                No hospital affiliation requests yet. You can continue seeing
                patients through your independent practice or accept invitations
                from verified hospitals here.
              </p>
            ) : (
              affiliations.map((aff) => (
                <div
                  key={aff.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200/90 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {aff.organisationName ?? "Verified Hospital"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {aff.roleTitle}
                      {aff.departmentName ? ` · ${aff.departmentName}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        aff.status === "active"
                          ? "default"
                          : aff.status === "pending"
                            ? "warning"
                            : "secondary"
                      }
                    >
                      {aff.status}
                    </Badge>
                    {aff.status === "pending" && (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          disabled={busyId === aff.id}
                          onClick={() =>
                            handleRespondAffiliation(aff.id, "accept")
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Accept
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyId === aff.id}
                          onClick={() =>
                            handleRespondAffiliation(aff.id, "reject")
                          }
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Decline
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
      {feedback && (
        <div className="flex items-center gap-2 rounded-lg border border-[#C6DFD2] bg-[#EAF3EE] px-3.5 py-2.5 text-xs text-[#1D4E38]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Consultation Earnings */}
      <section id="earnings" aria-label="Consultation earnings">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D4E38]">
              <Wallet className="h-4 w-4" aria-hidden="true" />
              Consultation Earnings
            </div>
            <CardTitle className="text-lg">
              Payouts and pending earnings
            </CardTitle>
            <CardDescription>
              Pending earnings are kept separate from settled payouts until your
              payment provider completes settlement.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-[#FAFBF9] p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Pending settlement (unsettled)
              </div>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums text-slate-950">
                {formatNgn(unsettledEarningsNgn)}
              </p>
            </div>
            <div className="rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/60 p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#1D4E38]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Settled payouts
              </div>
              <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#1D4E38]">
                {formatNgn(settledEarningsNgn)}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
