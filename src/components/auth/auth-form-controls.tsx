"use client";

import * as React from "react";
import { motion } from "motion/react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utilities/format";

const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;

export const AUTH_INPUT_CLASS =
  "h-11 w-full rounded-xl border border-slate-200/80 bg-[#F6F7F6] px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#2E6B4E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2E6B4E]/15";

interface PasswordInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  minLength?: number;
  required?: boolean;
}

/**
 * Soft-tinted password field with accessible visibility toggle (Eye / EyeOff).
 */
export function PasswordInput({
  id,
  value,
  onChange,
  placeholder = "Enter your password",
  autoComplete = "current-password",
  minLength,
  required = true,
}: PasswordInputProps) {
  const [visible, setVisible] = React.useState(false);

  return (
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(AUTH_INPUT_CLASS, "pr-10")}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:text-slate-700 cursor-pointer"
      >
        {visible ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

interface GoogleAuthButtonProps {
  nextPath?: string;
  label?: string;
  onError?: (message: string) => void;
}

/**
 * Official Google OAuth sign-in button wired to Supabase Auth.
 * Gracefully reports a clear message if Google OAuth is not yet enabled in Supabase.
 */
export function GoogleAuthButton({
  nextPath = "/patient",
  label = "Continue with Google",
  onError,
}: GoogleAuthButtonProps) {
  const [loading, setLoading] = React.useState(false);

  async function handleGoogleSignIn() {
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        onError?.("Authentication service is not configured.");
        setLoading(false);
        return;
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });

      if (error) {
        onError?.(
          error.message.includes("provider")
            ? "Google Sign-In is not enabled yet in your Supabase Auth settings. Please sign in with email and password."
            : error.message
        );
        setLoading(false);
      }
    } catch {
      onError?.("Unable to start Google Sign-In. Please use email and password.");
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={() => void handleGoogleSignIn()}
      className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-800 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-[0.985] cursor-pointer disabled:opacity-60"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-slate-500" aria-hidden="true" />
      ) : (
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
      )}
      <span>{loading ? "Redirecting to Google..." : label}</span>
    </button>
  );
}

interface AuthSegmentedSwitchProps<T extends string> {
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  layoutGroup: string;
}

/**
 * Emil Kowalski gliding segmented switcher for Sign In / Register modes.
 */
export function AuthSegmentedSwitch<T extends string>({
  options,
  value,
  onChange,
  layoutGroup,
}: AuthSegmentedSwitchProps<T>) {
  return (
    <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100/90 p-1">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer",
              active ? "text-slate-950" : "text-slate-500 hover:text-slate-800"
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutGroup}
                transition={{ duration: 0.2, ease: EASE_OUT_STRONG }}
                className="absolute inset-0 rounded-lg bg-white shadow-xs"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
