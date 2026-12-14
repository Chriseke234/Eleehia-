"use client";

import * as React from "react";
import {
  FileHeart,
  History,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import type { PatientAccessHistoryItem } from "@/modules/privacy/constants";
import { cn, formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AccessHistoryCardProps {
  events: PatientAccessHistoryItem[];
  refreshing?: boolean;
  onRefresh?: () => void;
}

function getCategoryIcon(category: PatientAccessHistoryItem["category"]) {
  switch (category) {
    case "consent":
      return ShieldCheck;
    case "clinical":
      return Stethoscope;
    default:
      return FileHeart;
  }
}

/**
 * Displays the patient's immutable `audit_logs` access & permission history
 * in plain, understandable language.
 */
export function AccessHistoryCard({
  events,
  refreshing = false,
  onRefresh,
}: AccessHistoryCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5 text-[#2E6B4E]" aria-hidden="true" />
              Recent Access &amp; Activity History
            </CardTitle>
            <p className="mt-1 text-xs text-slate-600">
              Append-only log of sharing changes and record activity on your
              account.
            </p>
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-[#C6DFD2] hover:bg-[#EAF3EE]/40 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5 text-[#2E6B4E]", refreshing && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </button>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-[#FAFBF9] px-5 py-8 text-center">
            <p className="text-xs font-semibold text-slate-800">
              No access events recorded yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              When you grant or revoke access, or when your records are updated,
              each event will appear here automatically.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {events.map((event) => {
              const Icon = getCategoryIcon(event.category);
              return (
                <li
                  key={event.id}
                  className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900">
                        {event.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {event.detail}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 pl-11 sm:pl-0">
                    <Badge variant="secondary" className="text-[10px]">
                      {event.accessContext}
                    </Badge>
                    <span className="text-[11px] text-slate-400">
                      {formatClinicalDate(event.createdAt)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
