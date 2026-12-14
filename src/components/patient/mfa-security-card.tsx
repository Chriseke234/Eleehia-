"use client";

import * as React from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  X,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { formatClinicalDate } from "@/lib/utilities/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface VerifiedFactorSummary {
  id: string;
  friendlyName: string;
  createdAt: string;
}

interface PendingEnrollment {
  factorId: string;
  qrDataUrl: string;
  secret: string;
}

function toSafeQrDataUrl(qrCode: string): string {
  if (qrCode.startsWith("data:image/")) return qrCode;
  return `data:image/svg+xml;utf8,${encodeURIComponent(qrCode)}`;
}

/**
 * Real Supabase Auth TOTP (Authenticator App) Two-Step Sign-In Protection Card.
 * Loads verified factors via `supabase.auth.mfa.listFactors()`, supports live
 * QR + manual-secret enrollment with 6-digit `challengeAndVerify()`, and
 * allows confirmed unenrollment.
 */
export function MfaSecurityCard() {
  const [loading, setLoading] = React.useState(true);
  const [verifiedFactor, setVerifiedFactor] =
    React.useState<VerifiedFactorSummary | null>(null);
  const [enrollment, setEnrollment] = React.useState<PendingEnrollment | null>(
    null
  );
  const [verificationCode, setVerificationCode] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [confirmDisable, setConfirmDisable] = React.useState(false);
  const [copiedSecret, setCopiedSecret] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);

  const loadFactors = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setVerifiedFactor(null);
        return;
      }
      const { data, error: listErr } = await supabase.auth.mfa.listFactors();
      if (listErr) {
        setError("Could not check two-step protection status.");
        return;
      }
      const verified = data?.totp?.find((f) => f.status === "verified");
      if (verified) {
        setVerifiedFactor({
          id: verified.id,
          friendlyName: verified.friendly_name || "Authenticator App",
          createdAt: verified.created_at,
        });
      } else {
        setVerifiedFactor(null);
      }
    } catch {
      setError("Could not check two-step protection status.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadFactors();
  }, [loadFactors]);

  async function handleStartEnrollment() {
    setError(null);
    setStatusMessage(null);
    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError("Authentication service is not configured.");
        return;
      }

      // Clean up any stale unverified TOTP factors before enrolling a fresh one
      const { data: existing } = await supabase.auth.mfa.listFactors();
      const unverified = (existing?.all ?? []).filter(
        (f) => f.factor_type === "totp" && f.status !== "verified"
      );
      for (const stale of unverified) {
        await supabase.auth.mfa.unenroll({ factorId: stale.id });
      }

      const { data, error: enrollErr } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Eleehia Authenticator",
      });

      if (enrollErr || !data?.totp) {
        setError(
          enrollErr?.message ||
            "Unable to start authenticator setup. Ensure MFA is enabled in your Supabase Auth settings."
        );
        return;
      }

      setEnrollment({
        factorId: data.id,
        qrDataUrl: toSafeQrDataUrl(data.totp.qr_code),
        secret: data.totp.secret,
      });
      setVerificationCode("");
    } catch {
      setError("Unable to start authenticator setup. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelEnrollment() {
    if (!enrollment) return;
    setError(null);
    const factorId = enrollment.factorId;
    setEnrollment(null);
    setVerificationCode("");
    try {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.mfa.unenroll({ factorId });
      }
    } catch {
      // Best-effort cleanup of unverified factor
    }
  }

  async function handleVerifyEnrollment(e: React.FormEvent) {
    e.preventDefault();
    if (!enrollment) return;
    const cleaned = verificationCode.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleaned)) {
      setError("Enter the 6-digit code shown in your authenticator app.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError("Authentication service is not configured.");
        return;
      }

      const { error: verifyErr } = await supabase.auth.mfa.challengeAndVerify({
        factorId: enrollment.factorId,
        code: cleaned,
      });

      if (verifyErr) {
        setError(
          verifyErr.message ||
            "That 6-digit code did not match. Please try the current code in your app."
        );
        return;
      }

      setEnrollment(null);
      setVerificationCode("");
      setStatusMessage("Two-step sign-in protection is now active on your account.");
      await loadFactors();
    } catch {
      setError("Verification failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDisableMfa() {
    if (!verifiedFactor) return;
    setError(null);
    setStatusMessage(null);
    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError("Authentication service is not configured.");
        return;
      }

      const { error: unenrollErr } = await supabase.auth.mfa.unenroll({
        factorId: verifiedFactor.id,
      });

      if (unenrollErr) {
        setError(
          unenrollErr.message ||
            "Unable to turn off two-step protection right now. You may need to sign in again first."
        );
        return;
      }

      setConfirmDisable(false);
      setVerifiedFactor(null);
      setStatusMessage("Two-step sign-in protection has been turned off.");
    } catch {
      setError("Unable to turn off two-step protection. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopySecret() {
    if (!enrollment?.secret) return;
    try {
      await navigator.clipboard.writeText(enrollment.secret);
      setCopiedSecret(true);
      window.setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  }

  const mfaEnabled = Boolean(verifiedFactor);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#2E6B4E]" aria-hidden="true" />
              Two-Step Sign-In Protection
            </CardTitle>
            <CardDescription>
              Protect your medical records with a 6-digit code from an
              authenticator app whenever you sign in from a new device.
            </CardDescription>
          </div>
          {loading ? (
            <Badge variant="secondary">Checking...</Badge>
          ) : (
            <Badge variant={mfaEnabled ? "default" : "warning"}>
              {mfaEnabled ? "Protection On" : "Recommended"}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <div className="flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            <span className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </span>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss message"
              className="text-rose-600 hover:text-rose-900 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {statusMessage && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C6DFD2] bg-[#EAF3EE]/70 px-3.5 py-2.5 text-xs font-medium text-[#1D4E38]">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2E6B4E]" aria-hidden="true" />
              <span>{statusMessage}</span>
            </span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              aria-label="Dismiss notification"
              className="text-[#2E6B4E] hover:text-[#1D4E38] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3EE] text-[#2E6B4E]">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="text-xs">
              <p className="font-semibold text-slate-900">
                Authenticator App Sign-In Code (TOTP)
              </p>
              <p className="mt-0.5 text-slate-500">
                {verifiedFactor
                  ? `${verifiedFactor.friendlyName} active since ${formatClinicalDate(verifiedFactor.createdAt)}.`
                  : "Use Google Authenticator, Authy, Microsoft Authenticator, or 1Password."}
              </p>
            </div>
          </div>

          {!enrollment && (
            <div className="flex shrink-0 items-center gap-2">
              {mfaEnabled ? (
                confirmDisable ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={submitting}
                      onClick={() => setConfirmDisable(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={submitting}
                      onClick={() => void handleDisableMfa()}
                    >
                      {submitting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Confirm Turn Off
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={loading}
                    onClick={() => setConfirmDisable(true)}
                  >
                    <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Turn Off
                  </Button>
                )
              ) : (
                <Button
                  type="button"
                  size="sm"
                  disabled={loading || submitting}
                  onClick={() => void handleStartEnrollment()}
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Turn On
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Live QR Code + 6-Digit Verification Step */}
        {enrollment && (
          <form
            onSubmit={handleVerifyEnrollment}
            className="space-y-4 rounded-2xl border border-[#C6DFD2] bg-[#FAFBF9] p-4 sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Set up your authenticator app
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  1. Scan the QR code below (or enter the setup key manually).
                  2. Enter the 6-digit code to finish.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCancelEnrollment()}
                aria-label="Cancel two-step setup"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-white hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <div className="shrink-0 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={enrollment.qrDataUrl}
                  alt="Authenticator QR code"
                  className="h-36 w-36 object-contain"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-3">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                    Manual setup key
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="block truncate rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800">
                      {enrollment.secret}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopySecret()}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:border-[#C6DFD2] hover:bg-[#EAF3EE]/40 cursor-pointer"
                    >
                      {copiedSecret ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="mfa-totp-code"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    6-digit verification code
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      id="mfa-totp-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={verificationCode}
                      onChange={(e) =>
                        setVerificationCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="123456"
                      className="h-9 w-36 rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm tracking-[0.25em] text-slate-900 focus:border-[#2E6B4E] focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={submitting || verificationCode.length !== 6}
                    >
                      {submitting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Verify &amp; Activate
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
