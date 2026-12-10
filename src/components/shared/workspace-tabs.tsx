"use client";

import * as React from "react";
import { cn } from "@/lib/utilities/format";

export interface WorkspaceTabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

/**
 * Editorial underline tab bar shared across Doctor, Hospital, and Admin workspaces.
 * Replaces vertical scroll walls with focused, scannable role workflows.
 */
export function WorkspaceTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  ariaLabel,
}: {
  tabs: ReadonlyArray<WorkspaceTabItem<T>>;
  activeTab: T;
  onChange: (id: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex items-center gap-1 overflow-x-auto border-b border-slate-200/90"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E] focus-visible:ring-inset cursor-pointer",
              isActive
                ? "border-[#2E6B4E] text-slate-950"
                : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-900"
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span
                className={cn(
                  "tabular-nums rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none",
                  isActive
                    ? "bg-[#EAF3EE] text-[#1D4E38]"
                    : "bg-slate-100 text-slate-500"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
