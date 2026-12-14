"use client";

import * as React from "react";
import { cn } from "@/lib/utilities/format";

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
  id?: string;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
}

/**
 * Reusable accessible pill toggle switch styled in Eleehia's botanical palette.
 * Replaces native OS checkboxes across settings, privacy, and profile controls.
 */
export function ToggleSwitch({
  checked,
  onChange,
  ariaLabel,
  id,
  disabled = false,
  size = "md",
  className,
}: ToggleSwitchProps) {
  const isSm = size === "sm";

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex shrink-0 items-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E]/35 focus-visible:ring-offset-1 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
        isSm ? "h-5 w-9" : "h-6 w-11",
        checked
          ? "border-[#2E6B4E] bg-[#2E6B4E]"
          : "border-slate-300 bg-slate-200 hover:bg-slate-300/80",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none inline-block rounded-full bg-white shadow-xs transition-transform duration-200",
          isSm ? "h-3.5 w-3.5" : "h-4.5 w-4.5",
          checked
            ? isSm
              ? "translate-x-[18px]"
              : "translate-x-[22px]"
            : "translate-x-[2px]"
        )}
      />
    </button>
  );
}
