"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  MailCheck,
  ShieldAlert,
} from "lucide-react";

export default function AcceptInvitationPage() {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  async function handleAccept() {
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/invites/accept", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to accept invitation.");
        return;
      }
      setSuccess("Invitation accepted! Redirecting to your workspace...");
      window.location.assign(data.redirectTo || "/");
    } catch {
      setError("Network error while verifying your invitation.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <p className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Team Invitation
        </p>
        <h1 className="font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Accept Your Invitation
        </h1>
        <p className="text-xs leading-relaxed text-slate-500 sm:text-sm">
          Sign in with the work email that received your hospital, lab,
          pharmacy, or admin invite, then activate access below.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE] p-3 text-xs font-medium text-[#1D4E38]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      <button
        type="button"
        disabled={loading}
        onClick={() => void handleAccept()}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#112A1F] px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#1D4E38] active:scale-[0.985] cursor-pointer disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        )}
        <span>
          {loading
            ? "Activating workspace..."
            : "Accept Invitation & Open Workspace"}
        </span>
      </button>

      <p className="border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
        Not signed in yet?{" "}
        <Link
          href="/login?next=/invite/accept"
          className="font-semibold text-[#1D4E38] hover:underline"
        >
          Sign in first
        </Link>
      </p>
    </div>
  );
}
