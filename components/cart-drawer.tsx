"use client";

import * as React from "react";
import { Archivo_Narrow } from "next/font/google";
import Link from "next/link";
import { BadgeCheck, BadgePercent, Banknote, Check, ChevronDown, ChevronRight, Gift, Lock, Minus, Plus, QrCode, ReceiptIndianRupee, ShoppingBag, Smartphone, Tag, Trash2, Truck, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { ProductImage } from "@/components/product-image";
import { useCatalog } from "@/components/catalog-provider";
import { findProduct, findPromo, isSoldOut, stockLeft } from "@/lib/catalog";
import { formatPrice, site, type Product } from "@/lib/products";
import { addToCart, cartTotals, changeSize, removeLine, setCartOpen, setPromo, setQty, useCart, usePromo, useUI, type CartLine } from "@/lib/store";
import { EASE } from "@/lib/ui";
import { cn } from "@/lib/utils";


export function FreeShippingMeter({ subtotal }: { subtotal: number }) {
  const { freeShippingOver } = useCatalog().settings;
  const left = Math.max(0, freeShippingOver - subtotal);
  return (
    <div>
      <p className="text-xs font-medium">{left > 0 ? `You're ${formatPrice(left)} away from free delivery` : "You've unlocked free delivery 🎉"}</p>
      <div className="mt-2 h-1.5 overflow-hidden bg-muted">
        <motion.div className="h-full bg-foreground" initial={false} animate={{ width: `${Math.min(100, (subtotal / Math.max(1, freeShippingOver)) * 100)}%` }} transition={{ duration: 0.8, ease: EASE }} />
      </div>
    </div>
  );
}

export function CartLineItem({ line, compact = false }: { line: CartLine; compact?: boolean }) {
  const product = findProduct(useCatalog(), line.slug);
  if (!product) return null;
  const color = product.colors.find((option) => option.name === line.color);
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 60, transition: { duration: 0.25 } }}
      className="flex gap-4 border-b border-border py-4"
    >
      <Link href={`/product/${product.slug}`} onClick={() => setCartOpen(false)} className={cn("shrink-0 bg-[#eceeef] px-2 pt-2", compact ? "w-20" : "w-28")}>
        <ProductImage product={product} color={color} sizes="120px" />
      </Link>
      <div className="flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link href={`/product/${product.slug}`} onClick={() => setCartOpen(false)} className="text-sm font-semibold hover:underline">
              {product.name}
            </Link>
            <p className="text-xs text-muted-foreground">
              {line.color} · Size {line.size}
            </p>
          </div>
          <p className="text-sm font-semibold tabular-nums">{formatPrice(product.price * line.qty)}</p>
        </div>
        <div className="mt-auto flex items-center justify-between pt-3">
          <div className="flex items-center border border-border">
            <button type="button" aria-label="Decrease quantity" onClick={() => setQty(line.key, line.qty - 1)} className="grid size-8 place-items-center hover:bg-muted">
              <Minus className="size-3.5" />
            </button>
            <motion.span key={line.qty} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-8 text-center text-sm font-semibold tabular-nums">
              {line.qty}
            </motion.span>
            <button type="button" aria-label="Increase quantity" onClick={() => setQty(line.key, line.qty + 1)} className="grid size-8 place-items-center hover:bg-muted">
              <Plus className="size-3.5" />
            </button>
          </div>
          <button type="button" onClick={() => removeLine(line.key)} className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-[#d4341f]">
            <Trash2 className="size-3.5" aria-hidden="true" />
            Remove
          </button>
        </div>
      </div>
    </motion.li>
  );
}

const narrow = Archivo_Narrow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap" });

type Milestone = { at: number; reward: string; message: string; reached: boolean; icon: "ship" | "promo"; code?: string; percent?: number };

/** Offer milestones from the store's real rules: free delivery and promo codes with a minimum bag value. */
function useMilestones(subtotal: number, afterDiscount: number) {
  const { settings } = useCatalog();
  const list: Milestone[] = [];
  if (settings.freeShippingOver > 0) {
    list.push({ at: settings.freeShippingOver, reward: "Free delivery", message: "free delivery", reached: subtotal > 0 && afterDiscount >= settings.freeShippingOver, icon: "ship" });
  }
  for (const promo of settings.promoCodes) {
    if (!promo.minSubtotal) continue;
    list.push({ at: promo.minSubtotal, reward: `${promo.percent}% Off`, message: `${promo.percent}% off with code ${promo.code}`, reached: subtotal >= promo.minSubtotal, icon: "promo", code: promo.code, percent: promo.percent });
  }
  return list.sort((a, b) => a.at - b.at).slice(0, 4);
}

/* ---------- confetti, fired when an offer unlocks ---------- */

const CONFETTI = ["#f43f5e", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6", "#ec4899", "#facc15"];

function Confetti({ burst }: { burst: number }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const host = ref.current;
    if (!burst || !host || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pieces: HTMLElement[] = [];
    for (let i = 0; i < 70; i++) {
      const piece = document.createElement("span");
      const size = 5 + Math.random() * 6;
      Object.assign(piece.style, {
        position: "absolute",
        left: "50%",
        top: "38%",
        width: `${size}px`,
        height: `${size * (Math.random() < 0.5 ? 0.45 : 1)}px`,
        background: CONFETTI[i % CONFETTI.length],
        borderRadius: Math.random() < 0.3 ? "50%" : "1px",
      });
      host.appendChild(piece);
      pieces.push(piece);
      const angle = Math.random() * Math.PI * 2;
      const power = 60 + Math.random() * 150;
      const dx = Math.cos(angle) * power;
      const dy = Math.sin(angle) * power * 0.7 - 70;
      piece
        .animate(
          [
            { transform: "translate(-50%, -50%) rotate(0deg)", opacity: 1 },
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: 0.35 },
            { transform: `translate(calc(-50% + ${dx * 1.25}px), calc(-50% + ${dy + 260}px)) rotate(${Math.random() * 720}deg)`, opacity: 0 },
          ],
          { duration: 1500 + Math.random() * 700, easing: "cubic-bezier(0.2, 0.7, 0.4, 1)" },
        )
        .finished.finally(() => piece.remove());
    }
    return () => pieces.forEach((piece) => piece.remove());
  }, [burst]);
  return <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-hidden" />;
}

/* ---------- top: rotating offer banner + milestone track ---------- */

function OfferBanner({ subtotal, discount }: { subtotal: number; discount: number }) {
  const catalog = useCatalog();
  const promo = usePromo();
  const applied = findPromo(catalog, promo);
  const { promoCodes, freeShippingOver } = catalog.settings;
  const best = [...promoCodes].filter((item) => subtotal >= (item.minSubtotal ?? 0)).sort((a, b) => b.percent - a.percent)[0];
  const messages: { text: string; code?: string }[] = [];
  if (applied && discount > 0) messages.push({ text: `${applied.code} applied · you're saving ${formatPrice(discount)} 🎉` });
  if (best && (!applied || discount === 0 || best.percent > applied.percent)) messages.push({ text: `Unlock an EXTRA ${best.percent}% OFF with code ${best.code}`, code: best.code });
  for (const item of [...promoCodes].filter((code) => (code.minSubtotal ?? 0) > subtotal).sort((a, b) => (a.minSubtotal ?? 0) - (b.minSubtotal ?? 0))) {
    messages.push({ text: `Spend ${formatPrice(item.minSubtotal ?? 0)} or more to unlock ${item.percent}% off with code ${item.code}` });
  }
  if (freeShippingOver > 0) messages.push({ text: `Free delivery on orders over ${formatPrice(freeShippingOver)}` });
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    if (messages.length < 2) return;
    const id = window.setInterval(() => setTick((value) => value + 1), 3500);
    return () => window.clearInterval(id);
  }, [messages.length]);
  if (!messages.length) return null;
  const message = messages[tick % messages.length];
  return (
    <div className="relative flex min-h-[58px] items-center justify-center overflow-hidden bg-[#0b0b0b] px-5 text-center text-[15px] leading-tight font-bold text-white">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={message.text} initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -22, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
          {message.code ? (
            <button type="button" onClick={() => setPromo(message.code!)} className="hover:underline">
              {message.text}
            </button>
          ) : (
            message.text
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function OfferTrack({ milestones, subtotal, afterDiscount }: { milestones: Milestone[]; subtotal: number; afterDiscount: number }) {
  if (milestones.length === 0) return null;
  const next = milestones.find((item) => !item.reached);
  const positions = milestones.map((_, i) => ((i + 1) / milestones.length) * 90);
  let fill = 100;
  for (let i = 0; i < milestones.length; i++) {
    const from = i ? milestones[i - 1].at : 0;
    const start = i ? positions[i - 1] : 0;
    if (subtotal < milestones[i].at) {
      fill = start + (Math.max(0, subtotal - from) / (milestones[i].at - from)) * (positions[i] - start);
      break;
    }
  }
  const short = next ? Math.max(0, next.at - (next.icon === "ship" ? afterDiscount : subtotal)) : 0;
  return (
    <div className="px-2 pt-2.5 pb-2">
      <p className="mx-auto max-w-[330px] text-center text-[15px] leading-snug font-medium text-[#3a3a3a]" aria-live="polite">
        {next ? <>Add items worth {formatPrice(short)} more to unlock {next.message}</> : <>Yay! You&apos;ve unlocked every offer 🎉</>}
      </p>
      <div className="relative mt-7 mb-6 h-[7px] rounded-full bg-[#d4d4d4]">
        <motion.div className="absolute inset-y-0 left-0 rounded-full bg-[#111]" initial={false} animate={{ width: `${Math.max(0, Math.min(100, fill))}%` }} transition={{ duration: 0.9, ease: EASE }} />
        {milestones.map((item, i) => {
          const Icon = item.icon === "ship" ? Truck : BadgePercent;
          return (
            <div key={`${item.at}-${item.reward}`} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${positions[i]}%` }}>
              <span className="absolute -top-[22px] left-1/2 -translate-x-1/2 text-[12px] whitespace-nowrap text-[#3a3a3a] tabular-nums">{formatPrice(item.at)}</span>
              <motion.span
                initial={false}
                animate={item.reached ? { scale: [1, 1.3, 1] } : { scale: 1 }}
                transition={{ duration: 0.45 }}
                className={cn("grid size-[22px] place-items-center rounded-full border-2 bg-white", item.reached ? "border-[#111] text-[#111]" : "border-[#9a9a9a] text-[#777]")}
              >
                {item.reached ? <Check className="size-3" strokeWidth={3} aria-hidden="true" /> : <Icon className="size-3" aria-hidden="true" />}
              </motion.span>
              <span className={cn("absolute top-[22px] left-1/2 -translate-x-1/2 text-[12px] whitespace-nowrap", item.reached ? "font-semibold text-[#111]" : "text-[#3a3a3a]")}>{item.reward}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- bag lines ---------- */

function DrawerLine({ line }: { line: CartLine }) {
  const product = findProduct(useCatalog(), line.slug);
  if (!product) return null;
  const color = product.colors.find((option) => option.name === line.color);
  const left = stockLeft(product, line.size);
  const off = product.compareAt && product.compareAt > product.price ? Math.round((1 - product.price / product.compareAt) * 100) : 0;
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 60, transition: { duration: 0.25 } }}
      className="flex gap-3 rounded-xl border border-[#e5e5e5] bg-white p-3 pr-2.5"
    >
      <Link href={`/product/${product.slug}`} onClick={() => setCartOpen(false)} className="w-[72px] shrink-0 self-start rounded bg-[#eceeef] px-1.5 pt-1.5">
        <ProductImage product={product} color={color} sizes="80px" />
      </Link>
      <div className="flex min-w-0 flex-1 gap-2">
        <div className="min-w-0 flex-1">
          <Link href={`/product/${product.slug}`} onClick={() => setCartOpen(false)} className="line-clamp-2 text-[15px] leading-snug text-[#4a4a4a] hover:underline">
            {product.name}
          </Link>
          <p className="text-xs text-[#8a8a8a]">{line.color}</p>
          <label className="relative mt-2 inline-block">
            <span className="sr-only">Size for {product.name}</span>
            <select
              value={line.size}
              onChange={(event) => changeSize(line.key, event.target.value)}
              className="h-[34px] min-w-[62px] appearance-none rounded-md border border-[#bdbdbd] bg-white py-0 pr-7 pl-2.5 text-sm text-[#222] outline-none focus:border-[#111]"
            >
              {product.sizes.map((size) => {
                const out = size !== line.size && stockLeft(product, size) <= 0;
                return (
                  <option key={size} value={size} disabled={out}>
                    {size}{out ? " (sold out)" : ""}
                  </option>
                );
              })}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2" strokeWidth={2.5} aria-hidden="true" />
          </label>
        </div>
        <div className="flex shrink-0 flex-col items-end">
          <p className="text-[15px] tabular-nums">
            {off > 0 && <span className="mr-1 text-[#9a9a9a] line-through">{formatPrice(product.compareAt! * line.qty)}</span>}
            <span className="font-semibold text-[#222]">{formatPrice(product.price * line.qty)}</span>
          </p>
          {off > 0 && <p className="text-[15px] font-medium text-[#16a34a]">({off}% OFF)</p>}
          <div className="mt-auto flex items-center gap-1.5 pt-2">
            <div className="flex h-10 items-center rounded-lg bg-[#ececec]">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty(line.key, line.qty - 1)} className="grid h-full w-8 place-items-center text-[#333]">
                <Minus className="size-3" />
              </button>
              <motion.span key={line.qty} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="grid h-7 w-8 place-items-center border-x border-[#d0d0d0] text-[17px] tabular-nums">
                {line.qty}
              </motion.span>
              <button type="button" aria-label="Increase quantity" disabled={line.qty >= Math.min(10, left)} onClick={() => setQty(line.key, line.qty + 1)} className="grid h-full w-8 place-items-center text-[#333] disabled:opacity-30">
                <Plus className="size-3" />
              </button>
            </div>
            <button type="button" aria-label={`Remove ${product.name}`} onClick={() => removeLine(line.key)} className="grid size-7 place-items-center text-[#111] transition-colors hover:text-[#d4341f]">
              <Trash2 className="size-[17px]" fill="currentColor" stroke="white" strokeWidth={1.6} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </motion.li>
  );
}

/* ---------- coupons ---------- */

function CouponPanel({ subtotal, discount }: { subtotal: number; discount: number }) {
  const catalog = useCatalog();
  const promo = usePromo();
  const codes = catalog.settings.promoCodes;
  const [typing, setTyping] = React.useState(false);
  const [allOpen, setAllOpen] = React.useState(false);
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState("");
  const applied = findPromo(catalog, promo);
  const best = [...codes].filter((item) => subtotal >= (item.minSubtotal ?? 0)).sort((a, b) => b.percent - a.percent)[0];
  const shown = applied ?? best ?? codes[0];
  if (!shown) return null;
  const short = (item: { minSubtotal?: number }) => Math.max(0, (item.minSubtotal ?? 0) - subtotal);
  const saving = (item: { percent: number }) => Math.round((subtotal * item.percent) / 100);
  const apply = (next: string) => {
    const match = findPromo(catalog, next);
    if (!match) return setError("That code doesn't exist.");
    if (short(match) > 0) return setError(`Add ${formatPrice(short(match))} more to use ${match.code}.`);
    setError("");
    setPromo(match.code);
    setTyping(false);
    setCode("");
  };
  const isApplied = Boolean(applied && discount > 0);

  return (
    <div className="rounded-xl border border-[#e5e5e5] bg-white">
      <div className="px-3 pt-3 pb-2.5">
        <div className="flex items-center gap-3">
          <span className="grid size-[34px] shrink-0 place-items-center rounded-lg bg-[#e8f7ee] text-[#16a34a]">
            {isApplied ? <BadgeCheck className="size-[18px]" aria-hidden="true" /> : <Tag className="size-[18px]" aria-hidden="true" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold tracking-wide text-[#222]">
              {shown.code}
              {isApplied && <span className="ml-2 rounded bg-[#e8f7ee] px-1.5 py-0.5 text-[11px] font-bold text-[#16a34a]">APPLIED</span>}
            </p>
            <p className={cn("truncate text-[13px] font-semibold", short(shown) > 0 ? "text-amber-700" : "text-[#16a34a]")}>
              {isApplied
                ? `You saved ${formatPrice(discount)} on this order`
                : short(shown) > 0
                  ? `Add ${formatPrice(short(shown))} more to use this code`
                  : `Applicable on all orders · save ${formatPrice(saving(shown))}`}
            </p>
          </div>
          {applied ? (
            <button type="button" onClick={() => setPromo("")} className="h-9 rounded-lg border border-[#222] px-3.5 text-sm font-semibold">Remove</button>
          ) : (
            <button type="button" disabled={short(shown) > 0} onClick={() => apply(shown.code)} className="h-9 rounded-lg bg-[#222] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-85 disabled:opacity-40">Apply</button>
          )}
        </div>
        <button type="button" aria-expanded={typing} onClick={() => setTyping((open) => !open)} className="mt-2.5 inline-flex items-center gap-1 text-[13px] font-medium text-[#222]">
          Enter coupon code <ChevronDown className={cn("size-3.5 transition-transform", typing && "rotate-180")} aria-hidden="true" />
        </button>
        <AnimatePresence initial={false}>
          {typing && (
            <motion.form
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
              onSubmit={(event) => {
                event.preventDefault();
                apply(code);
              }}
            >
              <div className="mt-2 flex gap-2 pb-0.5">
                <input aria-label="Coupon code" value={code} onChange={(event) => { setCode(event.target.value); setError(""); }} placeholder="Enter coupon code" className="h-10 min-w-0 flex-1 rounded-lg border border-dashed border-[#bdbdbd] bg-[#f6f6f6] px-3 text-sm uppercase outline-none focus:border-[#111]" />
                <button type="submit" className="h-10 rounded-lg bg-[#222] px-5 text-sm font-semibold text-white">Apply</button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
        {error && <p role="alert" className="mt-1.5 text-xs font-semibold text-[#d4341f]">{error}</p>}
      </div>
      <div className="border-t border-[#ececec]">
        <button type="button" aria-expanded={allOpen} onClick={() => setAllOpen((open) => !open)} className="flex w-full items-center gap-3 px-3 py-3 text-left">
          <span className="grid size-[34px] shrink-0 place-items-center rounded-lg bg-[#f0f0f0]"><Gift className="size-[18px]" aria-hidden="true" /></span>
          <span className="flex-1">
            <span className="block text-[15px] text-[#222]">View all offers</span>
            <span className="block text-xs text-[#777]">Coupons · Delivery offers</span>
          </span>
          <span className="grid h-[22px] min-w-[30px] place-items-center rounded-full bg-[#222] px-2 text-[11px] font-bold text-white">{codes.length}</span>
          <ChevronRight className={cn("size-5 transition-transform", allOpen && "rotate-90")} aria-hidden="true" />
        </button>
        <AnimatePresence initial={false}>
          {allOpen && (
            <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-3">
              {codes.map((item) => (
                <li key={item.code} className="flex items-center gap-3 border-t border-dashed border-[#e0e0e0] py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm"><span className="font-semibold tracking-wide">{item.code}</span> · {item.percent}% off</p>
                    <p className="text-xs text-[#777]">{item.minSubtotal ? `On orders above ${formatPrice(item.minSubtotal)}` : "On all orders"}</p>
                  </div>
                  {promo === item.code ? (
                    <span className="text-xs font-bold text-[#16a34a]">APPLIED</span>
                  ) : short(item) > 0 ? (
                    <span className="text-right text-[11px] text-[#777]">Add {formatPrice(short(item))} more</span>
                  ) : (
                    <button type="button" onClick={() => apply(item.code)} className="h-8 rounded-lg border border-[#222] px-3 text-xs font-semibold hover:bg-[#222] hover:text-white">Apply</button>
                  )}
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------- you may also like ---------- */

function SuggestionCard({ product }: { product: Product }) {
  const [picking, setPicking] = React.useState(false);
  const [added, setAdded] = React.useState(false);
  const off = product.compareAt && product.compareAt > product.price ? Math.round((1 - product.price / product.compareAt) * 100) : 0;
  const open = product.sizes.filter((size) => stockLeft(product, size) > 0);
  const add = (size: string) => {
    addToCart(product.slug, product.colors[0].name, size);
    setPicking(false);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };
  return (
    <li className="flex w-[212px] shrink-0 snap-start gap-2.5 rounded-xl border border-[#e5e5e5] bg-white p-2">
      <div className="w-[80px] shrink-0">
        <Link href={`/product/${product.slug}`} onClick={() => setCartOpen(false)} className="block rounded bg-[#eceeef] px-1.5 pt-1.5">
          <ProductImage product={product} color={product.colors[0]} sizes="80px" />
        </Link>
        {off > 0 && <p className="mt-1.5 rounded bg-[#111] py-0.5 text-center text-[11px] font-bold text-white">{off}% off</p>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col pt-1">
        <Link href={`/product/${product.slug}`} onClick={() => setCartOpen(false)} className="line-clamp-2 text-[15px] leading-snug text-[#222] hover:underline">{product.name}</Link>
        {off > 0 && <p className="mt-1 text-[14px] text-[#9a9a9a] line-through tabular-nums">{formatPrice(product.compareAt!)}</p>}
        <p className={cn("text-[15px] font-semibold tabular-nums", !off && "mt-1")}>{formatPrice(product.price)}</p>
        <div className="mt-auto pt-2">
          <AnimatePresence mode="wait" initial={false}>
            {picking ? (
              <motion.div key="sizes" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-wrap gap-1" role="group" aria-label={`Choose a size for ${product.name}`}>
                {open.map((size) => (
                  <button key={size} type="button" onClick={() => add(size)} className="h-7 min-w-7 rounded-md border border-[#bdbdbd] px-1.5 text-[11px] font-semibold hover:border-[#111] hover:bg-[#111] hover:text-white">
                    {size}
                  </button>
                ))}
              </motion.div>
            ) : (
              <motion.button
                key="add"
                type="button"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                onClick={() => (open.length === 1 ? add(open[0]) : setPicking(true))}
                className={cn("h-8 w-full rounded-lg border text-sm transition-colors", added ? "border-[#16a34a] bg-[#16a34a] text-white" : "border-[#222] text-[#222] hover:bg-[#222] hover:text-white")}
              >
                {added ? "Added ✓" : "+ Add"}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </li>
  );
}

function Suggestions({ lines }: { lines: CartLine[] }) {
  const catalog = useCatalog();
  const inBag = new Set(lines.map((line) => line.slug));
  const categories = new Set(lines.map((line) => findProduct(catalog, line.slug)?.category));
  const picks = catalog.products
    .filter((product) => !inBag.has(product.slug) && !isSoldOut(product))
    .map((product) => ({ product, score: (categories.has(product.category) ? 3 : 0) + (product.badge === "Bestseller" ? 2 : 0) + (product.compareAt ? 1 : 0) + product.rating / 5 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
  if (picks.length === 0) return null;
  return (
    <section aria-label="You may also like" className="rounded-xl border border-[#e5e5e5] bg-white pt-3.5 pb-3">
      <h3 className="px-3 text-[17px] font-medium text-[#111]">You may also like...</h3>
      <ul className="mt-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3 pb-1 [scrollbar-width:none]">
        {picks.map(({ product }) => (
          <SuggestionCard key={product.slug} product={product} />
        ))}
      </ul>
    </section>
  );
}

/* ---------- footer ---------- */

function DrawerFooter({ lines, totals }: { lines: CartLine[]; totals: ReturnType<typeof cartTotals> }) {
  const catalog = useCatalog();
  const promo = usePromo();
  const [open, setOpen] = React.useState(false);
  const mrp = lines.reduce((sum, line) => {
    const product = findProduct(catalog, line.slug);
    return sum + (product ? Math.max(product.compareAt ?? 0, product.price) * line.qty : 0);
  }, 0);
  const markdown = mrp - totals.subtotal;
  const saved = markdown + totals.discount;
  const before = mrp + totals.shipping;
  const offPct = before > 0 && saved > 0 ? Math.round((saved / before) * 100) : 0;
  return (
    <div className="relative shrink-0 rounded-t-2xl bg-white px-5 pt-5 pb-2 shadow-[0_-6px_18px_rgba(0,0,0,0.08)]">
      <AnimatePresence>
        {saved > 0 && (
          <motion.p
            key={saved}
            initial={{ y: 6, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            style={{ clipPath: "polygon(0 0, 100% 0, 97% 100%, 3% 100%)" }}
            className="absolute -top-2.5 left-1/2 w-[72%] -translate-x-1/2 bg-[#0b0b0b] py-[3px] text-center text-[12px] font-bold whitespace-nowrap text-white"
          >
            {formatPrice(saved)} Saved so far!
          </motion.p>
        )}
      </AnimatePresence>
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between gap-3 text-left">
        <span className="flex items-center gap-2 text-[17px] text-[#333]">
          <ReceiptIndianRupee className="size-6" aria-hidden="true" />
          Estimated Total
          <ChevronDown className={cn("size-5 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </span>
        <span className="text-right tabular-nums">
          {before > totals.total && <span className="mr-1.5 text-[15px] text-[#9a9a9a] line-through">{formatPrice(before)}</span>}
          <span className="text-[21px] font-semibold text-[#222]">{formatPrice(totals.total)}</span>
          {offPct > 0 && <span className="block text-[14px] font-medium text-[#16a34a]">({offPct}% OFF)</span>}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.dl initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-1 overflow-hidden text-[15px]">
            <div className="mt-3 flex justify-between"><dt>MRP total</dt><dd className="tabular-nums">{formatPrice(mrp)}</dd></div>
            {markdown > 0 && <div className="flex justify-between text-[#16a34a]"><dt>Discount on MRP</dt><dd className="tabular-nums">−{formatPrice(markdown)}</dd></div>}
            {totals.discount > 0 && <div className="flex justify-between text-[#16a34a]"><dt>Coupon ({promo})</dt><dd className="tabular-nums">−{formatPrice(totals.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery</dt><dd className="tabular-nums">{totals.shipping ? formatPrice(totals.shipping) : "FREE"}</dd></div>
            <div className="flex justify-between border-t border-[#eee] pt-1 font-semibold"><dt>To pay</dt><dd className="tabular-nums">{formatPrice(totals.total)}</dd></div>
          </motion.dl>
        )}
      </AnimatePresence>
      <div className="mt-2 flex flex-wrap gap-1.5 text-[12px]">
        <span className="inline-flex items-center gap-1 rounded bg-[#f0f0f0] px-2 py-1 text-[#555]">
          <Truck className="size-3.5" aria-hidden="true" />
          {totals.shipping ? `Incl. ${formatPrice(totals.shipping)} delivery` : "Free delivery"}
        </span>
        <span className="inline-flex items-center gap-1 rounded bg-[#e8f7ee] px-2 py-1 text-[#15803d]">
          <Check className="size-3.5" aria-hidden="true" />
          Pay on delivery · Cash or UPI
        </span>
      </div>
      <Link href="/checkout" onClick={() => setCartOpen(false)} className="relative mt-3 flex h-[54px] flex-col items-center justify-center rounded-lg bg-[#0b0b0b] text-white transition-transform active:scale-[0.99]">
        <span className="text-[16px] leading-none font-bold tracking-wide">CHECKOUT</span>
        <span className="mt-1 text-[11px] font-semibold tracking-wide">30-DAY FREE RETURNS</span>
        <span className="absolute top-1/2 right-3 flex -translate-y-1/2" aria-hidden="true">
          {[Banknote, QrCode, Smartphone].map((Icon, i) => (
            <span key={i} className="-ml-2 grid size-8 place-items-center rounded-full border-2 border-[#0b0b0b] bg-white text-[#111] first:ml-0">
              <Icon className="size-4" />
            </span>
          ))}
        </span>
      </Link>
      <p className="mt-1.5 flex items-center justify-center gap-1 text-[10px] text-[#777]">
        <Lock className="size-3" aria-hidden="true" /> Secure checkout by <strong className="font-bold text-[#111]">{site.name}</strong>
      </p>
    </div>
  );
}

export function CartDrawer() {
  const { cartOpen } = useUI();
  const lines = useCart();
  const catalog = useCatalog();
  const promo = usePromo();
  const totals = cartTotals(lines, catalog, promo);
  const milestones = useMilestones(totals.subtotal, totals.subtotal - totals.discount);
  const reached = milestones.filter((item) => item.reached).length + (totals.discount > 0 ? 1 : 0);
  const [burst, setBurst] = React.useState(0);
  const seen = React.useRef<number | null>(null);

  // Confetti when the drawer opens on an unlocked offer, and whenever another one unlocks.
  React.useEffect(() => {
    if (!cartOpen) {
      seen.current = null;
      return;
    }
    if ((seen.current === null && reached > 0) || (seen.current !== null && reached > seen.current)) {
      const id = window.setTimeout(() => setBurst((value) => value + 1), seen.current === null ? 450 : 50);
      seen.current = reached;
      return () => window.clearTimeout(id);
    }
    seen.current = reached;
  }, [cartOpen, reached]);

  React.useEffect(() => {
    if (!cartOpen) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setCartOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [cartOpen]);

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="fixed inset-0 z-50 bg-black/45" onClick={() => setCartOpen(false)} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your cart"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.32, ease: [0.1, 0.2, 0.5, 1] }}
            className={cn(narrow.className, "fixed inset-y-0 right-0 z-50 flex w-full flex-col overflow-hidden bg-[#f2f2f2] text-[#222] shadow-2xl sm:max-w-[400px]")}
          >
            <Confetti burst={burst} />
            <div className="flex h-[54px] shrink-0 items-center justify-between px-4">
              <h2 className="text-[17px] font-medium text-[#444]">
                Your Cart ({totals.count} {totals.count === 1 ? "item" : "items"})
              </h2>
              <button type="button" autoFocus aria-label="Close cart" onClick={() => setCartOpen(false)} className="grid size-9 place-items-center rounded-full outline-none focus-visible:bg-black/10">
                <X className="size-6" strokeWidth={2.2} />
              </button>
            </div>
            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-white px-6 text-center">
                <motion.span initial={{ scale: 0.6, rotate: -15 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 10 }} className="grid size-20 place-items-center rounded-full bg-[#f0f0f0]">
                  <ShoppingBag className="size-8" aria-hidden="true" />
                </motion.span>
                <p className="text-2xl font-bold uppercase">Your cart is empty</p>
                <p className="text-sm text-[#777]">Pull something off the rail and it will show up here.</p>
                <Link href="/shop" onClick={() => setCartOpen(false)} className="inline-flex h-12 items-center rounded-lg bg-[#0b0b0b] px-8 text-sm font-bold tracking-wide text-white">
                  START SHOPPING
                </Link>
              </div>
            ) : (
              <>
                <div className="shrink-0">
                  <OfferBanner subtotal={totals.subtotal} discount={totals.discount} />
                  <OfferTrack milestones={milestones} subtotal={totals.subtotal} afterDiscount={totals.subtotal - totals.discount} />
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-2.5 pt-2.5 pb-5">
                  <ul className="space-y-2.5">
                    <AnimatePresence initial={false}>
                      {lines.map((line) => (
                        <DrawerLine key={line.key} line={line} />
                      ))}
                    </AnimatePresence>
                  </ul>
                  <CouponPanel subtotal={totals.subtotal} discount={totals.discount} />
                  <Suggestions lines={lines} />
                </div>
                <DrawerFooter lines={lines} totals={totals} />
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
