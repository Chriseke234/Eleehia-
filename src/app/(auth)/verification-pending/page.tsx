"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Clock,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { signOutClientSession } from "@/lib/supabase/client";

function VerificationPendingInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const workspace = searchParams.get("workspace") || "professional";
  const status = searchParams.get("status") || "pending";
  const [checking, setChecking] = React.useState(false);

  const isFacility =
    workspace === "hospital" ||
    workspace === "laboratory" ||
    workspace === "pharmacy";

  const targetHref =
    workspace === "hospital"
      ? "/hospital"
      : workspace === "laboratory"
        ? "/laboratory"
        : workspace === "pharmacy"
          ? "/pharmacy"
          : "/doctor";

  const onboardingHref = isFacility
    ? "/hospital/onboarding?update=1"
    : "/doctor/onboarding?update=1";

  const isRejected = status === "rejected" || status === "suspended";
  const isIncomplete = status === "incomplete";

  async function handleRecheck() {
    setChecking(true);
    window.location.assign(targetHref);
  }

  async function handleSignOut() {
    await signOutClientSession();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <div
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
            isRejected
              ? "bg-rose-50 text-rose-600"
              : "bg-[#EAF3EE] text-[#2E6B4E]"
          }`}
        >
          {isRejected ? (
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Clock className="h-6 w-6" aria-hidden="true" />
          )}
        </div>

        <h1 className="font-editorial text-3xl font-normal tracking-tight text-slate-950">
          {isRejected
            ? "Verification Not Approved"
            : isIncomplete
              ? "Credentials Required"
              : "Verification In Progress"}
        </h1>

        <p className="text-xs leading-relaxed text-slate-500 sm:text-sm">
          {isRejected
            ? "Your credential application requires additional documentation or was not approved by our verification desk."
            : isIncomplete
              ? "Even when signing in with Google, healthcare practitioners and facilities must submit and verify their regulatory licence before accessing clinical workspaces."
              : "Our Verification Desk is reviewing your regulatory credentials. You will gain full workspace access automatically once approved."}
        </p>
      </div>

      <div className="rounded-2xl border border-[#C6DFD2] bg-[#EAF3EE]/45 p-4 text-xs text-[#1D4E38]">
        <div className="flex items-start gap-2.5">
          <ShieldCheck
            className="mt-0.5 h-4 w-4 shrink-0 text-[#2E6B4E]"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold">Why Eleehia verifies every provider</p>
            <p className="leading-relaxed text-[#1D4E38]/90">
              Patient safety comes first. Every doctor, nurse, allied clinician,
              hospital, laboratory, and pharmacy must pass regulatory check
              (MDCN, NMCN, PCN, MLSCN, HEFAMAA, etc.) before viewing patient
              records or appearing in discovery.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        <button
          type="button"
          disabled={checking}
          onClick={() => void handleRecheck()}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#112A1F] px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#1D4E38] active:scale-[0.985] cursor-pointer disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${checking ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>
            {checking ? "Checking status..." : "Check Verification Status"}
          </span>
        </button>

        <Link
          href={onboardingHref}
          className="flex h-11 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 transition hover:border-[#C6DFD2] hover:bg-[#FAFBF9]"
        >
          {isIncomplete
            ? "Submit Credentials Now"
            : "Update Onboarding Details"}
        </Link>

        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </div>
  );
}

export default function VerificationPendingPage() {
  return (
    <React.Suspense
      fallback={
        <div className="py-12 text-center text-xs text-slate-500">
          Checking verification status...
        </div>
      }
    >
      <VerificationPendingInner />
    </React.Suspense>
  );
}
