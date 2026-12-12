"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import type { FacilityRecommendation } from "@/modules/ai/recommendations/facility-matcher";
import { Badge } from "@/components/ui/badge";

/**
 * Conversational Hospital & Healthcare Facility Recommendation Card (Phase 5).
 * Displays strictly verified information — never invents prices or availability,
 * and omits ordinary appointment booking during emergencies.
 */
export function FacilityRecommendationCard({
  facility,
}: {
  facility: FacilityRecommendation;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-colors hover:border-[#C6DFD2] space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h5 className="text-sm font-semibold text-slate-950 truncate">
              {facility.name}
            </h5>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
              <MapPin className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="truncate">
                {facility.city}
                {facility.state && facility.state !== facility.city
                  ? `, ${facility.state}`
                  : ""}
              </span>
            </p>
          </div>
        </div>

        <Badge variant="default" className="shrink-0">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          Verified
        </Badge>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
        <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAFBF9] px-2.5 py-1 border border-slate-200/80 font-medium text-slate-800">
          <Stethoscope className="h-3 w-3 text-[#2E6B4E]" aria-hidden="true" />
          {facility.relevantSpecialty}
        </span>

        {facility.consultationPriceLabel && (
          <span className="inline-flex items-center rounded-lg bg-slate-50 px-2.5 py-1 border border-slate-200/80 font-medium text-slate-700 tabular-nums">
            {facility.consultationPriceLabel}
          </span>
        )}

        {facility.availabilityLabel && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#EAF3EE]/60 px-2.5 py-1 text-[#1D4E38] font-medium">
            <Clock className="h-3 w-3" aria-hidden="true" />
            {facility.availabilityLabel}
          </span>
        )}
      </div>

      {facility.relevantServices.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {facility.relevantServices.map((svc) => (
            <span
              key={svc}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] capitalize text-slate-600"
            >
              {svc}
            </span>
          ))}
        </div>
      )}

      <p className="rounded-xl bg-[#FAFBF9] px-3 py-2 text-xs leading-relaxed text-slate-700 border border-slate-100">
        <span className="inline-flex items-center gap-1 font-semibold text-[#1D4E38]">
          <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
          Why recommended:{" "}
        </span>
        {facility.reason}
      </p>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Link
          href={facility.viewHref}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
        >
          <span>View Hospital</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>

        {facility.bookHref && (
          <Link
            href={facility.bookHref}
            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2E6B4E] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#24553E]"
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Book Appointment</span>
          </Link>
        )}
      </div>
    </div>
  );
}
