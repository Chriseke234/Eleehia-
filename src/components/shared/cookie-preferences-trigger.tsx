"use client";

import * as React from "react";
import { openCookiePreferencesModal } from "@/lib/privacy/cookie-consent";

/**
 * Lightweight client button that opens the global Cookie Preferences modal
 * from server-rendered footers, policy pages, or privacy settings.
 */
export function CookiePreferencesTrigger({
  className,
  children = "Cookie Preferences",
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => openCookiePreferencesModal()}
      className={
        className ??
        "text-left text-sm text-slate-600 transition hover:text-emerald-800 cursor-pointer"
      }
    >
      {children}
    </button>
  );
}
