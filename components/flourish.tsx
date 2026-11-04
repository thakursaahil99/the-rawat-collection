"use client";

import * as React from "react";
import { ArrowUp } from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "motion/react";

import { site } from "@/lib/products";
import { EASE } from "@/lib/ui";

/**
 * A brand curtain on the first visit of a session. An inline script in the layout marks
 * returning visits before paint, so the curtain never flashes for them.
 */
export function Intro() {
  const [show, setShow] = React.useState(true);
  React.useEffect(() => {
    if (document.documentElement.dataset.intro === "seen") {
      const frame = requestAnimationFrame(() => setShow(false));
      return () => cancelAnimationFrame(frame);
    }
    try {
      sessionStorage.setItem("trc-intro", "1");
    } catch {}
    const timer = window.setTimeout(() => setShow(false), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          aria-hidden="true"
          className="intro-curtain fixed inset-0 z-[200] flex items-center justify-center bg-foreground text-background"
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: 0.8, ease: EASE }}
          onClick={() => setShow(false)}
        >
          <div className="overflow-hidden text-center">
            <motion.p initial={{ y: "120%" }} animate={{ y: 0 }} transition={{ duration: 0.7, ease: EASE }} className="font-display text-xs font-semibold tracking-[0.6em] uppercase">
              The
            </motion.p>
            <motion.p
              initial={{ y: "110%", skewX: -12 }}
              animate={{ y: 0, skewX: 0 }}
              transition={{ duration: 0.8, delay: 0.1, ease: EASE }}
              className="font-display text-7xl leading-none font-extrabold tracking-tight uppercase italic md:text-9xl"
            >
              {site.short}
            </motion.p>
            <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1, delay: 0.3, ease: EASE }} className="mx-auto mt-3 h-[3px] w-full origin-left bg-background" />
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="mt-3 font-display text-xs font-semibold tracking-[0.5em] uppercase">
              Collection
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Floating back-to-top button whose ring fills with scroll progress. */
export function BackToTop() {
  const { scrollY, scrollYProgress } = useScroll();
  const [visible, setVisible] = React.useState(false);
  const ring = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  const reduced = useReducedMotion();
  useMotionValueEvent(scrollY, "change", (y) => setVisible(y > 700));

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          aria-label="Back to top"
          initial={{ opacity: 0, scale: 0.6, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.6, y: 20 }}
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })}
          className="fixed right-4 bottom-20 z-30 grid size-12 place-items-center rounded-full bg-background shadow-[0_10px_30px_rgb(0_0_0/0.18)] lg:bottom-6"
        >
          <svg viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
            <circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="3" />
            <motion.circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="3" style={{ pathLength: ring }} />
          </svg>
          <ArrowUp className="size-4" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/** Pulls its content a little towards the pointer, like a magnet. */
export function Magnetic({ strength = 0.3, children }: { strength?: number; children: React.ReactNode }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 15, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 15, mass: 0.4 });
  const reduced = useReducedMotion();
  return (
    <motion.span
      className="inline-block"
      style={reduced ? undefined : { x: sx, y: sy }}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const box = event.currentTarget.getBoundingClientRect();
        x.set((event.clientX - box.left - box.width / 2) * strength);
        y.set((event.clientY - box.top - box.height / 2) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.span>
  );
}
