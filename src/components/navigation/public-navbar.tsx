"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Building2,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Stethoscope,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { clearAllOfflineHealthData } from "@/lib/sync/offline-sync";
import { cn } from "@/lib/utilities/format";
import type { WorkspaceId } from "@/types/domain";

interface PublicSessionState {
  authenticated: boolean;
  fullName?: string;
  homeRoute?: string;
  accessibleWorkspaces?: WorkspaceId[];
}

const PRIMARY_LINKS = [
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Find Care", href: "/discover" },
] as const;

const PROVIDER_LINKS = [
  {
    label: "Doctor Portal",
    description: "Independent practice & hospital affiliations",
    href: "/doctor/onboarding",
    icon: Stethoscope,
  },
  {
    label: "Hospital Portal",
    description: "Departments, care teams & subscriptions",
    href: "/hospital/onboarding",
    icon: Building2,
  },
] as const;

/**
 * Refined Editorial Public Navigation Bar (Impeccable Audit + Polish):
 * - Scroll-aware hairline border & backdrop blur without visual clutter.
 * - Calm 3-item top-level navigation with grouped "For Providers" menu.
 * - Clear CTA hierarchy: quiet "Sign in" link + single botanical primary CTA.
 * - Accessible Escape & click-outside dismissal on both dropdown and mobile sheet.
 */
export function PublicNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [providersOpen, setProvidersOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [session, setSession] = React.useState<PublicSessionState | null>(null);
  const [signingOut, setSigningOut] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuItemRefs = React.useRef<Array<HTMLAnchorElement | null>>([]);

  const refreshSession = React.useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as PublicSessionState;
      setSession(data);
    } catch {
      // Non-fatal: keep public actions visible
    }
  }, []);

  React.useEffect(() => {
    void refreshSession();

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void refreshSession();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [refreshSession]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await clearAllOfflineHealthData();
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
      setSession({ authenticated: false });
      setMobileOpen(false);
    } finally {
      setSigningOut(false);
    }
  }

  function resolveProviderHref(defaultHref: string): string {
    if (!session?.authenticated || !session.accessibleWorkspaces) {
      return defaultHref;
    }
    if (
      defaultHref === "/doctor/onboarding" &&
      session.accessibleWorkspaces.includes("professional")
    ) {
      return "/doctor";
    }
    if (
      defaultHref === "/hospital/onboarding" &&
      session.accessibleWorkspaces.includes("hospital")
    ) {
      return "/hospital";
    }
    return defaultHref;
  }

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProvidersOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setProvidersOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  React.useEffect(() => {
    setMobileOpen(false);
    setProvidersOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 transition-[background-color,border-color,box-shadow] duration-200 ease-out",
        scrolled
          ? "border-b border-slate-200/80 bg-white/92 shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-md"
          : "border-b border-transparent bg-white/80 backdrop-blur-xs"
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <BrandLogo href="/" size="sm" />

        {/* Desktop 3-Item Primary Navigation */}
        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Primary navigation"
        >
          {PRIMARY_LINKS.map((link) => {
            const isActive =
              link.href === "/discover" && pathname === "/discover";
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-150",
                  isActive
                    ? "text-[#1D4E38]"
                    : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-950"
                )}
              >
                {link.label}
                {isActive && (
                  <span
                    className="absolute inset-x-3.5 -bottom-[13px] h-0.5 rounded-full bg-[#2E6B4E]"
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}

          {/* Grouped "For Providers" Menu — Impeccable craft */}
          <div ref={dropdownRef} className="relative">
            <button
              ref={triggerRef}
              type="button"
              onClick={() => setProvidersOpen((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setProvidersOpen(true);
                  requestAnimationFrame(() => menuItemRefs.current[0]?.focus());
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setProvidersOpen(true);
                  requestAnimationFrame(() =>
                    menuItemRefs.current[PROVIDER_LINKS.length - 1]?.focus()
                  );
                }
              }}
              aria-expanded={providersOpen}
              aria-haspopup="menu"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E] focus-visible:ring-offset-1 cursor-pointer",
                providersOpen
                  ? "border-[#C6DFD2] bg-[#EAF3EE]/70 text-[#1D4E38] shadow-[0_0_0_3px_rgba(46,107,78,0.08)]"
                  : "border-transparent text-slate-600 hover:bg-slate-100/80 hover:text-slate-950"
              )}
            >
              <span>For Providers</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-200 ease-out",
                  providersOpen
                    ? "rotate-180 text-[#2E6B4E]"
                    : "text-slate-400"
                )}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {providersOpen && (
                <motion.div
                  role="menu"
                  aria-label="Care provider portals"
                  initial={{ opacity: 0, y: -4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                  className="absolute left-0 mt-2 w-80 origin-top rounded-2xl border border-slate-200/95 bg-white p-1.5 shadow-[0_16px_36px_-10px_rgba(15,23,42,0.14),0_4px_12px_-4px_rgba(15,23,42,0.06)] ring-1 ring-slate-950/[0.03]"
                >
                  <p className="px-3 pb-1.5 pt-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    Care Provider Portals
                  </p>
                  <div className="space-y-0.5">
                    {PROVIDER_LINKS.map((item, idx) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          ref={(el) => {
                            menuItemRefs.current[idx] = el;
                          }}
                          href={resolveProviderHref(item.href)}
                          role="menuitem"
                          onClick={() => setProvidersOpen(false)}
                          onKeyDown={(e) => {
                            if (e.key === "ArrowDown") {
                              e.preventDefault();
                              menuItemRefs.current[
                                (idx + 1) % PROVIDER_LINKS.length
                              ]?.focus();
                            } else if (e.key === "ArrowUp") {
                              e.preventDefault();
                              menuItemRefs.current[
                                (idx - 1 + PROVIDER_LINKS.length) %
                                  PROVIDER_LINKS.length
                              ]?.focus();
                            } else if (e.key === "Escape") {
                              setProvidersOpen(false);
                              triggerRef.current?.focus();
                            }
                          }}
                          className="group flex items-start gap-3 rounded-xl p-2.5 transition-colors duration-150 hover:bg-[#FAFBF9] focus-visible:bg-[#EAF3EE]/60 focus-visible:outline-none"
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3EE] text-[#1D4E38] transition-colors duration-150 group-hover:bg-[#2E6B4E] group-hover:text-white">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold text-slate-900 group-hover:text-[#1D4E38]">
                              {item.label}
                            </span>
                            <span className="block text-xs leading-snug text-slate-500">
                              {item.description}
                            </span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

        {/* Desktop Actions — Session-Aware Visual Hierarchy */}
        <div className="hidden items-center gap-3 md:flex">
          {session?.authenticated ? (
            <>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                disabled={signingOut}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-slate-600 transition-colors duration-150 hover:bg-slate-100/80 hover:text-slate-950 cursor-pointer disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{signingOut ? "Signing out..." : "Sign out"}</span>
              </button>
              <Link
                href={session.homeRoute || "/patient"}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#2E6B4E] px-4 text-sm font-medium text-white shadow-xs transition-[background-color,transform] duration-150 ease-out hover:bg-[#24553E] active:scale-[0.98]"
              >
                <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open Dashboard</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors duration-150 hover:text-slate-950"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#2E6B4E] px-4 text-sm font-medium text-white shadow-xs transition-[background-color,transform] duration-150 ease-out hover:bg-[#24553E] active:scale-[0.98]"
              >
                Get Started
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger (44px touch target) */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200/90 bg-white text-slate-700 transition-colors duration-150 hover:bg-slate-50 md:hidden cursor-pointer"
          aria-expanded={mobileOpen}
          aria-controls="mobile-public-nav"
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile Navigation Sheet with Backdrop Dismiss */}
      {mobileOpen && (
        <div className="fixed inset-x-0 top-16 bottom-0 z-50 md:hidden">
          <div
            className="fixed inset-x-0 top-16 bottom-0 bg-slate-950/30 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <nav
            id="mobile-public-nav"
            aria-label="Mobile navigation"
            className="relative border-b border-slate-200 bg-white px-4 pb-6 pt-3 shadow-xl"
          >
            <div className="space-y-1">
              {PRIMARY_LINKS.map((link) => {
                const isActive =
                  link.href === "/discover" && pathname === "/discover";
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-[#EAF3EE] text-[#1D4E38]"
                        : "text-slate-800 hover:bg-slate-50"
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>

            <div className="mt-4 border-t border-slate-100 pt-4">
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                For Healthcare Providers
              </p>
              <div className="space-y-1">
                {PROVIDER_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={resolveProviderHref(item.href)}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
                    >
                      <Icon
                        className="h-4 w-4 text-[#2E6B4E]"
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4">
              {session?.authenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    disabled={signingOut}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    {signingOut ? "Signing out..." : "Sign out"}
                  </button>
                  <Link
                    href={session.homeRoute || "/patient"}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[#2E6B4E] text-sm font-medium text-white hover:bg-[#24553E]"
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    Dashboard
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-11 items-center justify-center rounded-lg bg-[#2E6B4E] text-sm font-medium text-white hover:bg-[#24553E]"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
