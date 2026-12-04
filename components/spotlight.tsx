"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Heart, Pause, Play, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { useCatalog } from "@/components/catalog-provider";
import { ProductImage } from "@/components/product-image";
import { findCategory, stockLeft } from "@/lib/catalog";
import { formatPrice, site, type Product } from "@/lib/products";
import { addToCart, flyToCart, setCartOpen, toggleWishlist, useWishlist } from "@/lib/store";
import { EASE } from "@/lib/ui";
import { cn } from "@/lib/utils";

const AUTOPLAY_MS = 5000;

// --- colour helpers: each colourway paints the whole page in its own shade ---
const hexToRgb = (hex: string) => {
  const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
};
const toHex = (rgb: readonly number[]) => `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("")}`;
const mixWith = (hex: string, target: number, amount: number) => toHex(hexToRgb(hex).map((c) => c + (target - c) * amount));
const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
function palette(swatch: string) {
  const light = luminance(swatch) > 0.45;
  return {
    a: light ? mixWith(swatch, 255, 0.15) : mixWith(swatch, 255, 0.12),
    b: light ? mixWith(swatch, 0, 0.32) : mixWith(swatch, 0, 0.55),
    ink: light ? "#1d2229" : "#fff8f2",
  };
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Five-ish colourways of one product standing on a slowly turning ring; the page melts into the front colour. */
export function Spotlight() {
  const catalog = useCatalog();
  const rings = React.useMemo<Ring[]>(() => {
    const { products } = catalog;
    return [
      ...catalog.products
        .filter((product) => product.colors.length >= 3)
        .map((product) => ({ key: product.slug, label: product.name, thumb: product, slots: product.colors.map((color) => ({ product, color })) })),
    ].filter((ring) => ring.slots.length >= 2);
  }, [catalog]);
  const [ringIndex, setRingIndex] = React.useState(0);
  const ring = rings[ringIndex] ?? rings[0];
  if (!ring) return null;
  return (
    <SpotlightStage
      key={ring.key}
      rings={rings}
      ringIndex={ringIndex}
      onRing={setRingIndex}
      categoryOf={(slug) => findCategory(catalog, slug)?.title ?? "New season"}
      freeOver={catalog.settings.freeShippingOver}
    />
  );
}

type Slot = { product: Product; color: Product["colors"][number] };
type Ring = { key: string; label: string; thumb?: Product; slots: Slot[] };

function SpotlightStage({
  rings,
  ringIndex,
  onRing,
  categoryOf,
  freeOver,
}: {
  rings: Ring[];
  ringIndex: number;
  onRing: (index: number) => void;
  categoryOf: (slug: string) => string;
  freeOver: number;
}) {
  const ring = rings[ringIndex]!;
  const slots = ring.slots;
  const count = slots.length;
  const step = 360 / count;
  const [idx, setIdx] = React.useState(0);
  const [pick, setPick] = React.useState<{ slug: string; size: string } | null>(null);
  const [playing, setPlaying] = React.useState(true);
  const [hovered, setHovered] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);
  const [reduced, setReduced] = React.useState(false);
  const [nudge, setNudge] = React.useState(0);
  const [added, setAdded] = React.useState(false);
  const orbit = React.useRef<HTMLDivElement>(null);
  const orbs = React.useRef<(HTMLDivElement | null)[]>([]);
  const pos = React.useRef(0);
  const anim = React.useRef(0);
  const idxRef = React.useRef(0);
  const drag = React.useRef<{ x: number; start: number; moved: boolean } | null>(null);
  const tilt = React.useRef({ x: 0, y: 0 });
  const wishlist = useWishlist();
  const slot = slots[idx] ?? slots[0]!;
  const { product, color } = slot;
  const size = pick?.slug === product.slug ? pick.size : null;
  const setSize = (value: string) => setPick({ slug: product.slug, size: value });
  const categoryTitle = categoryOf(product.category);
  const label = color.name;
  const saved = wishlist.includes(product.slug);
  const paint = palette(color.swatch);
  const autoplay = playing && !hovered && !hidden && !reduced;

  React.useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      media.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  /** Puts every colourway on the ring for the current (possibly fractional) ring position. */
  const place = React.useCallback(() => {
    const box = orbit.current;
    if (!box) return;
    const w = box.clientWidth;
    const h = box.clientHeight;
    const radius = w * (window.innerWidth <= 1000 ? 0.42 : 0.38);
    orbs.current.forEach((el, j) => {
      if (!el) return;
      let a = ((j - pos.current) * -step) % 360;
      if (a > 180) a -= 360;
      if (a < -180) a += 360;
      const r = (a * Math.PI) / 180;
      const z = (Math.cos(r) + 1) / 2;
      const scale = 0.26 + 0.74 * Math.pow(z, 3);
      const x = Math.sin(r) * radius;
      const y = (1 - z) * h * 0.2;
      const front = z > 0.98;
      const tx = front ? tilt.current.x * 14 : 0;
      const ty = front ? tilt.current.y * 10 : 0;
      el.style.transform = `translate(calc(-50% + ${(x + tx).toFixed(1)}px), calc(-50% + ${(y + ty).toFixed(1)}px)) scale(${scale.toFixed(3)}) rotateY(${(front ? tilt.current.x * 10 : -a * 0.25).toFixed(2)}deg)`;
      el.style.zIndex = String(Math.round(z * 100));
      el.style.opacity = Math.min(1, Math.max(0, (z - 0.1) * 3)).toFixed(3);
      el.style.filter = `brightness(${(0.72 + 0.28 * z).toFixed(3)}) saturate(${(0.7 + 0.3 * z).toFixed(3)})`;
      el.setAttribute("aria-hidden", String(!front));
    });
  }, [step]);

  React.useLayoutEffect(() => {
    place();
    const observer = new ResizeObserver(place);
    if (orbit.current) observer.observe(orbit.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(anim.current);
    };
  }, [place]);

  /** Turns the ring to colour i. Arrows always turn one way; swatches take the short way round. */
  const go = React.useCallback(
    (target: number, dir?: 1 | -1) => {
      const i = ((target % count) + count) % count;
      const from = pos.current;
      let delta: number;
      if (dir) delta = dir * (((dir > 0 ? i - idxRef.current : idxRef.current - i) % count + count) % count || count);
      else delta = ((i - Math.round(from) + count + Math.floor(count / 2)) % count) - Math.floor(count / 2);
      if (i === idxRef.current && !dir && Math.abs(from - Math.round(from)) < 0.01) return;
      idxRef.current = i;
      setIdx(i);
      setNudge((n) => n + 1);
      const to = Math.round(from) + delta;
      cancelAnimationFrame(anim.current);
      if (reduced) {
        pos.current = to;
        place();
        return;
      }
      const t0 = performance.now();
      const duration = 950 + 160 * Math.max(0, Math.abs(to - from) - 1);
      const frame = (t: number) => {
        const k = Math.min(1, (t - t0) / duration);
        pos.current = from + (to - from) * ease(k);
        place();
        if (k < 1) anim.current = requestAnimationFrame(frame);
      };
      anim.current = requestAnimationFrame(frame);
    },
    [count, place, reduced],
  );

  // autoplay: the thin bar next to the counter fills up until the next colour
  React.useEffect(() => {
    if (!autoplay) return;
    const timer = window.setTimeout(() => go(idxRef.current + 1, 1), AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [autoplay, go, nudge]);

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowRight") go(idxRef.current + 1, 1);
      if (event.key === "ArrowLeft") go(idxRef.current - 1, -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  // drag or swipe the ring; it snaps to the nearest colour on release
  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    cancelAnimationFrame(anim.current);
    drag.current = { x: event.clientX, start: pos.current, moved: false };
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const box = orbit.current?.getBoundingClientRect();
    if (drag.current && box) {
      const dx = event.clientX - drag.current.x;
      if (Math.abs(dx) > 6 && !drag.current.moved) {
        drag.current.moved = true;
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      }
      if (drag.current.moved) {
        pos.current = drag.current.start - dx / (box.width * 0.45);
        place();
      }
      return;
    }
    if (event.pointerType === "mouse" && box && !reduced) {
      tilt.current = { x: ((event.clientX - box.left) / box.width - 0.5) * 2, y: ((event.clientY - box.top) / box.height - 0.5) * 2 };
      place();
    }
  };
  const onPointerUp = () => {
    const state = drag.current;
    drag.current = null;
    if (!state?.moved) return;
    const nearest = Math.round(pos.current);
    const target = ((nearest % count) + count) % count;
    const from = pos.current;
    idxRef.current = target;
    setIdx(target);
    setNudge((n) => n + 1);
    const t0 = performance.now();
    const frame = (t: number) => {
      const k = Math.min(1, (t - t0) / 420);
      pos.current = from + (nearest - from) * ease(k);
      place();
      if (k < 1) anim.current = requestAnimationFrame(frame);
    };
    anim.current = requestAnimationFrame(frame);
  };
  const onPointerLeave = () => {
    tilt.current = { x: 0, y: 0 };
    if (!drag.current) place();
  };

  const add = () => {
    if (!size) {
      setAdded(false);
      document.getElementById("spotlight-sizes")?.animate([{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(0)" }], { duration: 360 });
      return;
    }
    flyToCart(orbs.current[idx]);
    addToCart(product.slug, color.name, size);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
    window.setTimeout(() => setCartOpen(true), 800);
  };

  const turn = (dir: 1 | -1) => go(idxRef.current + dir, dir);

  const save = product.compareAt ? Math.round((1 - product.price / product.compareAt) * 100) : 0;
  const pad = (n: number) => String(n).padStart(2, "0");
  const words = product.name.split(" ");
  const firstLine = words.slice(0, Math.ceil(words.length / 2)).join(" ");
  const secondLine = words.slice(Math.ceil(words.length / 2)).join(" ");

  return (
    <section
      aria-label={`${product.name} colour spotlight`}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className="spotlight relative isolate flex min-h-[calc(100svh-6rem)] flex-col overflow-hidden text-[var(--sp-ink)]"
      style={
        {
          "--sp-a": paint.a,
          "--sp-b": paint.b,
          "--sp-ink": paint.ink,
          background: "radial-gradient(70% 75% at 50% 46%, var(--sp-a) 0%, var(--sp-b) 100%)",
          transition: reduced ? undefined : "--sp-a .9s cubic-bezier(.22,1,.36,1), --sp-b .9s cubic-bezier(.22,1,.36,1), --sp-ink .9s cubic-bezier(.22,1,.36,1)",
        } as React.CSSProperties
      }
    >
      {/* film grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.12] mix-blend-overlay"
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }}
      />
      {/* giant colour name behind the ring */}
      <AnimatePresence mode="popLayout">
        <motion.p
          key={label}
          aria-hidden="true"
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 0.09, y: 0 }}
          exit={{ opacity: 0, y: -60 }}
          transition={{ duration: 0.8, ease: EASE }}
          className="pointer-events-none absolute inset-x-0 top-[18%] -z-10 text-center font-display text-[19vw] leading-none font-extrabold tracking-tighter whitespace-nowrap uppercase italic select-none"
        >
          {label}
        </motion.p>
      </AnimatePresence>

      <div className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 items-center gap-6 px-4 pt-5 sm:px-6 lg:grid-cols-[72px_minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* small product picker: pick a piece and its colours stand on the ring */}
        <nav aria-label="Choose a product" className="relative z-20 order-2 min-w-0 lg:order-1">
          <p className="mb-2 text-[10px] font-semibold tracking-[0.2em] uppercase opacity-70 lg:text-center">Pieces</p>
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin] lg:max-h-[min(64svh,600px)] lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:px-1 lg:pt-1">
            {rings.map((item, i) => {
              const on = i === ringIndex;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${item.label}, ${item.slots.length} colours`}
                  title={item.label}
                  onClick={() => onRing(i)}
                  className="group relative w-14 shrink-0 rounded-xl border p-1 transition-[transform,background-color,border-color] hover:-translate-y-0.5 lg:w-full"
                  style={on ? { borderColor: "var(--sp-ink)", background: "color-mix(in srgb, var(--sp-ink) 20%, transparent)" } : { borderColor: "color-mix(in srgb, var(--sp-ink) 18%, transparent)", background: "color-mix(in srgb, var(--sp-ink) 6%, transparent)" }}
                >
                  {item.thumb && <ProductImage product={item.thumb} color={item.thumb.colors[0]} sizes="64px" />}
                  <span className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full bg-[var(--sp-ink)] text-[9px] font-bold text-[var(--sp-b)]">{item.slots.length}</span>
                  <span className="pointer-events-none absolute top-1/2 left-full z-30 ml-2 hidden -translate-y-1/2 rounded-full bg-[var(--sp-ink)] px-3 py-1 text-[10px] font-semibold tracking-widest whitespace-nowrap text-[var(--sp-b)] uppercase opacity-0 transition-opacity group-hover:opacity-100 lg:block">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* story */}
        <div className="relative z-10 order-3 lg:order-2 lg:max-w-sm" aria-live="polite">
          <p className="inline-flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.22em] uppercase opacity-80">
            <span className="size-1.5 rounded-full bg-[var(--sp-ink)] shadow-[0_0_0_4px_color-mix(in_srgb,var(--sp-ink)_22%,transparent)]" />
            {categoryTitle} · {color.name}
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.6rem,5vw,5.6rem)] leading-[0.88] font-extrabold tracking-tight uppercase italic">
            <span className="block whitespace-nowrap">{firstLine}</span>
            {secondLine && <span className="block whitespace-nowrap">{secondLine}</span>}
          </h1>
          <p className="mt-4 text-sm leading-relaxed opacity-85 md:text-[15px]">{product.description}</p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Features">
            {product.details.slice(0, 3).map((detail) => (
              <li key={detail} className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium" style={{ borderColor: "color-mix(in srgb, var(--sp-ink) 26%, transparent)", background: "color-mix(in srgb, var(--sp-ink) 8%, transparent)" }}>
                <Sparkles className="size-3 opacity-80" aria-hidden="true" />
                {detail}
              </li>
            ))}
          </ul>
          <Link href={`/product/${product.slug}`} className="group mt-6 inline-flex items-center gap-3 rounded-full bg-[var(--sp-ink)] py-1.5 pr-1.5 pl-5 text-sm font-semibold text-[var(--sp-b)] transition-transform hover:-translate-y-0.5">
            Shop the look
            <span className="grid size-9 place-items-center rounded-full bg-[var(--sp-b)] text-[var(--sp-ink)] transition-transform duration-500 group-hover:-rotate-45">
              <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </Link>
        </div>

        {/* the ring */}
        <div
          className="relative z-0 order-1 h-[min(46svh,380px)] touch-pan-y select-none lg:order-3 lg:h-[min(68svh,640px)] [perspective:1400px]"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={onPointerLeave}
        >
          <div ref={orbit} className="absolute inset-0 cursor-grab active:cursor-grabbing">
            {slots.map((option, j) => (
              <div
                key={`${option.product.slug}-${option.color.name}`}
                ref={(node) => {
                  orbs.current[j] = node;
                }}
                className="absolute top-1/2 left-1/2 w-[min(58%,300px)] will-change-transform lg:w-[min(62%,360px)]"
              >
                <div className="spotlight-bob" style={{ animationDuration: `${5 + j * 0.45}s`, animationDelay: `${-j * 0.9}s` }}>
                  <ProductImage product={option.product} color={option.color} priority={j === 0} sizes="(min-width: 1024px) 26vw, 60vw" className="drop-shadow-[0_30px_40px_rgb(0_0_0/0.28)]" />
                </div>
              </div>
            ))}
          </div>
          <div aria-hidden="true" className="spotlight-shadow pointer-events-none absolute bottom-[3%] left-1/2 h-5 w-[42%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(0_0_0/0.42),transparent)]" />
          <p className="pointer-events-none absolute right-0 bottom-0 left-0 text-center text-[10px] font-semibold tracking-[0.3em] uppercase opacity-60 lg:hidden">Swipe to turn</p>
        </div>

        {/* buy panel */}
        <div className="relative z-10 order-4 flex flex-col gap-5 lg:items-end lg:text-right">
          <div className="flex flex-wrap items-baseline gap-3 lg:flex-col lg:items-end lg:gap-1.5">
            <span className="font-display text-[clamp(2.4rem,4vw,4rem)] leading-none font-extrabold tracking-tight tabular-nums italic">{formatPrice(product.price)}</span>
            {product.compareAt ? (
              <>
                <span className="text-lg tabular-nums line-through opacity-60">{formatPrice(product.compareAt)}</span>
                <span className="rounded-full border px-3 py-1 text-[11px] font-semibold tracking-widest uppercase" style={{ borderColor: "color-mix(in srgb, var(--sp-ink) 32%, transparent)" }}>
                  Save {save}%
                </span>
              </>
            ) : (
              <span className="text-xs tracking-widest uppercase opacity-70">Free delivery over {formatPrice(freeOver)}</span>
            )}
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-5 lg:flex lg:flex-col lg:items-end">
            <div>
              <p className="text-[11px] tracking-[0.18em] uppercase opacity-75">Pick your size</p>
              <div id="spotlight-sizes" className="mt-2.5 flex flex-wrap gap-2 lg:justify-end" role="radiogroup" aria-label="Size">
                {product.sizes.map((option) => {
                  const out = stockLeft(product, option) <= 0;
                  const on = size === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={out}
                      aria-label={out ? `${option}, sold out` : option}
                      onClick={() => setSize(option)}
                      className="grid h-10 min-w-10 place-items-center rounded-full border px-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:line-through disabled:opacity-40"
                      style={on ? { background: "var(--sp-ink)", color: "var(--sp-b)", borderColor: "var(--sp-ink)" } : { borderColor: "color-mix(in srgb, var(--sp-ink) 32%, transparent)" }}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="text-[11px] tracking-[0.18em] uppercase opacity-75">
                Colour · <b className="font-semibold">{label}</b>
              </p>
              <div className="mt-3 flex max-w-[16rem] flex-wrap gap-2.5 lg:justify-end" role="radiogroup" aria-label="Colour">
                {slots.map(({ product: item, color: option }, j) => (
                  <button
                    key={`${item.slug}-${option.name}`}
                    type="button"
                    role="radio"
                    aria-checked={j === idx}
                    aria-label={option.name}
                    title={option.name}
                    onClick={() => go(j)}
                    className="relative size-7 rounded-full shadow-[inset_0_-3px_6px_rgb(0_0_0/0.25),inset_0_2px_3px_rgb(255_255_255/0.35)] transition-transform hover:scale-110"
                    style={{ background: option.swatch }}
                  >
                    {j === idx && <motion.span layoutId="spotlight-swatch" className="absolute -inset-[5px] rounded-full border-[1.5px] border-[var(--sp-ink)]" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex gap-2 lg:justify-end">
            <button type="button" onClick={add} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[var(--sp-ink)] px-7 text-sm font-semibold text-[var(--sp-b)] transition-transform active:scale-95 lg:flex-none">
              {added ? "Added ✓" : size ? `Add ${size} to bag` : "Pick a size"}
            </button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.85 }}
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              aria-pressed={saved}
              onClick={() => toggleWishlist(product.slug)}
              className="grid size-12 place-items-center rounded-full border"
              style={{ borderColor: "color-mix(in srgb, var(--sp-ink) 35%, transparent)" }}
            >
              <Heart className={cn("size-5", saved && "fill-current")} />
            </motion.button>
          </div>
        </div>
      </div>

      {/* bottom bar */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1600px] grid-cols-[1fr_auto] items-end gap-4 px-4 pt-4 pb-6 sm:px-6 md:grid-cols-[1fr_auto_1fr]">
        <div className="flex gap-3">
          {[
            { label: "Previous colour", icon: ChevronLeft, dir: -1 as const },
            { label: "Next colour", icon: ChevronRight, dir: 1 as const },
          ].map(({ label, icon: Icon, dir }) => (
            <button key={label} type="button" aria-label={label} onClick={() => turn(dir)} className="grid size-12 place-items-center rounded-full border transition-[transform,background-color] active:scale-95 md:size-14" style={{ borderColor: "color-mix(in srgb, var(--sp-ink) 35%, transparent)" }}>
              <Icon className="size-5" />
            </button>
          ))}
          <button type="button" aria-label={playing ? "Pause autoplay" : "Play autoplay"} onClick={() => setPlaying(!playing)} className="grid size-12 place-items-center rounded-full opacity-80 hover:opacity-100 md:size-14">
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
        </div>
        <p className="hidden text-center text-[13px] leading-snug opacity-85 md:block">
          One cut, {count} colours.
          <br />
          Drag the ring or press ← →.
          <span className="mt-2 block text-[10px] font-semibold tracking-[0.25em] uppercase opacity-70">Spotlight by {site.creator}</span>
        </p>
        <div className="flex flex-col items-end gap-2" aria-live="polite">
          <span className="text-[11px] font-semibold tracking-[0.2em] uppercase opacity-80">{label}</span>
          <div className="flex items-center gap-3.5 tabular-nums">
            <b className="font-display text-4xl leading-none font-extrabold italic">{pad(idx + 1)}</b>
            <span aria-hidden="true" className="relative h-0.5 w-20 overflow-hidden rounded md:w-32" style={{ background: "color-mix(in srgb, var(--sp-ink) 25%, transparent)" }}>
              <span key={`${nudge}-${autoplay}`} className={cn("absolute inset-y-0 left-0 bg-[var(--sp-ink)]", autoplay ? "spotlight-fill" : "w-0")} style={{ animationDuration: `${AUTOPLAY_MS}ms` }} />
            </span>
            <span className="text-[13px] font-semibold opacity-60">{pad(count)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
