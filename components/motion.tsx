"use client";

import * as React from "react";
import {
  animate,
  motion,
  MotionConfig,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type HTMLMotionProps,
  type Variants,
} from "motion/react";

import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const ONCE = { once: true, margin: "0px 0px -12% 0px" };

/** Honours the visitor's reduced-motion setting for every animation below. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Fades and lifts its content in the first time it scrolls into view. */
export function Reveal({ y = 28, delay = 0, className, children, ...rest }: HTMLMotionProps<"div"> & { y?: number; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={ONCE}
      transition={{ duration: 0.9, delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

const list: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } } };
const entry: Variants = {
  hidden: { opacity: 0, y: 36, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.8, ease: EASE } },
};

/** A list whose items arrive one after another when it scrolls into view. */
export function Stagger({ className, children, ...rest }: HTMLMotionProps<"ul">) {
  return (
    <motion.ul variants={list} initial="hidden" whileInView="show" viewport={ONCE} className={className} {...rest}>
      {children}
    </motion.ul>
  );
}

export function StaggerItem({ className, children, ...rest }: HTMLMotionProps<"li">) {
  return (
    <motion.li variants={entry} className={className} {...rest}>
      {children}
    </motion.li>
  );
}

/** Hangs its content from the top edge and lets it swing to rest when it scrolls into view. */
export function SwingIn({ from = 16, delay = 0, className, children }: { from?: number; delay?: number; className?: string; children: React.ReactNode }) {
  return (
    <motion.div
      className={cn("origin-top", className)}
      initial={{ rotate: from, opacity: 0 }}
      whileInView={{ rotate: 0, opacity: 1 }}
      viewport={ONCE}
      transition={{
        rotate: { type: "spring", stiffness: 55, damping: 4.5, mass: 0.9, delay },
        opacity: { duration: 0.5, delay },
      }}
    >
      {children}
    </motion.div>
  );
}

/** Drifts its content against the scroll by up to `offset` pixels. */
export function Parallax({ offset = 60, className, children }: { offset?: number; className?: string; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  return (
    <motion.div ref={ref} style={{ y: reduced ? 0 : y }} className={className}>
      {children}
    </motion.div>
  );
}

/** Splits a heading into words that rise out of a mask one after another. */
export function SplitText({ text, delay = 0, className }: { text: string; delay?: number; className?: string }) {
  const words = text.split(" ");
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, i) => (
          <React.Fragment key={`${word}-${i}`}>
            <span className="inline-block overflow-hidden pb-[0.14em] align-bottom">
              <motion.span
                className="inline-block"
                initial={{ y: "110%", rotate: 4 }}
                animate={{ y: 0, rotate: 0 }}
                transition={{ duration: 1, delay: delay + i * 0.08, ease: EASE }}
              >
                {word}
              </motion.span>
            </span>
            {i < words.length - 1 && " "}
          </React.Fragment>
        ))}
      </span>
    </span>
  );
}

/** Counts up from zero the first time it scrolls into view. */
export function CountUp({ to, suffix = "", duration = 1.8 }: { to: number; suffix?: string; duration?: number }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const value = useMotionValue(0);
  const text = useTransform(value, (v) => `${Math.round(v)}${suffix}`);

  React.useEffect(() => {
    if (!inView) return;
    const controls = animate(value, to, { duration, ease: EASE });
    return () => controls.stop();
  }, [inView, to, duration, value]);

  return <motion.span ref={ref}>{text}</motion.span>;
}

/** A hairline across the top of the window that fills as the page scrolls. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  return <motion.div aria-hidden="true" style={{ scaleX }} className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-foreground" />;
}
