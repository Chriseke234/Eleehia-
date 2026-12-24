"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  LogOut,
  MailCheck,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { signOutClientSession } from "@/lib/supabase/client";

interface SessionInfo {
  authenticated: boolean;
  email?: string;
  fullName?: string;
}

export default function AcceptInvitationPage() {
  const [session, setSession] = React.useState<SessionInfo | null>(null);
  const [checkingSession, setCheckingSession] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [switchingAccount, setSwitchingAccount] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (!res.ok) {
          if (active) setSession({ authenticated: false });
          return;
        }
        const data = (await res.json()) as SessionInfo;
        if (active) setSession(data);
      } catch {
        if (active) setSession({ authenticated: false });
      } finally {
        if (active) setCheckingSession(false);
      }
    }
    void loadSession();
    return () => {
      active = false;
    };
  }, []);

  async function handleAccept() {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/invites/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to accept invitation.");
        return;
      }
      setSuccess("Invitation activated! Opening your workspace...");
      window.location.assign(data.redirectTo || "/");
    } catch {
      setError("Network error while verifying your invitation.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSwitchAccount() {
    setSwitchingAccount(true);
    try {
      await signOutClientSession();
      window.location.assign("/login?next=%2Finvite%2Faccept");
    } finally {
      setSwitchingAccount(false);
    }
  }

  const isSignedIn = Boolean(session?.authenticated);

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF3EE] text-[#2E6B4E]">
          <MailCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Accept Your Invitation
        </h1>
        <p className="text-xs leading-relaxed text-slate-500 sm:text-sm">
          Activate your Eleehia administrator or care facility invitation using
          the exact email address that was invited.
        </p>
      </div>

      {/* 3-Step Visual Checklist */}
      <ol className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-[#FAFBF9] p-4 text-xs">
        <li className="flex items-center gap-3">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
              isSignedIn
                ? "bg-[#2E6B4E] text-white"
                : "border border-[#2E6B4E]/40 bg-white text-[#2E6B4E]"
            }`}
          >
            {isSignedIn ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              "1"
            )}
          </span>
          <span
            className={
              isSignedIn ? "font-medium text-slate-900" : "text-slate-700"
            }
          >
            Sign in with your invited work email
          </span>
        </li>
        <li className="flex items-center gap-3">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
              success
                ? "bg-[#2E6B4E] text-white"
                : isSignedIn
                  ? "border border-[#2E6B4E] bg-[#EAF3EE] text-[#1D4E38]"
                  : "border border-slate-200 bg-white text-slate-400"
            }`}
          >
            2
          </span>
          <span className={isSignedIn ? "text-slate-900" : "text-slate-500"}>
            Verify invitation &amp; activate scoped permissions
          </span>
        </li>
        <li className="flex items-center gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-[11px] font-semibold text-slate-400">
            3
          </span>
          <span className="text-slate-500">
            Enter your dedicated Eleehia workspace
          </span>
        </li>
      </ol>

      {/* Signed-In Identity Card */}
      {checkingSession ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white py-3.5 text-xs text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          Checking your sign-in session...
        </div>
      ) : isSignedIn ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/55 px-3.5 py-3 text-xs">
          <div className="flex min-w-0 items-center gap-2.5">
            <UserCheck
              className="h-4 w-4 shrink-0 text-[#2E6B4E]"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[11px] text-[#1D4E38]/80">Signed in as</p>
              <p className="truncate font-semibold text-[#112A1F]">
                {session?.email || session?.fullName || "Authenticated User"}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={switchingAccount}
            onClick={() => void handleSwitchAccount()}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#C6DFD2] bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            <LogOut className="h-3 w-3" aria-hidden="true" />
            Switch
          </button>
        </div>
      ) : null}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE] p-3 text-xs font-medium text-[#1D4E38]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </div>
      )}

      {/* Primary Action */}
      {isSignedIn ? (
        <button
          type="button"
          disabled={loading}
          onClick={() => void handleAccept()}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#112A1F] px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#1D4E38] active:scale-[0.985] cursor-pointer disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{loading ? "Activating..." : "Activate My Invitation"}</span>
        </button>
      ) : (
        <div className="space-y-2.5">
          <Link
            href="/login?next=%2Finvite%2Faccept"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#112A1F] px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#1D4E38] active:scale-[0.985]"
          >
            <span>Sign In with Invited Email</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/signup?next=%2Finvite%2Faccept"
            className="flex h-11 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition hover:border-[#C6DFD2] hover:bg-[#FAFBF9]"
          >
            New to Eleehia? Create Account First
          </Link>
        </div>
      )}
    </div>
  );
}
