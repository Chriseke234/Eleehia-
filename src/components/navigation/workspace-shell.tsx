"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Baby,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  ChevronDown,
  ClipboardList,
  FileHeart,
  FileText,
  FlaskConical,
  LayoutDashboard,
  Menu,
  Microscope,
  Network,
  Package,
  Pill,
  Settings,
  ShieldCheck,
  Sparkles,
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
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utilities/format";

const ICON_MAP: Record<WorkspaceNavItem["icon"], React.ComponentType<{ className?: string }>> = {
  "layout-dashboard": LayoutDashboard,
  "file-heart": FileHeart,
  sparkles: Sparkles,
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
 * Single Unified Responsive Workspace Shell shared across all 6 Eleehia workspaces.
 * Prevents layout duplication while giving each role its own navigation,
 * context badge, and seamless multi-role workspace switcher.
 */
export function WorkspaceShell({
  workspaceId,
  actor,
  children,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [switcherOpen, setSwitcherOpen] = React.useState(false);

  const config = WORKSPACE_CONFIGS[workspaceId];

  const renderNav = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label={`${config.name} navigation`}>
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
            className={cn(
              "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/70"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            )}
          >
            <span className="flex items-center gap-3">
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive ? "text-emerald-600" : "text-slate-400"
                )}
              />
              <span>{item.label}</span>
            </span>
            {item.badge && (
              <Badge variant="ai" className="px-2 py-0 text-[10px]">
                {item.badge}
              </Badge>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F9FAF8] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200/90 bg-white">
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
          <BrandLogo href="/" size="sm" />
          <Badge variant="default" className="text-[11px]">
            {config.shortName}
          </Badge>
        </div>

        {/* Multi-Role Workspace Switcher */}
        <div className="border-b border-slate-100 p-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setSwitcherOpen((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-left text-xs transition hover:bg-slate-100 cursor-pointer"
              aria-expanded={switcherOpen}
            >
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 truncate">
                  {config.name}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  Switch role workspace
                </p>
              </div>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
            </button>

            {switcherOpen && (
              <div className="absolute left-0 right-0 z-30 mt-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                {WORKSPACE_LIST.map((ws) => (
                  <Link
                    key={ws.id}
                    href={ws.basePath}
                    onClick={() => setSwitcherOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition",
                      ws.id === workspaceId
                        ? "bg-emerald-50 font-semibold text-emerald-800"
                        : "text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    <span>{ws.name}</span>
                    <span className="text-[10px] text-slate-400">
                      {ws.shortName}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">{renderNav()}</div>

        {/* Actor Footer */}
        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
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

      {/* Mobile & Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
              <BrandLogo href="/" size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="border-b border-slate-100 p-3">
              <p className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Workspaces
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {WORKSPACE_LIST.map((ws) => (
                  <Link
                    key={ws.id}
                    href={ws.basePath}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "rounded-lg px-2.5 py-1.5 text-xs font-medium text-center border",
                      ws.id === workspaceId
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {ws.shortName}
                  </Link>
                ))}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderNav(() => setMobileMenuOpen(false))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col lg:pl-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                {config.name}
              </p>
              <p className="hidden truncate text-xs text-slate-500 sm:block">
                {config.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {actor.isDemoSession && (
              <Badge variant="warning" className="hidden sm:inline-flex">
                Synthetic Preview Mode
              </Badge>
            )}
            <Link
              href="/patient/notifications"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Notifications and security alerts"
            >
              <Bell className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Account
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
