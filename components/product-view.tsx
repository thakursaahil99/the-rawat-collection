"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, Heart, Minus, Plus, Ruler, RotateCcw, Star, Truck, X } from "lucide-react";
import { AnimatePresence, motion, useAnimation, useInView } from "motion/react";

import { ProductImage } from "@/components/product-image";
import { useCatalog } from "@/components/catalog-provider";
import { findCategory, isSoldOut, stockLeft } from "@/lib/catalog";
import { formatPrice, type Product } from "@/lib/products";
import { addRecent, addToCart, flyToCart, setCartOpen, toggleWishlist, useWishlist } from "@/lib/store";
import { ctaClass, EASE } from "@/lib/ui";
import { cn } from "@/lib/utils";

function Accordion({ title, children, open: initial = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  const [open, setOpen] = React.useState(initial);
  return (
    <div className="border-b border-border">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center justify-between py-4 font-display text-sm font-bold tracking-widest uppercase">
        {title}
        <motion.span animate={{ rotate: open ? 180 : 0 }}>
          <ChevronDown className="size-4" aria-hidden="true" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
            <div className="pb-4 text-sm leading-relaxed text-muted-foreground">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex" aria-label={`Rated ${rating} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} aria-hidden="true" className={cn("size-4", i < Math.round(rating) ? "fill-foreground" : "text-muted-foreground")} />
      ))}
    </span>
  );
}

const SIZE_CHART = [
  ["XS", "86–91", "71–76"],
  ["S", "91–96", "76–81"],
  ["M", "96–101", "81–86"],
  ["L", "101–106", "86–91"],
  ["XL", "106–111", "91–96"],
  ["XXL", "111–116", "96–101"],
];

export function SizeGuide({ onClose }: { onClose: () => void }) {
  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Size guide"
        initial={{ y: 40, scale: 0.96 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 40, scale: 0.96 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="relative w-full max-w-md bg-background p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-extrabold uppercase italic">Size guide</h2>
          <button type="button" autoFocus aria-label="Close size guide" onClick={onClose} className="grid size-9 place-items-center transition-transform hover:rotate-90">
            <X className="size-5" />
          </button>
        </div>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="border-b-2 border-foreground text-left font-display tracking-widest uppercase">
              <th className="py-2">Size</th>
              <th className="py-2">Chest (cm)</th>
              <th className="py-2">Waist (cm)</th>
            </tr>
          </thead>
          <tbody>
            {SIZE_CHART.map(([size, chest, waist], i) => (
              <motion.tr key={size} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.04 }} className="border-b border-border">
                <td className="py-2 font-semibold">{size}</td>
                <td className="py-2 tabular-nums">{chest}</td>
                <td className="py-2 tabular-nums">{waist}</td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-xs text-muted-foreground">Measure around the fullest part of your chest. Between sizes? Size up for a relaxed fit.</p>
      </motion.div>
    </motion.div>
  );
}

export function ProductView({ product }: { product: Product }) {
  const [colorIndex, setColorIndex] = React.useState(0);
  const [size, setSize] = React.useState<string | null>(null);
  const [qty, setQty] = React.useState(1);
  const [added, setAdded] = React.useState(false);
  const [guide, setGuide] = React.useState(false);
  const [zoom, setZoom] = React.useState(false);
  const stage = React.useRef<HTMLDivElement>(null);
  const zoomLayer = React.useRef<HTMLDivElement>(null);
  const sizePicker = React.useRef<HTMLDivElement>(null);
  const buyRow = React.useRef<HTMLDivElement>(null);
  const buyRowVisible = useInView(buyRow);
  const shake = useAnimation();

  React.useEffect(() => addRecent(product.slug), [product.slug]);
  const wishlist = useWishlist();
  const saved = wishlist.includes(product.slug);
  const color = product.colors[colorIndex] ?? product.colors[0]!;
  const catalog = useCatalog();
  const category = findCategory(catalog, product.category);
  const { freeShippingOver, shippingFee, lowStockAt } = catalog.settings;
  const soldOut = isSoldOut(product);
  const left = size ? stockLeft(product, size) : Infinity;
  const maxQty = Math.max(1, Math.min(10, left));

  const add = () => {
    if (soldOut) return;
    if (!size) {
      sizePicker.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      shake.start({ x: [0, -10, 10, -8, 8, -4, 0], transition: { duration: 0.5 } });
      return;
    }
    flyToCart(stage.current);
    addToCart(product.slug, color.name, size, qty);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2000);
    window.setTimeout(() => setCartOpen(true), 250);
  };

  return (
    <section className="mx-auto grid max-w-7xl gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <div
          className={cn("relative overflow-hidden bg-[#eceeef]", zoom ? "cursor-zoom-out" : "lg:cursor-zoom-in")}
          onPointerMove={(event) => {
            if (event.pointerType !== "mouse" || !zoomLayer.current) return;
            const box = event.currentTarget.getBoundingClientRect();
            zoomLayer.current.style.transformOrigin = `${((event.clientX - box.left) / box.width) * 100}% ${((event.clientY - box.top) / box.height) * 100}%`;
          }}
          onPointerEnter={(event) => event.pointerType === "mouse" && setZoom(true)}
          onPointerLeave={() => setZoom(false)}
        >
          <div ref={zoomLayer} className={cn("relative px-[12%] pt-12 pb-8 transition-transform duration-500 ease-out", zoom && "scale-[1.8]")}>
            <span aria-hidden="true" className="absolute inset-x-6 top-12 h-2 rounded-full bg-linear-to-b from-zinc-300 via-zinc-400 to-zinc-600 shadow-[0_2px_3px_rgb(0_0_0/0.2)]" />
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={color.name}
                ref={stage}
                className="origin-top"
                initial={{ rotate: 14, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: -10, opacity: 0, transition: { duration: 0.2 } }}
                transition={{ rotate: { type: "spring", stiffness: 70, damping: 6 }, opacity: { duration: 0.3 } }}
              >
                <ProductImage product={product} color={color} priority sizes="(min-width: 1024px) 45vw, 90vw" className="-mt-1 mx-auto w-full max-w-md" />
              </motion.div>
            </AnimatePresence>
            {product.badge && (
              <span className={cn("absolute top-4 left-4 px-2.5 py-1 text-[11px] font-bold tracking-widest uppercase", product.badge === "Sale" ? "bg-[#d4341f] text-white" : "bg-foreground text-background")}>
                {product.badge}
              </span>
            )}
          </div>
          <span className={cn("pointer-events-none absolute right-3 bottom-3 hidden bg-background/90 px-2 py-1 text-[10px] font-bold tracking-widest uppercase transition-opacity lg:block", zoom && "opacity-0")}>
            Hover to zoom
          </span>
        </div>
        {product.colors.length > 1 && (
          <div className="mt-3 grid grid-cols-5 gap-2">
            {product.colors.map((option, i) => (
              <button
                key={option.name}
                type="button"
                aria-label={`Show ${option.name}`}
                onClick={() => setColorIndex(i)}
                className={cn("bg-[#eceeef] px-2 pt-2 transition-[outline-color,transform] outline-2 outline-offset-2 hover:-translate-y-0.5", i === colorIndex ? "outline outline-foreground" : "outline-transparent")}
              >
                <ProductImage product={product} color={option} sizes="10vw" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <nav aria-label="Breadcrumb" className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          <Link href="/" className="hover:text-foreground">Home</Link> /{" "}
          <Link href={`/shop/${product.category}`} className="hover:text-foreground">{category?.title}</Link>
        </nav>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }} className="mt-3 font-display text-5xl leading-[0.9] font-extrabold tracking-tight uppercase italic md:text-6xl">
          {product.name}
        </motion.h1>
        <div className="mt-3 flex items-center gap-2 text-sm">
          <Stars rating={product.rating} />
          <span className="font-semibold">{product.rating}</span>
          <span className="text-muted-foreground">({product.reviews} reviews)</span>
        </div>
        <p className="mt-4 text-2xl font-semibold tabular-nums">
          {product.compareAt && <span className="mr-3 text-lg font-normal text-muted-foreground line-through">{formatPrice(product.compareAt)}</span>}
          <span className={cn(product.compareAt && "text-[#d4341f]")}>{formatPrice(product.price)}</span>
          {product.compareAt && <span className="ml-3 bg-[#d4341f] px-2 py-0.5 align-middle text-xs font-bold text-white">-{Math.round((1 - product.price / product.compareAt) * 100)}%</span>}
        </p>
        <p className="mt-4 leading-relaxed text-muted-foreground">{product.description}</p>

        <div className="mt-6">
          <p className="text-sm">
            <span className="font-display font-bold tracking-widest uppercase">Colour:</span> {color.name}
          </p>
          <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
            {product.colors.map((option, i) => (
              <button
                key={option.name}
                type="button"
                role="radio"
                aria-checked={i === colorIndex}
                aria-label={option.name}
                onClick={() => setColorIndex(i)}
                className={cn("size-9 rounded-full ring-1 ring-black/15 ring-offset-2 ring-offset-background transition-transform hover:scale-110", i === colorIndex && "ring-2 ring-foreground")}
                style={{ backgroundColor: option.swatch }}
              />
            ))}
          </div>
        </div>

        <motion.div ref={sizePicker} animate={shake} className="mt-6 scroll-mt-32">
          <div className="flex items-center justify-between">
            <p className="font-display text-sm font-bold tracking-widest uppercase">
              Size {!size && !soldOut && <span className="ml-2 font-sans text-xs font-normal tracking-normal text-muted-foreground normal-case">Select a size</span>}
              {size && left <= lowStockAt && <span className="ml-2 font-sans text-xs font-semibold tracking-normal text-[#d4341f] normal-case">Only {left} left</span>}
            </p>
            <button type="button" onClick={() => setGuide(true)} className="flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4">
              <Ruler className="size-3.5" aria-hidden="true" /> Size guide
            </button>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6" role="radiogroup" aria-label="Size">
            {product.sizes.map((option) => {
              const out = stockLeft(product, option) <= 0;
              return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={size === option}
                disabled={out}
                aria-label={out ? `${option}, sold out` : option}
                onClick={() => { setSize(option); setQty((current) => Math.min(current, Math.max(1, Math.min(10, stockLeft(product, option))))); }}
                className={cn("relative h-12 overflow-hidden border text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:bg-muted/60 disabled:text-muted-foreground disabled:line-through", size === option ? "border-foreground text-background" : "border-border hover:border-foreground disabled:hover:border-border")}
              >
                {size === option && <motion.span layoutId={`size-${product.slug}`} className="absolute inset-0 bg-foreground" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
                <span className="relative">{option}</span>
              </button>
              );
            })}
          </div>
        </motion.div>

        <div ref={buyRow} className="mt-6 flex gap-3">
          <div className="flex items-center border border-border">
            <button type="button" aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))} className="grid size-12 place-items-center hover:bg-muted">
              <Minus className="size-4" />
            </button>
            <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">{qty}</span>
            <button type="button" aria-label="Increase quantity" onClick={() => setQty(Math.min(maxQty, qty + 1))} className="grid size-12 place-items-center hover:bg-muted">
              <Plus className="size-4" />
            </button>
          </div>
          <button type="button" onClick={add} disabled={soldOut} className={cn(ctaClass, "flex-1 disabled:cursor-not-allowed disabled:opacity-40")}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={String(added)} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }}>
                {soldOut ? "Sold out" : added ? "Added ✓" : "Add to bag →"}
              </motion.span>
            </AnimatePresence>
          </button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
            aria-pressed={saved}
            onClick={() => toggleWishlist(product.slug)}
            className="grid size-12 place-items-center border border-foreground"
          >
            <motion.span key={String(saved)} initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}>
              <Heart className={cn("size-5", saved && "fill-[#d4341f] text-[#d4341f]")} />
            </motion.span>
          </motion.button>
        </div>

        <ul className="mt-6 space-y-2 text-sm">
          <li className="flex items-center gap-3">
            <Truck className="size-4" aria-hidden="true" />
            Free delivery on orders over {formatPrice(freeShippingOver)}
          </li>
          <li className="flex items-center gap-3">
            <RotateCcw className="size-4" aria-hidden="true" />
            Free 30-day returns and exchanges
          </li>
        </ul>

        <div className="mt-8 border-t border-border">
          <Accordion title="Details" open>
            <ul className="list-disc space-y-1 pl-5">
              {product.details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          </Accordion>
          <Accordion title="Size & fit">
            Model is 185 cm and wears size M. If you are between sizes, size up for a relaxed fit or down for a closer one.
          </Accordion>
          <Accordion title="Delivery & returns">
            Delivered in 3–5 working days. Orders over {formatPrice(freeShippingOver)} ship free; otherwise delivery is {formatPrice(shippingFee)}. Return anything unworn within 30 days.
          </Accordion>
        </div>
      </div>

      <AnimatePresence>{guide && <SizeGuide onClose={() => setGuide(false)} />}</AnimatePresence>

      <AnimatePresence>
        {!buyRowVisible && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.35, ease: EASE }}
            className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur lg:hidden"
          >
            <span className="size-8 shrink-0 rounded-full ring-1 ring-black/15" style={{ backgroundColor: color.swatch }} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{product.name}</p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {formatPrice(product.price)} · {size ? `Size ${size}` : "Pick a size"}
              </p>
            </div>
            <button type="button" onClick={add} className="h-11 shrink-0 bg-foreground px-5 font-display text-sm font-bold tracking-widest text-background uppercase">
              {soldOut ? "Sold out" : added ? "Added ✓" : "Add to bag"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
