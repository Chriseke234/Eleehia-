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
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/**
 * Unified Invitation Acceptance Page (`/invite/accept`).
 * Completes onboarding for invited facility staff (nurses, technicians, front desk)
 * and invited delegated platform administrators.
 */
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
    <Card>
      <CardHeader className="space-y-1.5">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2E6B4E]">
          <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Team Invitation
        </p>
        <CardTitle className="font-editorial text-2xl font-normal text-slate-950">
          Accept your Eleehia invitation
        </CardTitle>
        <CardDescription>
          Sign in with the work email that received your hospital, laboratory,
          pharmacy, or administrator invite, then activate your workspace access
          below.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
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

        <Button
          type="button"
          className="w-full"
          disabled={loading}
          onClick={() => void handleAccept()}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          )}
          {loading
            ? "Activating workspace..."
            : "Accept Invitation & Open Workspace"}
        </Button>

        <p className="text-center text-xs text-slate-500">
          Not signed in yet?{" "}
          <Link
            href="/login?next=/invite/accept"
            className="font-semibold text-[#1D4E38] hover:underline"
          >
            Sign in or create an account first
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
