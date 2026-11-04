"use client";

import * as React from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";

import { cn } from "@/lib/utils";

/** Tilts its content in 3D towards the pointer, with a moving glare. */
export function Tilt({ max = 10, glare = true, className, children }: { max?: number; glare?: boolean; className?: string; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const spring = { stiffness: 180, damping: 18, mass: 0.6 };
  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), spring);
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), spring);
  const gx = useTransform(px, (v) => `${v * 100}%`);
  const gy = useTransform(py, (v) => `${v * 100}%`);
  const background = useMotionTemplate`radial-gradient(circle at ${gx} ${gy}, rgb(255 255 255 / 0.45), transparent 55%)`;
  const [hover, setHover] = React.useState(false);

  return (
    <motion.div
      className={cn("relative [transform-style:preserve-3d]", className)}
      style={reduced ? undefined : { rotateX, rotateY, transformPerspective: 900 }}
      onPointerMove={(event) => {
        if (event.pointerType !== "mouse") return;
        const box = event.currentTarget.getBoundingClientRect();
        px.set((event.clientX - box.left) / box.width);
        py.set((event.clientY - box.top) / box.height);
      }}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => {
        setHover(false);
        px.set(0.5);
        py.set(0.5);
      }}
    >
      {children}
      {glare && !reduced && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 mix-blend-soft-light transition-opacity duration-300"
          style={{ background, opacity: hover ? 1 : 0 }}
        />
      )}
    </motion.div>
  );
}
