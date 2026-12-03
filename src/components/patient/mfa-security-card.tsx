"use client";

import * as React from "react";
import { CheckCircle2, KeyRound, ShieldCheck, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function MfaSecurityCard() {
  const [mfaEnabled, setMfaEnabled] = React.useState(false);

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-emerald-600" />
              Multi-Factor Authentication (MFA) &amp; Session Security
            </CardTitle>
            <CardDescription>
              Protect your Eleehia account with authenticator-app TOTP codes.
              MFA is mandatory for clinicians, hospital admins, lab leads, and
              platform administrators.
            </CardDescription>
          </div>
          <Badge variant={mfaEnabled ? "default" : "warning"}>
            {mfaEnabled ? "MFA Active (TOTP)" : "Recommended"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Smartphone className="h-5 w-5" />
            </div>
            <div className="text-xs">
              <p className="font-semibold text-slate-900">
                Authenticator App (Supabase Auth TOTP)
              </p>
              <p className="mt-0.5 text-slate-500">
                {mfaEnabled
                  ? "Your account requires a 6-digit TOTP code on new devices."
                  : "Enrol Google Authenticator, Authy, or 1Password for two-step sign-in."}
              </p>
            </div>
          </div>

          <Button
            size="sm"
            variant={mfaEnabled ? "outline" : "default"}
            onClick={() => setMfaEnabled((prev) => !prev)}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {mfaEnabled ? "Manage TOTP" : "Enable MFA"}
          </Button>
        </div>

        {mfaEnabled && (
          <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            MFA enforcement enabled for this session. Connect live Supabase Auth
            MFA enrollment in production to bind your device secret.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
