"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, ShieldAlert } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

/**
 * Restricted Eleehia Administration Sign-In (Revision 1.1 Section 2.4 & 3.4).
 * - Public registration is strictly unavailable.
 * - Administrative access is provisioned exclusively by a super administrator
 *   or an authorised delegated administrator invitation.
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function handleAdminSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication service is not configured.");
      setLoading(false);
      return;
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }

    router.push("/admin");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader className="space-y-1.5">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-700">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Restricted Access
        </p>
        <CardTitle className="font-editorial text-2xl font-normal text-slate-950">
          Eleehia Administration
        </CardTitle>
        <CardDescription>
          Authorised Eleehia personnel only. Public registration is disabled;
          administrator accounts require super-administrator provisioning.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleAdminSignIn} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-email"
              className="text-xs font-semibold text-slate-700"
            >
              Work email
            </label>
            <Input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@eleehia.com"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-password"
              className="text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <Input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Verifying credentials..." : "Sign in to Administration"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
