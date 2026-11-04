"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";

/** A sticky section whose row of cards slides sideways while the page scrolls down. */
export function HorizontalRail({ eyebrow, title, href, children }: { eyebrow: string; title: string; href: string; children: React.ReactNode }) {
  const section = React.useRef<HTMLElement>(null);
  const track = React.useRef<HTMLDivElement>(null);
  const [distance, setDistance] = React.useState(0);
  const reduced = useReducedMotion();

  React.useEffect(() => {
    const measure = () => {
      const row = track.current;
      if (row) setDistance(Math.max(0, row.scrollWidth - window.innerWidth));
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (track.current) observer.observe(track.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  const heading = (
    <div className="mx-auto flex w-full max-w-7xl items-end justify-between gap-6 px-4 sm:px-6">
      <div>
        <p className="text-xs font-semibold tracking-[0.3em] text-muted-foreground uppercase">{eyebrow}</p>
        <h2 className="mt-2 font-display text-5xl font-extrabold tracking-tight uppercase italic md:text-7xl">{title}</h2>
      </div>
      <div className="hidden w-56 md:block">
        <div className="h-1 overflow-hidden bg-foreground/10">
          <motion.div className="h-full origin-left bg-foreground" style={{ scaleX: reduced ? 1 : bar }} />
        </div>
        <Link href={href} className="mt-3 block text-right text-xs font-bold tracking-widest uppercase underline-offset-4 hover:underline">
          View all →
        </Link>
      </div>
    </div>
  );

  if (reduced) {
    return (
      <section className="bg-[#f3f4f5] py-16">
        {heading}
        <div className="mt-8 flex gap-5 overflow-x-auto px-4 pb-4 sm:px-6">{children}</div>
      </section>
    );
  }

  return (
    <section ref={section} className="relative bg-[#f3f4f5]" style={{ height: `calc(100vh + ${distance}px)` }}>
      <div className="sticky top-0 flex h-screen flex-col justify-center gap-10 overflow-hidden">
        {heading}
        <motion.div ref={track} style={{ x }} className="flex w-max gap-5 px-4 sm:px-6">
          {children}
        </motion.div>
      </div>
    </section>
  );
}
