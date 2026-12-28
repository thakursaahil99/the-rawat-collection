"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, BadgePercent, Check, ChevronDown, ChevronRight, Gift, Minus, Plus, ReceiptText, ShoppingBag, Tag, Trash2, Truck, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { ProductImage } from "@/components/product-image";
import { useCatalog } from "@/components/catalog-provider";
import { findProduct, findPromo, isSoldOut, stockLeft } from "@/lib/catalog";
import { formatPrice, type Product } from "@/lib/products";
import { addToCart, cartTotals, changeSize, removeLine, setCartOpen, setPromo, setQty, useCart, usePromo, useUI, type CartLine } from "@/lib/store";
import { ctaClass, EASE } from "@/lib/ui";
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

type Milestone = { at: number; reward: string; message: string; reached: boolean; icon: "ship" | "promo" };

/** Offer milestones from the store's real rules: free delivery and promo codes with a minimum bag value. */
function useMilestones(subtotal: number, afterDiscount: number) {
  const { settings } = useCatalog();
  const list: Milestone[] = [];
  if (settings.freeShippingOver > 0) {
    list.push({ at: settings.freeShippingOver, reward: "Free delivery", message: "free delivery", reached: subtotal > 0 && afterDiscount >= settings.freeShippingOver, icon: "ship" });
  }
  for (const promo of settings.promoCodes) {
    if (!promo.minSubtotal) continue;
    list.push({ at: promo.minSubtotal, reward: `${promo.percent}% off`, message: `${promo.percent}% off with code ${promo.code}`, reached: subtotal >= promo.minSubtotal, icon: "promo" });
  }
  return list.sort((a, b) => a.at - b.at).slice(0, 4);
}

function OfferTrack({ subtotal, afterDiscount }: { subtotal: number; afterDiscount: number }) {
  const milestones = useMilestones(subtotal, afterDiscount);
  if (milestones.length === 0) return null;
  const next = milestones.find((item) => !item.reached);
  const positions = milestones.map((_, i) => ((i + 1) / milestones.length) * 100);
  let fill = 100;
  for (let i = 0; i < milestones.length; i++) {
    const from = i ? milestones[i - 1].at : 0;
    const start = i ? positions[i - 1] : 0;
    if (subtotal < milestones[i].at) {
      fill = start + ((subtotal - from) / (milestones[i].at - from)) * (positions[i] - start);
      break;
    }
  }
  const short = next ? Math.max(0, next.at - (next.icon === "ship" ? afterDiscount : subtotal)) : 0;
  return (
    <div className="bg-background px-4 pt-3 pb-4">
      <p className="text-center text-[13px] leading-snug" aria-live="polite">
        {next ? (
          <>Add items worth <strong className="tabular-nums">{formatPrice(short)}</strong> more to unlock <strong>{next.message}</strong></>
        ) : (
          <strong>You&apos;ve unlocked every offer 🎉</strong>
        )}
      </p>
      <div className="relative mx-10 mt-9 mb-7 h-1.5 rounded-full bg-muted">
        <motion.div className="absolute inset-y-0 left-0 rounded-full bg-foreground" initial={false} animate={{ width: `${Math.max(0, Math.min(100, fill))}%` }} transition={{ duration: 0.8, ease: EASE }} />
        {milestones.map((item, i) => {
          const Icon = item.icon === "ship" ? Truck : BadgePercent;
          return (
            <div key={`${item.at}-${item.reward}`} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: `${positions[i]}%` }}>
              <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[11px] whitespace-nowrap text-muted-foreground tabular-nums">{formatPrice(item.at)}</span>
              <motion.span
                initial={false}
                animate={item.reached ? { scale: [1, 1.25, 1], backgroundColor: "#111111", color: "#ffffff" } : { scale: 1, backgroundColor: "#ffffff", color: "#71717a" }}
                transition={{ duration: 0.45 }}
                className="grid size-6 place-items-center rounded-full border border-foreground/30"
              >
                {item.reached ? <Check className="size-3.5" aria-hidden="true" /> : <Icon className="size-3.5" aria-hidden="true" />}
              </motion.span>
              <span className={cn("absolute top-7 left-1/2 -translate-x-1/2 text-[11px] whitespace-nowrap", item.reached ? "font-semibold text-foreground" : "text-muted-foreground")}>{item.reward}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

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
      className="flex gap-3 rounded-lg border border-border bg-background p-3"
    >
      <Link href={`/product/${product.slug}`} onClick={() => setCartOpen(false)} className="w-[68px] shrink-0 rounded-md bg-[#eceeef] px-1.5 pt-1.5">
        <ProductImage product={product} color={color} sizes="80px" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={`/product/${product.slug}`} onClick={() => setCartOpen(false)} className="line-clamp-2 text-sm leading-snug hover:underline">
              {product.name}
            </Link>
            <p className="mt-0.5 text-xs text-muted-foreground">{line.color}</p>
          </div>
          <div className="shrink-0 text-right text-sm tabular-nums">
            {off > 0 && <p className="text-xs text-muted-foreground line-through">{formatPrice(product.compareAt! * line.qty)}</p>}
            <p className="font-semibold">{formatPrice(product.price * line.qty)}</p>
            {off > 0 && <p className="text-xs font-semibold text-emerald-700">({off}% OFF)</p>}
          </div>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <label className="relative">
            <span className="sr-only">Size for {product.name}</span>
            <select
              value={line.size}
              onChange={(event) => changeSize(line.key, event.target.value)}
              className="h-8 appearance-none rounded-md border border-border bg-background py-0 pr-7 pl-2.5 text-xs font-semibold outline-none focus:border-foreground"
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
            <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2" aria-hidden="true" />
          </label>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-md border border-border bg-muted/40">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQty(line.key, line.qty - 1)} className="grid size-7 place-items-center hover:bg-muted">
                <Minus className="size-3" />
              </button>
              <motion.span key={line.qty} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-6 text-center text-xs font-semibold tabular-nums">
                {line.qty}
              </motion.span>
              <button type="button" aria-label="Increase quantity" disabled={line.qty >= Math.min(10, left)} onClick={() => setQty(line.key, line.qty + 1)} className="grid size-7 place-items-center hover:bg-muted disabled:opacity-30">
                <Plus className="size-3" />
              </button>
            </div>
            <button type="button" aria-label={`Remove ${product.name}`} onClick={() => removeLine(line.key)} className="grid size-7 place-items-center text-foreground transition-colors hover:text-[#d4341f]">
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </motion.li>
  );
}

function CouponPanel({ subtotal, discount }: { subtotal: number; discount: number }) {
  const catalog = useCatalog();
  const promo = usePromo();
  const codes = catalog.settings.promoCodes;
  const [typing, setTyping] = React.useState(false);
  const [allOpen, setAllOpen] = React.useState(false);
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState("");
  const applied = findPromo(catalog, promo);
  const usable = codes.filter((item) => subtotal >= (item.minSubtotal ?? 0));
  const best = [...usable].sort((a, b) => b.percent - a.percent)[0];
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
  const isApplied = applied && discount > 0;

  return (
    <div className="divide-y divide-border rounded-lg border border-border bg-background">
      <div className="p-3">
        <div className="flex items-center gap-3">
          <span className={cn("grid size-9 shrink-0 place-items-center rounded-md", isApplied ? "bg-emerald-100 text-emerald-800" : "bg-emerald-50 text-emerald-700")}>
            {isApplied ? <BadgeCheck className="size-4" aria-hidden="true" /> : <Tag className="size-4" aria-hidden="true" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-sm font-semibold">{shown.code}{isApplied && <span className="ml-2 font-sans text-xs font-semibold text-emerald-700">Applied</span>}</p>
            <p className={cn("truncate text-xs", short(shown) > 0 ? "text-amber-800" : "text-emerald-700")}>
              {isApplied
                ? `You're saving ${formatPrice(discount)} on this order`
                : short(shown) > 0
                  ? `Add ${formatPrice(short(shown))} more to use it`
                  : `${shown.percent}% off · save ${formatPrice(saving(shown))} on this order`}
            </p>
          </div>
          {applied ? (
            <button type="button" onClick={() => setPromo("")} className="h-8 rounded-md border border-border px-3 text-xs font-bold hover:border-foreground">Remove</button>
          ) : (
            <button type="button" disabled={short(shown) > 0} onClick={() => apply(shown.code)} className="h-8 rounded-md bg-foreground px-3.5 text-xs font-bold text-background transition-opacity hover:opacity-85 disabled:opacity-40">Apply</button>
          )}
        </div>
        <button type="button" aria-expanded={typing} onClick={() => setTyping((open) => !open)} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold">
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
              <div className="mt-2 flex gap-2">
                <input aria-label="Coupon code" value={code} onChange={(event) => { setCode(event.target.value); setError(""); }} placeholder="Enter code" className="h-9 min-w-0 flex-1 rounded-md border border-border px-3 text-sm uppercase outline-none focus:border-foreground" />
                <button type="submit" className="h-9 rounded-md bg-foreground px-4 text-xs font-bold text-background">Apply</button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
        {error && <p role="alert" className="mt-1.5 text-xs font-semibold text-[#d4341f]">{error}</p>}
      </div>
      <div>
        <button type="button" aria-expanded={allOpen} onClick={() => setAllOpen((open) => !open)} className="flex w-full items-center gap-3 p-3 text-left">
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-muted"><Gift className="size-4" aria-hidden="true" /></span>
          <span className="flex-1">
            <span className="block text-sm font-semibold">View all offers</span>
            <span className="block text-xs text-muted-foreground">Coupons · delivery offers</span>
          </span>
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-foreground px-1.5 text-[11px] font-bold text-background">{codes.length}</span>
          <ChevronRight className={cn("size-4 transition-transform", allOpen && "rotate-90")} aria-hidden="true" />
        </button>
        <AnimatePresence initial={false}>
          {allOpen && (
            <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-3">
              {codes.map((item) => (
                <li key={item.code} className="flex items-center gap-3 border-t border-dashed border-border py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm"><span className="font-mono font-semibold">{item.code}</span> · {item.percent}% off</p>
                    <p className="text-xs text-muted-foreground">{item.minSubtotal ? `On bags over ${formatPrice(item.minSubtotal)}` : "On any order"}</p>
                  </div>
                  {promo === item.code ? (
                    <span className="text-xs font-bold text-emerald-700">Applied</span>
                  ) : short(item) > 0 ? (
                    <span className="text-right text-[11px] text-muted-foreground">Add {formatPrice(short(item))}</span>
                  ) : (
                    <button type="button" onClick={() => apply(item.code)} className="h-7 rounded-md border border-foreground px-3 text-xs font-bold hover:bg-foreground hover:text-background">Apply</button>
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
    <li className="flex w-[250px] shrink-0 snap-start gap-3 rounded-lg border border-border bg-background p-2.5">
      <Link href={`/product/${product.slug}`} onClick={() => setCartOpen(false)} className="relative w-[72px] shrink-0 self-start rounded-md bg-[#eceeef] px-1.5 pt-1.5 pb-4">
        <ProductImage product={product} color={product.colors[0]} sizes="80px" />
        {off > 0 && <span className="absolute inset-x-1 bottom-1 rounded-sm bg-foreground py-0.5 text-center text-[10px] font-bold text-background">{off}% off</span>}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <Link href={`/product/${product.slug}`} onClick={() => setCartOpen(false)} className="line-clamp-2 text-sm leading-snug hover:underline">{product.name}</Link>
        <p className="mt-1 text-sm tabular-nums">
          {off > 0 && <span className="mr-1.5 text-xs text-muted-foreground line-through">{formatPrice(product.compareAt!)}</span>}
          <span className="font-semibold">{formatPrice(product.price)}</span>
        </p>
        <div className="mt-auto pt-2">
          <AnimatePresence mode="wait" initial={false}>
            {picking ? (
              <motion.div key="sizes" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-wrap gap-1" role="group" aria-label={`Choose a size for ${product.name}`}>
                {open.map((size) => (
                  <button key={size} type="button" onClick={() => add(size)} className="h-7 min-w-7 rounded border border-border px-1.5 text-[11px] font-semibold hover:border-foreground hover:bg-foreground hover:text-background">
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
                className={cn("h-8 w-full rounded-md border text-xs font-bold transition-colors", added ? "border-emerald-700 bg-emerald-700 text-white" : "border-foreground hover:bg-foreground hover:text-background")}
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
    <section aria-label="You may also like" className="rounded-lg border border-border bg-background py-3">
      <h3 className="px-3 text-sm font-semibold">You may also like…</h3>
      <ul className="mt-2.5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3 pb-1 [scrollbar-width:thin]">
        {picks.map(({ product }) => (
          <SuggestionCard key={product.slug} product={product} />
        ))}
      </ul>
    </section>
  );
}

function OfferBanner({ subtotal, discount }: { subtotal: number; discount: number }) {
  const catalog = useCatalog();
  const promo = usePromo();
  const applied = findPromo(catalog, promo);
  const best = [...catalog.settings.promoCodes].filter((item) => subtotal >= (item.minSubtotal ?? 0)).sort((a, b) => b.percent - a.percent)[0];
  const better = best && (!applied || best.percent > applied.percent || discount === 0) ? best : undefined;
  if (applied && discount > 0 && !better) {
    return <p className="bg-foreground px-4 py-3 text-center text-sm font-semibold text-background">{applied.code} applied · you&apos;re saving {formatPrice(discount)} 🎉</p>;
  }
  if (better) {
    return (
      <button type="button" onClick={() => setPromo(better.code)} className="block w-full bg-foreground px-4 py-3 text-center text-sm font-semibold text-background transition-opacity hover:opacity-90">
        Unlock an EXTRA {better.percent}% OFF with code {better.code} <span className="ml-1 underline underline-offset-2">Apply</span>
      </button>
    );
  }
  const text = catalog.settings.promos[0];
  return text ? <p className="bg-foreground px-4 py-3 text-center text-sm font-semibold text-background">{text}</p> : null;
}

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
    <div className="relative shrink-0 border-t border-border bg-background px-4 pt-4 pb-3 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.2)]">
      <AnimatePresence>
        {saved > 0 && (
          <motion.p
            key={saved}
            initial={{ y: 6, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-t-md bg-foreground px-6 py-0.5 text-[11px] font-bold whitespace-nowrap text-background"
          >
            {formatPrice(saved)} saved so far!
          </motion.p>
        )}
      </AnimatePresence>
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between gap-3 text-left">
        <span className="flex items-center gap-2 text-base font-semibold">
          <ReceiptText className="size-5" aria-hidden="true" />
          Estimated total
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </span>
        <span className="text-right tabular-nums">
          {before > totals.total && <span className="mr-1.5 text-xs text-muted-foreground line-through">{formatPrice(before)}</span>}
          <span className="text-xl font-bold">{formatPrice(totals.total)}</span>
          {offPct > 0 && <span className="block text-xs font-semibold text-emerald-700">({offPct}% OFF)</span>}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.dl initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-1 overflow-hidden text-sm">
            <div className="mt-3 flex justify-between"><dt>MRP total</dt><dd className="tabular-nums">{formatPrice(mrp)}</dd></div>
            {markdown > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount on MRP</dt><dd className="tabular-nums">−{formatPrice(markdown)}</dd></div>}
            {totals.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Coupon {promo}</dt><dd className="tabular-nums">−{formatPrice(totals.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery</dt><dd className="tabular-nums">{totals.shipping ? formatPrice(totals.shipping) : "Free"}</dd></div>
            <div className="flex justify-between border-t border-border pt-1 font-semibold"><dt>To pay</dt><dd className="tabular-nums">{formatPrice(totals.total)}</dd></div>
          </motion.dl>
        )}
      </AnimatePresence>
      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
        <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-1">
          <Truck className="size-3.5" aria-hidden="true" />
          {totals.shipping ? `Incl. ${formatPrice(totals.shipping)} delivery` : "Free delivery"}
        </span>
        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-1 text-emerald-800">
          <Check className="size-3.5" aria-hidden="true" />
          Pay on delivery · cash or UPI
        </span>
      </div>
      <Link href="/checkout" onClick={() => setCartOpen(false)} className="group mt-3 flex h-14 items-center justify-between rounded-lg bg-foreground px-5 text-background transition-transform active:scale-[0.99]">
        <span>
          <span className="block font-display text-lg leading-none font-bold tracking-widest uppercase">Checkout</span>
          <span className="mt-1 block text-[11px] text-background/70">{totals.count} {totals.count === 1 ? "item" : "items"} · 30-day free returns</span>
        </span>
        <span className="flex items-center gap-2 text-sm font-semibold tabular-nums">
          {formatPrice(totals.total)}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </span>
      </Link>
      <Link href="/cart" onClick={() => setCartOpen(false)} className="mt-2 block text-center text-[11px] font-semibold tracking-widest text-muted-foreground uppercase hover:text-foreground">
        View full bag
      </Link>
    </div>
  );
}

export function CartDrawer() {
  const { cartOpen } = useUI();
  const lines = useCart();
  const catalog = useCatalog();
  const totals = cartTotals(lines, catalog, usePromo());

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
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your cart"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.5, ease: EASE }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[420px] flex-col bg-[#f3f3f4] shadow-2xl"
          >
            <div className="flex h-14 shrink-0 items-center justify-between bg-[#f3f3f4] px-4">
              <h2 className="font-display text-lg font-bold tracking-wide uppercase">
                Your cart <span className="font-sans text-sm font-normal text-muted-foreground normal-case">({totals.count} {totals.count === 1 ? "item" : "items"})</span>
              </h2>
              <button type="button" autoFocus aria-label="Close cart" onClick={() => setCartOpen(false)} className="grid size-9 place-items-center transition-transform hover:rotate-90">
                <X className="size-5" />
              </button>
            </div>
            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-background px-6 text-center">
                <motion.span initial={{ scale: 0.6, rotate: -15 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 10 }} className="grid size-20 place-items-center rounded-full bg-muted">
                  <ShoppingBag className="size-8" aria-hidden="true" />
                </motion.span>
                <p className="font-display text-2xl font-bold uppercase">Your cart is empty</p>
                <p className="text-sm text-muted-foreground">Pull something off the rail and it will show up here.</p>
                <Link href="/shop" onClick={() => setCartOpen(false)} className={ctaClass}>
                  Start shopping →
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto overscroll-contain">
                  <OfferBanner subtotal={totals.subtotal} discount={totals.discount} />
                  <OfferTrack subtotal={totals.subtotal} afterDiscount={totals.subtotal - totals.discount} />
                  <div className="space-y-3 p-3">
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
