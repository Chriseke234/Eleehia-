"use client";

import * as React from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";

/**
 * Emil Kowalski (emilkowalski/skills) Product Motion Primitives for Eleehia Dashboards.
 *
 * Principles enforced:
 * 1. Compositor-only properties (`transform`, `opacity`) — zero layout thrashing.
 * 2. Crisp strong ease-out (`cubic-bezier(0.23, 1, 0.32, 1)`) — no bouncy overshoot
 *    in clinical workflows.
 * 3. Vaul drawer curve (`cubic-bezier(0.32, 0.72, 0, 1)`) for mobile slide-over sheets.
 * 4. Interruptible, fast durations (150ms–240ms) with full `reducedMotion="user"` support.
 */

export const EASE_OUT_STRONG = [0.23, 1, 0.32, 1] as const;
export const EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

export function DashboardMotionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/**
 * Subtle, fast route transition for every dashboard feature page.
 * Keeps navigation feeling immediate (190ms) while removing harsh visual jumps.
 */
export function DashboardPageTransition({
  routeKey,
  children,
}: {
  routeKey: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.19, ease: EASE_OUT_STRONG }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered section reveal for dashboard metric headers and feature panels.
 */
export function DashboardSection({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.22,
        delay: Math.min(delay, 0.18),
        ease: EASE_OUT_STRONG,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Smooth origin-top popover menu for workspace switchers & action menus.
 */
export function AnimatedPopover({
  open,
  children,
  className,
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: -2 }}
          transition={{ duration: 0.16, ease: EASE_OUT_STRONG }}
          style={{ transformOrigin: "top center" }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Vaul-inspired mobile drawer with backdrop fade and smooth deceleration curve.
 */
export function AnimatedMobileDrawer({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT_STRONG }}
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.24, ease: EASE_DRAWER }}
            className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl pb-[env(safe-area-inset-bottom)]"
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
