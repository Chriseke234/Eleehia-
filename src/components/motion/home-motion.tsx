"use client";

import * as React from "react";
import { motion, MotionConfig, useInView } from "motion/react";

/**
 * Emil Kowalski (emilkowalski/skills) Motion Curves & Primitives
 * - Strong custom ease-out [0.23, 1, 0.32, 1] for all entrances & micro-interactions.
 * - Strictly GPU-composited properties (transform, opacity) only.
 * - Never uses ease-in for UI entries; respects prefers-reduced-motion automatically.
 */

export const EASE_OUT_STRONG: [number, number, number, number] = [
  0.23, 1, 0.32, 1,
];

export function HomepageMotionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/**
 * Hero entrance wrapper with crisp ease-out stagger.
 */
export function HeroReveal({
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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.34,
        delay,
        ease: EASE_OUT_STRONG,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Hero bento card entrance with instantaneous ease-out hover lift (no hover delay).
 */
export function BentoCardMotion({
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
      initial={{ opacity: 0, y: 14, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{
        y: -3,
        transition: { duration: 0.18, ease: EASE_OUT_STRONG },
      }}
      transition={{
        duration: 0.38,
        delay,
        ease: EASE_OUT_STRONG,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Gentle resting pulse ring for the 72 bpm vitals card (opacity + scale only).
 */
export function RestingPulseRing({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative mx-auto my-2 flex h-20 w-20 items-center justify-center">
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 rounded-full border border-[#2E6B4E]/35"
        animate={{ scale: [1, 1.18, 1], opacity: [0.55, 0, 0.55] }}
        transition={{
          duration: 2.6,
          repeat: Infinity,
          ease: EASE_OUT_STRONG,
        }}
      />
      <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full border border-dashed border-slate-700/35 bg-white/60">
        {children}
      </div>
    </div>
  );
}

/**
 * Smooth tabular-nums counter for the Care Readiness score on the right bento card.
 */
export function AnimatedHealthScore({ target = 96 }: { target?: number }) {
  const ref = React.useRef<HTMLParagraphElement>(null);
  const inView = useInView(ref, { once: true });
  const [value, setValue] = React.useState(target - 14);

  React.useEffect(() => {
    if (!inView) return;
    let frame = 0;
    const start = target - 14;
    const durationMs = 650;
    const startedAt = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / durationMs);
      // Cubic ease-out matching Emil's deceleration feel
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(start + (target - start) * eased));
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [inView, target]);

  return (
    <p
      ref={ref}
      className="tabular-nums text-5xl font-normal tracking-tight text-white"
    >
      {value}
    </p>
  );
}

/**
 * Scroll-triggered section reveal (plays once, never re-triggers annoyingly).
 */
export function ScrollReveal({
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
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.46,
        delay,
        ease: EASE_OUT_STRONG,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
