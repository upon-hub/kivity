import React, { useRef } from 'react';
import { motion, useInView, useReducedMotion, Variants } from 'framer-motion';

// ─── Duration Presets ───────────────────────────────────────────────────────

export const durations = {
  fast: 0.2,
  normal: 0.4,
  slow: 0.6,
} as const;

// ─── Easing Presets ─────────────────────────────────────────────────────────

export const easings = {
  easeOut: [0.0, 0.0, 0.2, 1] as const,
  easeInOut: [0.4, 0.0, 0.2, 1] as const,
};

// ─── Reusable Variant Objects ───────────────────────────────────────────────

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: durations.normal, ease: easings.easeOut },
  },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: durations.normal },
  },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: durations.fast, ease: easings.easeOut },
  },
};

export const slideInLeft: Variants = {
  hidden: { opacity: 0, x: -30 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: durations.normal, ease: easings.easeOut },
  },
};

export const slideInRight: Variants = {
  hidden: { opacity: 0, x: 30 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: durations.normal, ease: easings.easeOut },
  },
};

// ─── Stagger Container Factory ──────────────────────────────────────────────

export const staggerContainer = (staggerDelay = 0.06): Variants => ({
  hidden: {},
  visible: {
    transition: { staggerChildren: staggerDelay },
  },
});

// ─── MotionSection — Scroll-triggered reveal wrapper ────────────────────────

interface MotionSectionProps {
  children: React.ReactNode;
  variants?: Variants;
  className?: string;
  style?: React.CSSProperties;
  /** IntersectionObserver amount threshold (0-1). Default 0.2 */
  amount?: number;
}

export const MotionSection: React.FC<MotionSectionProps> = ({
  children,
  variants = fadeUp,
  className,
  style,
  amount = 0.2,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount });
  const prefersReducedMotion = useReducedMotion();

  return React.createElement(
    motion.div,
    {
      ref,
      variants,
      initial: prefersReducedMotion ? 'visible' : 'hidden',
      animate: isInView ? 'visible' : 'hidden',
      className,
      style,
    },
    children,
  );
};

// Re-export framer-motion primitives used across components
export { motion, useInView, useReducedMotion };
export type { Variants };
