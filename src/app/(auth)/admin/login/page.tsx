"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, ShieldAlert } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  AUTH_INPUT_CLASS,
  PasswordInput,
} from "@/components/auth/auth-form-controls";

export default function AdminLoginPage() {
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

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setLoading(false);
        setError(signInError.message);
        return;
      }

      window.location.assign("/admin");
    } catch {
      setLoading(false);
      setError("Network error while signing in. Please check your connection and try again.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 text-center">
        <h1 className="font-editorial text-3xl font-normal tracking-tight text-slate-950">
          Eleehia Administration
        </h1>
        <p className="text-xs text-slate-500">
          Authorised personnel only. Public registration is disabled.
        </p>
      </div>

      <form onSubmit={handleAdminSignIn} className="space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="admin-email"
            className="block text-xs font-semibold text-slate-700"
          >
            Work Email
          </label>
          <input
            id="admin-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@eleehia.com"
            className={AUTH_INPUT_CLASS}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-slate-600 hover:text-[#2E6B4E] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>
          <PasswordInput
            id="admin-password"
            value={password}
            onChange={setPassword}
            placeholder="Enter your password"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#112A1F] px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#1D4E38] active:scale-[0.985] cursor-pointer disabled:opacity-60"
        >
          {loading && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>
            {loading ? "Verifying credentials..." : "Sign In to Administration"}
          </span>
        </button>
      </form>

      <div className="space-y-1.5 border-t border-slate-100 pt-5 text-center text-xs text-slate-500">
        <p>
          Looking for patient or provider sign-in?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#1D4E38] hover:underline"
          >
            Go to Sign In
          </Link>
        </p>
        <p>
          New patient?{" "}
          <Link
            href="/signup"
            className="font-medium text-slate-700 hover:text-[#2E6B4E] hover:underline"
          >
            Create a personal account
          </Link>
        </p>
      </div>
    </div>
  );
}
