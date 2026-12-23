"use client";

import * as React from "react";
import Image from "next/image";
import { Download, PlusSquare, Share, X } from "lucide-react";
import { readCookieConsent } from "@/lib/privacy/cookie-consent";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
  prompt(): Promise<void>;
}

const DISMISS_STORAGE_KEY = "eleehia_pwa_install_dismissed_at";
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function isIosOrIpadOs(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isClassicIos = /iPad|iPhone|iPod/.test(ua);
  const isModernIpad =
    window.navigator.platform === "MacIntel" &&
    window.navigator.maxTouchPoints > 1;
  return isClassicIos || isModernIpad;
}

function wasRecentlyDismissed(): boolean {
  try {
    const raw = window.localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && Date.now() - ts < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

/**
 * Always-On PWA Service Worker Registration & Automatic Install Prompt.
 * - Registers /sw.js automatically for every visitor (signed-in or signed-out).
 * - Prompts Android/Chrome/Edge/Desktop visitors via native `beforeinstallprompt`
 *   and guides iPhone/iPad Safari visitors with Share -> Add to Home Screen.
 * - Automatically hides when already installed as a standalone app.
 * - Coordinates with the Cookie Consent banner so the two never overlap.
 */
export function PwaRegister() {
  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);
  const [iosGuideVisible, setIosGuideVisible] = React.useState(false);
  const [installing, setInstalling] = React.useState(false);
  const [cookieReady, setCookieReady] = React.useState(false);

  // 1. Always-on Service Worker registration with cache bypass for immediate updates
  React.useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {
        // Non-blocking registration
      });
  }, []);

  // 2. Coordinate with Cookie Consent Banner so prompts never stack/overlap
  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const checkCookie = () => {
      if (readCookieConsent() !== null) {
        setCookieReady(true);
      }
    };
    checkCookie();

    // Poll briefly in case user accepts/dismisses cookie banner during this session
    const interval = window.setInterval(checkCookie, 1200);
    return () => window.clearInterval(interval);
  }, []);

  // 3. Listen for native install prompt OR detect iOS Safari
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (isStandaloneMode() || wasRecentlyDismissed()) return;

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIosGuideVisible(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    if (isIosOrIpadOs()) {
      setIosGuideVisible(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  function handleDismiss() {
    try {
      window.localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
    setDeferredPrompt(null);
    setIosGuideVisible(false);
  }

  async function handleInstallClick() {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      } else {
        handleDismiss();
      }
    } catch {
      handleDismiss();
    } finally {
      setInstalling(false);
    }
  }

  // Never trap native `beforeinstallprompt` behind cookieReady — show it immediately
  // (positioned cleanly above the cookie banner if consent hasn't been set yet).
  const shouldShow =
    Boolean(deferredPrompt) || (cookieReady && iosGuideVisible);
  if (!shouldShow) return null;

  return (
    <aside
      role="region"
      aria-label="Install Eleehia app"
      className={`fixed inset-x-0 z-40 p-3 sm:left-auto sm:right-4 sm:max-w-sm sm:p-0 ${
        cookieReady ? "bottom-0 sm:bottom-4" : "top-16 sm:top-auto sm:bottom-24"
      }`}
    >
      <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-xl shadow-slate-950/10 backdrop-blur-md">
        <div className="flex items-start gap-3">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs">
            <Image
              src="/icons/icon-192.png"
              alt="Eleehia app icon"
              width={48}
              height={48}
              className="h-full w-full object-contain"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-slate-950">
                Install Eleehia App
              </p>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss install prompt"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {deferredPrompt ? (
              <>
                <p className="text-xs leading-relaxed text-slate-600">
                  Add Eleehia to your home screen for faster, one-tap access to
                  your health records and care visits.
                </p>
                <div className="flex items-center gap-2 pt-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={installing}
                    onClick={handleInstallClick}
                    className="h-9 flex-1"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {installing ? "Installing..." : "Install App"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleDismiss}
                    className="h-9"
                  >
                    Not now
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-xs leading-relaxed text-slate-600">
                To install on iPhone or iPad, tap{" "}
                <span className="inline-flex items-center gap-0.5 font-semibold text-slate-900">
                  <Share className="inline h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
                  Share
                </span>{" "}
                and then{" "}
                <span className="inline-flex items-center gap-0.5 font-semibold text-slate-900">
                  <PlusSquare className="inline h-3.5 w-3.5 text-[#2E6B4E]" aria-hidden="true" />
                  Add to Home Screen
                </span>
                .
              </p>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
