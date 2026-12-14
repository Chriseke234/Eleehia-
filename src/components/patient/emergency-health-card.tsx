"use client";

import * as React from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  HeartPulse,
  Phone,
  Printer,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const ICE_STORAGE_KEY = "eleehia_ice_card_v1";

export interface EmergencyHealthCardData {
  fullName: string;
  eleehiaHealthId: string;
  bloodGroup: string;
  genotype: string;
  allergies: string[];
  existingConditions: string[];
  currentMedications: string[];
  emergencyContact: string;
}

function extractPhoneHref(contact: string): string | null {
  const digits = contact.replace(/[^\d+]/g, "");
  return digits.length >= 7 ? `tel:${digits}` : null;
}

/**
 * Offline-Ready Emergency Health Card (ICE) for first responders and clinics.
 * Caches a lightweight copy in localStorage so patients can show or print
 * critical safety info (blood group, genotype, allergies, emergency contact)
 * even without network connectivity.
 */
export function EmergencyHealthCard({
  initialData,
}: {
  initialData: EmergencyHealthCardData;
}) {
  const [data, setData] = React.useState<EmergencyHealthCardData>(initialData);
  const [cachedOffline, setCachedOffline] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    try {
      window.localStorage.setItem(
        ICE_STORAGE_KEY,
        JSON.stringify({ ...initialData, cachedAt: new Date().toISOString() })
      );
      setData(initialData);
      setCachedOffline(true);
    } catch {
      // Ignore storage quota / private browsing errors
    }
  }, [initialData]);

  async function handleCopySummary() {
    const lines = [
      `ELEEHIA EMERGENCY HEALTH CARD (ICE)`,
      `Name: ${data.fullName} (${data.eleehiaHealthId})`,
      `Blood Group: ${data.bloodGroup} | Genotype: ${data.genotype}`,
      `Allergies: ${data.allergies.length > 0 ? data.allergies.join(", ") : "None recorded"}`,
      `Conditions: ${data.existingConditions.length > 0 ? data.existingConditions.join(", ") : "None recorded"}`,
      `Medications: ${data.currentMedications.length > 0 ? data.currentMedications.join(", ") : "None recorded"}`,
      `Emergency Contact: ${data.emergencyContact}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  }

  const phoneHref = extractPhoneHref(data.emergencyContact);

  return (
    <Card className="overflow-hidden border-[#C6DFD2] bg-white">
      <CardHeader className="border-b border-[#C6DFD2]/70 bg-[#EAF3EE]/55 pb-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2E6B4E] text-white">
              <HeartPulse className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="flex flex-wrap items-center gap-2 text-base text-slate-950">
                <span>Emergency Health Card (ICE)</span>
                {cachedOffline && (
                  <Badge variant="default" className="text-[10px]">
                    <WifiOff className="h-3 w-3" aria-hidden="true" />
                    Available Offline
                  </Badge>
                )}
              </CardTitle>
              <p className="mt-0.5 text-xs text-[#1D4E38]">
                {data.fullName} ·{" "}
                <span className="clinical-mono font-semibold">
                  {data.eleehiaHealthId}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void handleCopySummary()}
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy ICE"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print Card
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-[#FAFBF9] p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Blood Group
            </p>
            <p className="mt-1 text-lg font-bold text-slate-950">
              {data.bloodGroup === "unknown" ? "Not set" : data.bloodGroup}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#FAFBF9] p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Genotype
            </p>
            <p className="mt-1 text-lg font-bold text-slate-950">
              {data.genotype === "unknown" ? "Not set" : data.genotype}
            </p>
          </div>

          <div className="col-span-2 rounded-xl border border-slate-200 bg-[#FAFBF9] p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
              Emergency Contact
            </p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-slate-950">
                {data.emergencyContact}
              </p>
              {phoneHref && (
                <a
                  href={phoneHref}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg bg-[#2E6B4E] px-2.5 text-[11px] font-semibold text-white hover:bg-[#24553E]"
                >
                  <Phone className="h-3 w-3" aria-hidden="true" />
                  Call
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div
            className={
              data.allergies.length > 0
                ? "rounded-xl border border-rose-200 bg-rose-50/70 p-3.5"
                : "rounded-xl border border-slate-200 bg-[#FAFBF9] p-3.5"
            }
          >
            <p
              className={
                data.allergies.length > 0
                  ? "flex items-center gap-1.5 text-xs font-semibold text-rose-800"
                  : "flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              }
            >
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Critical Allergies
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-800">
              {data.allergies.length > 0
                ? data.allergies.join(", ")
                : "No allergies recorded"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#FAFBF9] p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
              Medical Conditions
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              {data.existingConditions.length > 0
                ? data.existingConditions.join(", ")
                : "None recorded"}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-[#FAFBF9] p-3.5">
            <p className="text-xs font-semibold text-slate-700">
              Current Medications
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              {data.currentMedications.length > 0
                ? data.currentMedications.join(", ")
                : "None recorded"}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
