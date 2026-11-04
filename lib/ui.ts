/** Solid call-to-action: a black block whose offset outline slides into place on hover. */
export const ctaClass =
  "group relative inline-flex h-12 items-center justify-center gap-3 bg-foreground px-6 font-display text-sm font-bold tracking-widest text-background uppercase transition-transform active:translate-y-px after:pointer-events-none after:absolute after:inset-0 after:translate-x-1 after:translate-y-1 after:border after:border-foreground after:transition-transform after:duration-300 hover:after:translate-x-0 hover:after:translate-y-0";

/** Outline call-to-action for light backgrounds. */
export const ctaOutlineClass =
  "group relative inline-flex h-12 items-center justify-center gap-3 border-2 border-foreground px-6 font-display text-sm font-bold tracking-widest uppercase transition-colors hover:bg-foreground hover:text-background";

export const EASE = [0.22, 1, 0.36, 1] as const;
