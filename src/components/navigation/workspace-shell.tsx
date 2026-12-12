"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Activity,
  Baby,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ClipboardList,
  FileHeart,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Microscope,
  Network,
  Package,
  Pill,
  Settings,
  ShieldCheck,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import {
  WORKSPACE_CONFIGS,
  WORKSPACE_LIST,
  type WorkspaceNavItem,
} from "@/config/workspaces";
import type { AuthenticatedActor, WorkspaceId } from "@/types/domain";
import { BrandLogo } from "@/components/shared/brand-logo";
import { AuthSessionSync } from "@/components/shared/auth-session-sync";
import { RealtimeSyncStatus } from "@/components/shared/realtime-sync-provider";
import {
  AnimatedMobileDrawer,
  AnimatedPopover,
  DashboardMotionProvider,
  DashboardPageTransition,
  EASE_OUT_STRONG,
} from "@/components/motion/dashboard-motion";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { clearAllOfflineHealthData } from "@/lib/sync/offline-sync";
import { getAccessibleWorkspaces } from "@/lib/security/rbac";
import { cn } from "@/lib/utilities/format";

const ICON_MAP: Record<
  WorkspaceNavItem["icon"],
  React.ComponentType<{ className?: string }>
> = {
  "layout-dashboard": LayoutDashboard,
  "file-heart": FileHeart,
  "file-text": FileText,
  calendar: Calendar,
  pill: Pill,
  users: Users,
  baby: Baby,
  "building-2": Building2,
  "shield-check": ShieldCheck,
  stethoscope: Stethoscope,
  "clipboard-list": ClipboardList,
  "flask-conical": FlaskConical,
  microscope: Microscope,
  package: Package,
  activity: Activity,
  network: Network,
  settings: Settings,
  bell: Bell,
  "book-open": BookOpen,
};

interface WorkspaceShellProps {
  workspaceId: WorkspaceId;
  actor: AuthenticatedActor;
  children: React.ReactNode;
}

/**
 * Unified Dashboard Shell upgraded with Emil Kowalski (emilkowalski/skills) motion:
 * - MotionConfig reducedMotion="user" across all dashboard feature pages.
 * - Gliding `layoutId` active navigation indicator (200ms strong ease-out).
 * - Vaul-inspired mobile drawer physics & origin-top workspace switcher popover.
 * - Crisp 190ms route entrance transition on every feature page.
 * - Strictly scoped workspace switcher per Revision 1.1 RBAC.
 */
export function WorkspaceShell({
  workspaceId,
  actor,
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [switcherOpen, setSwitcherOpen] = React.useState(false);
  const switcherRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSwitcherOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        switcherRef.current &&
        !switcherRef.current.contains(e.target as Node)
      ) {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  async function handleSignOut() {
    await clearAllOfflineHealthData();
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  }

  const config = WORKSPACE_CONFIGS[workspaceId];
  const accessibleWorkspaceIds = React.useMemo(
    () => getAccessibleWorkspaces(actor.roles),
    [actor.roles]
  );
  const accessibleWorkspaces = React.useMemo(
    () => WORKSPACE_LIST.filter((ws) => accessibleWorkspaceIds.includes(ws.id)),
    [accessibleWorkspaceIds]
  );
  const canSwitchWorkspaces = accessibleWorkspaces.length > 1;

  const renderNav = (mode: "desktop" | "mobile", onNavigate?: () => void) => (
    <nav
      className="flex-1 space-y-0.5 px-3 py-3"
      aria-label={`${config.name} navigation`}
    >
      {config.navItems.map((item) => {
        const Icon = ICON_MAP[item.icon];
        const isActive =
          item.href === config.basePath
            ? pathname === item.href
            : pathname === item.href ||
              (item.href !== "/discover" &&
                !item.href.includes("#") &&
                pathname.startsWith(item.href));

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E]",
              isActive
                ? "text-[#1D4E38]"
                : "text-slate-600 hover:bg-white/70 hover:text-slate-950"
            )}
          >
            {isActive && (
              <motion.span
                layoutId={`workspace-nav-active-${mode}`}
                transition={{ duration: 0.2, ease: EASE_OUT_STRONG }}
                className="absolute inset-0 rounded-lg bg-white shadow-2xs ring-1 ring-slate-200/90"
                aria-hidden="true"
              />
            )}
            <Icon
              className={cn(
                "relative z-10 h-4 w-4 shrink-0 transition-colors duration-150",
                isActive ? "text-[#2E6B4E]" : "text-slate-400"
              )}
              aria-hidden="true"
            />
            <span className="relative z-10 truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  // Full-bleed conversational Health Intelligence workspace manages its own
  // collapsible sidebar on /patient/ai-companion to avoid duplicate sidebars.
  if (workspaceId === "patient" && pathname === "/patient/ai-companion") {
    return (
      <DashboardMotionProvider>
        <AuthSessionSync />
        <RealtimeSyncStatus />
        {children}
      </DashboardMotionProvider>
    );
  }

  return (
    <DashboardMotionProvider>
      <div className="min-h-dvh bg-[#FAFBF9] lg:flex">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#2E6B4E] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>

        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200/80 bg-[#F4F6F3]">
          <div className="flex h-14 items-center justify-between border-b border-slate-200/70 px-5">
            <BrandLogo href="/" size="sm" />
          </div>

          {/* Account Space Switcher — strictly scoped to actor's authorised roles */}
          <div className="border-b border-slate-200/70 p-3">
            {canSwitchWorkspaces ? (
              <div ref={switcherRef} className="relative">
                <button
                  type="button"
                  onClick={() => setSwitcherOpen((prev) => !prev)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2.5 rounded-xl border bg-white px-3 py-2.5 text-left text-xs transition-[border-color,background-color,box-shadow,transform] duration-150 ease-out active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E] focus-visible:ring-offset-1 cursor-pointer",
                    switcherOpen
                      ? "border-[#2E6B4E] shadow-[0_0_0_3px_rgba(46,107,78,0.08)]"
                      : "border-slate-200/90 hover:border-slate-300 hover:bg-[#FAFBF9]/60"
                  )}
                  aria-expanded={switcherOpen}
                  aria-haspopup="menu"
                  aria-label="Switch care view"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-950 truncate">
                      {config.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                      {config.accentLabel}
                    </p>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ease-out",
                      switcherOpen && "rotate-180 text-[#2E6B4E]"
                    )}
                    aria-hidden="true"
                  />
                </button>

                <AnimatedPopover
                  open={switcherOpen}
                  className="absolute left-0 right-0 z-30 mt-1.5 rounded-xl border border-slate-200/95 bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14),0_4px_12px_-4px_rgba(15,23,42,0.06)] ring-1 ring-slate-950/[0.03]"
                >
                  <div role="menu" aria-label="Authorised care views" className="space-y-0.5">
                    <p className="px-2.5 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                      Switch View
                    </p>
                    {accessibleWorkspaces.map((ws) => {
                      const isCurrent = ws.id === workspaceId;
                      return (
                        <Link
                          key={ws.id}
                          href={ws.basePath}
                          role="menuitem"
                          onClick={() => setSwitcherOpen(false)}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors duration-100",
                            isCurrent
                              ? "bg-[#EAF3EE]/85 font-semibold text-[#1D4E38]"
                              : "text-slate-700 hover:bg-slate-100/80 hover:text-slate-950"
                          )}
                        >
                          <span className="truncate">{ws.name}</span>
                          {isCurrent ? (
                            <Check
                              className="h-3.5 w-3.5 shrink-0 text-[#2E6B4E]"
                              aria-hidden="true"
                            />
                          ) : (
                            <span className="text-[10px] font-medium text-slate-400">
                              {ws.shortName}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </AnimatedPopover>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200/80 bg-[#FAFBF9] px-3 py-2">
                <p className="font-semibold text-xs text-slate-900 truncate">
                  {config.name}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {config.accentLabel}
                </p>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">{renderNav("desktop")}</div>

          {/* Account Footer */}
          <div className="border-t border-slate-100 p-3.5">
            <div className="flex items-center gap-2.5 rounded-lg px-2 py-1.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2E6B4E] text-xs font-semibold text-white">
                {actor.fullName
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-900">
                  {actor.fullName}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {actor.email}
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile & Tablet Animated Slide-Over Drawer */}
        <AnimatedMobileDrawer
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
        >
          <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
            <BrandLogo href="/" size="sm" />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 active:scale-[0.96] cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          {canSwitchWorkspaces && (
            <div className="border-b border-slate-100 p-3">
              <p className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Switch Authorised View
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {accessibleWorkspaces.map((ws) => (
                  <Link
                    key={ws.id}
                    href={ws.basePath}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "rounded-lg px-2.5 py-2 text-xs font-medium text-center border transition-colors duration-150",
                      ws.id === workspaceId
                        ? "border-[#2E6B4E]/30 bg-[#EAF3EE] text-[#1D4E38]"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {ws.shortName}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <div className="flex-1 overflow-y-auto">
            {renderNav("mobile", () => setMobileMenuOpen(false))}
          </div>
        </AnimatedMobileDrawer>

        {/* Main Content Area */}
        <div className="flex flex-1 flex-col lg:pl-64">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200/80 bg-[#FAFBF9]/90 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden">
                <BrandLogo href={config.basePath} size="sm" />
              </div>
              <div className="hidden min-w-0 items-center gap-2.5 lg:flex">
                <p className="truncate text-xs font-semibold uppercase tracking-[0.12em] text-[#2E6B4E]">
                  {config.shortName}
                </p>
                <span className="text-slate-300" aria-hidden="true">
                  /
                </span>
                <p className="truncate text-xs text-slate-500">
                  {config.tagline}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <AuthSessionSync />
              <RealtimeSyncStatus />
              {workspaceId === "patient" && (
                <Link
                  href="/patient/notifications"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-[background-color,transform] duration-150 hover:bg-slate-50 active:scale-[0.96]"
                  aria-label="View reminders and alerts"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-[background-color,transform] duration-150 hover:bg-slate-50 active:scale-[0.97] cursor-pointer"
                aria-label="Sign out and clear offline data"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </header>

          <main
            id="main-content"
            className="flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:py-7"
          >
            <div className="mx-auto max-w-6xl">
              <DashboardPageTransition routeKey={pathname}>
                {children}
              </DashboardPageTransition>
            </div>
          </main>
        </div>

        {/* Mobile Floating Pill Bottom Navigation Bar */}
        <div className="pointer-events-none fixed inset-x-0 bottom-[max(0.875rem,env(safe-area-inset-bottom))] z-40 flex justify-center px-3 lg:hidden">
          <nav
            aria-label={`${config.name} mobile navigation`}
            className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-1 rounded-full border border-slate-200/90 bg-white/95 p-1.5 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.18),0_4px_12px_-4px_rgba(15,23,42,0.08)] ring-1 ring-slate-950/[0.04] backdrop-blur-xl"
          >
            {config.navItems.slice(0, 4).map((item) => {
              const Icon = ICON_MAP[item.icon];
              const isActive =
                item.href === config.basePath
                  ? pathname === item.href
                  : pathname === item.href ||
                    (item.href !== "/discover" &&
                      !item.href.includes("#") &&
                      pathname.startsWith(item.href));

              const shortLabel =
                item.label === "Health Records"
                  ? "Records"
                  : item.label === "Health Guide"
                    ? "Guide"
                    : item.label === "Report Reader"
                      ? "Reports"
                      : item.label === "Appointments"
                        ? "Visits"
                        : item.label.split(" ")[0];

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 text-[10px] font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E]",
                    isActive
                      ? "bg-[#2E6B4E] text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-950"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-white" : "text-slate-500"
                    )}
                    aria-hidden="true"
                  />
                  <span className="truncate">{shortLabel}</span>
                </Link>
              );
            })}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open all menu items"
              aria-expanded={mobileMenuOpen}
              className="flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 text-[10px] font-semibold text-slate-600 transition-colors duration-150 hover:bg-slate-100/80 hover:text-slate-950 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E6B4E] cursor-pointer"
            >
              <Menu className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <span>More</span>
            </button>
          </nav>
        </div>
      </div>
    </DashboardMotionProvider>
  );
}
