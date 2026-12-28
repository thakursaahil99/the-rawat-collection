"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgePercent, Banknote, Check, ChevronRight, Heart, LoaderCircle, Minus, Plus, Ruler, Truck, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { useCatalog } from "@/components/catalog-provider";
import { narrow } from "@/components/narrow-font";
import { ProductImage } from "@/components/product-image";
import { SizeGuide } from "@/components/product-view";
import { findProduct, stockLeft } from "@/lib/catalog";
import { formatPrice, type Product } from "@/lib/products";
import { addToCart, flyToCart, setCartOpen, setPromo, setQuickView, toggleWishlist, usePromo, useUI, useWishlist } from "@/lib/store";
import { cn } from "@/lib/utils";

const SLIDE = [0.1, 0.2, 0.5, 1] as const;

type Offer = { tag: string; title: string; text: string; icon: "promo" | "ship" | "cod"; code?: string };

/** Rotating black offer cards with story-style progress bars, built from the shop's real offers. */
function SpecialOffers() {
  const { settings } = useCatalog();
  const promo = usePromo();
  const offers: Offer[] = [
    ...settings.promoCodes.map((item) => ({
      tag: "Coupons",
      title: `Get ${item.percent}% off with "${item.code}"`,
      text: item.minSubtotal ? `On orders above ${formatPrice(item.minSubtotal)}` : "On all orders",
      icon: "promo" as const,
      code: item.code,
    })),
    ...(settings.freeShippingOver > 0 ? [{ tag: "Free delivery", title: `Free delivery over ${formatPrice(settings.freeShippingOver)}`, text: "Packed in 1–2 days, delivered in 3–5", icon: "ship" as const }] : []),
    { tag: "Pay on delivery", title: "Cash or UPI at your door", text: "No advance payment needed", icon: "cod" },
  ];
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  React.useEffect(() => {
    if (paused || offers.length < 2) return;
    const id = window.setTimeout(() => setIndex((value) => (value + 1) % offers.length), 3500);
    return () => window.clearTimeout(id);
  }, [index, paused, offers.length]);
  const offer = offers[index % offers.length];
  const Icon = offer.icon === "promo" ? BadgePercent : offer.icon === "ship" ? Truck : Banknote;
  const applied = offer.code && promo === offer.code;

  return (
    <div className="mt-5 rounded-lg border border-[#e3e3e3] px-3 pt-2.5 pb-3" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
      <div className="flex items-center justify-between text-[13px]">
        <span className="font-semibold text-[#777]">Special Offers</span>
        <span className="text-[#888]">{offers.length} offers</span>
      </div>
      <div className="relative mt-3">
        <AnimatePresence mode="wait" initial={false}>
          <motion.button
            key={index}
            type="button"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.3 }}
            onClick={() => (offer.code ? setPromo(offer.code) : setIndex((value) => (value + 1) % offers.length))}
            className="relative flex w-full items-center gap-3 rounded-md bg-[#0b0b0b] px-3 pt-3.5 pb-2.5 text-left text-white"
          >
            <span className="absolute -top-2 left-10 rounded-sm bg-[#8a8a8a] px-3 text-[12px] leading-[16px] font-medium">{offer.tag}</span>
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#f5a524] text-[#0b0b0b]">
              <Icon className="size-3.5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-bold">{offer.title}</span>
              <span className="block truncate text-[13px] text-white/80">{applied ? "Applied to your cart ✓" : offer.code ? `${offer.text} · tap to apply` : offer.text}</span>
            </span>
            <span className="grid size-[26px] shrink-0 place-items-center rounded-md bg-white text-[#0b0b0b]">
              {applied ? <Check className="size-4" aria-hidden="true" /> : <ChevronRight className="size-4" aria-hidden="true" />}
            </span>
          </motion.button>
        </AnimatePresence>
      </div>
      <div className="mt-2 flex gap-2" aria-hidden="true">
        {offers.map((item, i) => (
          <span key={item.title} className="h-[3px] flex-1 overflow-hidden rounded-full bg-[#d9d9d9]">
            <motion.span
              key={`${index}-${paused}`}
              className="block h-full bg-[#0b0b0b]"
              initial={{ width: i < index ? "100%" : "0%" }}
              animate={{ width: i < index ? "100%" : i === index ? (paused ? "35%" : "100%") : "0%" }}
              transition={{ duration: i === index && !paused ? 3.5 : 0, ease: "linear" }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}

function Options({ product, initialColor }: { product: Product; initialColor?: string }) {
  const router = useRouter();
  const { settings } = useCatalog();
  const wishlist = useWishlist();
  const saved = wishlist.includes(product.slug);
  const firstOpen = product.sizes.find((size) => stockLeft(product, size) > 0) ?? product.sizes[0];
  const [colorName, setColorName] = React.useState(initialColor && product.colors.some((c) => c.name === initialColor) ? initialColor : product.colors[0]?.name);
  const [size, setSize] = React.useState(firstOpen);
  const [qty, setQty] = React.useState(1);
  const [busy, setBusy] = React.useState<"cart" | "buy" | null>(null);
  const [guide, setGuide] = React.useState(false);
  const imageRef = React.useRef<HTMLDivElement>(null);
  const color = product.colors.find((c) => c.name === colorName) ?? product.colors[0];
  const left = stockLeft(product, size);
  const soldOut = left <= 0;
  const off = product.compareAt && product.compareAt > product.price ? Math.round((1 - product.price / product.compareAt) * 100) : 0;
  const gallery = [color, ...product.colors.filter((c) => c.name !== color.name)];

  const add = (then: "cart" | "buy") => {
    if (soldOut || busy) return;
    setBusy(then);
    if (then === "cart") flyToCart(imageRef.current);
    addToCart(product.slug, color.name, size, Math.min(qty, left));
    window.setTimeout(() => {
      if (then === "cart") setCartOpen(true);
      else {
        setQuickView(null);
        router.push("/checkout");
      }
    }, 350);
  };

  return (
    <>
      {/* Desktop gallery: every colourway, stacked, beside the panel. */}
      <motion.div
        initial={{ x: 80, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 80, opacity: 0 }}
        transition={{ duration: 0.35, ease: SLIDE, delay: 0.05 }}
        className="hidden h-full w-[420px] shrink-0 space-y-2.5 overflow-y-auto overscroll-contain bg-white p-2.5 [scrollbar-width:none] lg:block"
      >
        {gallery.map((option, i) => (
          <button
            key={option.name}
            type="button"
            onClick={() => setColorName(option.name)}
            aria-label={`Show ${option.name}`}
            className={cn("block w-full bg-[#eceeef] px-14 pt-10 pb-8 transition-opacity", i > 0 && "opacity-90 hover:opacity-100")}
          >
            <div ref={i === 0 ? imageRef : undefined}>
              <ProductImage product={product} color={option} sizes="320px" priority={i === 0} />
            </div>
          </button>
        ))}
      </motion.div>

      <div className="flex h-full w-full flex-col bg-white sm:w-[480px]">
        <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-[#e6e6e6] px-[30px]">
          <h2 className="text-[15px] font-medium tracking-[0.16em] text-[#333] uppercase">Select options</h2>
          <button type="button" autoFocus aria-label="Close" onClick={() => setQuickView(null)} className="grid size-9 place-items-center rounded-full outline-none focus-visible:bg-black/10">
            <X className="size-5" strokeWidth={1.6} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-[30px] pt-7 pb-8">
          {/* Phone gallery: swipe through the colourways. */}
          <div className="-mx-[30px] mb-5 flex snap-x snap-mandatory gap-2 overflow-x-auto px-[30px] [scrollbar-width:none] lg:hidden">
            {gallery.map((option, i) => (
              <button key={option.name} type="button" onClick={() => setColorName(option.name)} aria-label={`Show ${option.name}`} className="w-[62%] shrink-0 snap-start bg-[#eceeef] px-8 pt-6 pb-4">
                <div ref={i === 0 ? (node) => { if (window.matchMedia("(max-width: 1023px)").matches) imageRef.current = node; } : undefined}>
                  <ProductImage product={product} color={option} sizes="240px" />
                </div>
              </button>
            ))}
          </div>

          <div className="flex items-start justify-between gap-4">
            <h3 className="text-[28px] leading-[1.15] font-normal tracking-tight text-[#3a3a3a] uppercase">{product.name}</h3>
            <motion.button
              type="button"
              whileTap={{ scale: 0.8 }}
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              aria-pressed={saved}
              onClick={() => toggleWishlist(product.slug)}
              className="mt-1 grid size-8 shrink-0 place-items-center"
            >
              <Heart className={cn("size-[22px]", saved && "fill-[#d4341f] text-[#d4341f]")} strokeWidth={1.6} />
            </motion.button>
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[19px] tabular-nums">
            {off > 0 && <span className="text-[#9a9a9a] line-through">{formatPrice(product.compareAt!)}</span>}
            <span className={cn(off > 0 ? "text-[#d4341f]" : "text-[#222]")}>{formatPrice(product.price)}</span>
            {off > 0 && <span className="rounded-md bg-[#d4341f] px-2.5 py-1 text-[11px] font-bold text-white">SAVE {off}%</span>}
          </p>
          <p className="mt-1 text-[12px] text-[#666]">
            <span className="underline underline-offset-2">{settings.freeShippingOver > 0 ? `Free delivery over ${formatPrice(settings.freeShippingOver)}` : "Delivery"}</span> · Prices include GST.
          </p>

          {product.colors.length > 1 && (
            <div className="mt-6">
              <p className="text-[13px] font-semibold text-[#222] uppercase">
                Colour: <span className="font-normal normal-case">{color.name}</span>
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2" role="radiogroup" aria-label="Colour">
                {product.colors.map((option) => (
                  <button
                    key={option.name}
                    type="button"
                    role="radio"
                    aria-checked={option.name === color.name}
                    aria-label={option.name}
                    title={option.name}
                    onClick={() => setColorName(option.name)}
                    className={cn("size-9 rounded-full border-2 p-[3px] transition-colors", option.name === color.name ? "border-[#111]" : "border-transparent hover:border-[#bbb]")}
                  >
                    <span className="block size-full rounded-full ring-1 ring-black/10" style={{ background: option.swatch }} />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between">
            <p className="text-[13px] font-semibold text-[#222] uppercase">
              Size: <span className="font-normal">{size}</span>
            </p>
            <button type="button" onClick={() => setGuide(true)} className="inline-flex items-center gap-1.5 text-[13px] text-[#222] hover:underline">
              <Ruler className="size-3.5" aria-hidden="true" /> Sizing guide
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap" role="radiogroup" aria-label="Size">
            {product.sizes.map((option) => {
              const out = stockLeft(product, option) <= 0;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={option === size}
                  aria-label={out ? `${option}, sold out` : option}
                  disabled={out}
                  onClick={() => {
                    setSize(option);
                    setQty((value) => Math.min(value, Math.max(1, stockLeft(product, option))));
                  }}
                  className={cn(
                    "relative -mr-px -mb-px h-[47px] min-w-[47px] border px-2 text-[13px] transition-colors",
                    option === size ? "z-10 border-[#111] text-[#111]" : "border-[#e3e3e3] text-[#333] hover:z-10 hover:border-[#999]",
                    out && "cursor-not-allowed text-[#bbb] [background:linear-gradient(to_top_right,transparent_calc(50%-0.5px),#d6d6d6_50%,transparent_calc(50%+0.5px))]",
                  )}
                >
                  {option}
                </button>
              );
            })}
          </div>
          {!soldOut && left <= settings.lowStockAt && <p className="mt-2 text-[13px] font-semibold text-amber-700">Hurry, only {left} left in {size}</p>}

          <div className="mt-6 flex gap-2.5">
            <div className="flex h-12 w-[86px] shrink-0 items-center justify-between rounded-md border border-[#111] px-2">
              <button type="button" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty((value) => Math.max(1, value - 1))} className="grid size-6 place-items-center text-[#555] disabled:opacity-30">
                <Minus className="size-3" />
              </button>
              <motion.span key={qty} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-[14px] tabular-nums">
                {qty}
              </motion.span>
              <button type="button" aria-label="Increase quantity" disabled={qty >= Math.min(10, left)} onClick={() => setQty((value) => Math.min(10, value + 1))} className="grid size-6 place-items-center text-[#555] disabled:opacity-30">
                <Plus className="size-3" />
              </button>
            </div>
            <button
              type="button"
              disabled={soldOut || busy !== null}
              onClick={() => add("cart")}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-md border border-[#111] text-[17px] text-[#111] uppercase transition-colors hover:bg-[#111] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy === "cart" ? <LoaderCircle className="size-5 animate-spin" aria-label="Adding" /> : soldOut ? "Sold out" : "Add to cart"}
            </button>
          </div>
          <button
            type="button"
            disabled={soldOut || busy !== null}
            onClick={() => add("buy")}
            className="mt-2.5 flex h-11 w-full items-center justify-center rounded-md bg-[#141414] text-[15px] font-semibold text-white uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy === "buy" ? <LoaderCircle className="size-5 animate-spin" aria-label="Going to checkout" /> : "Buy it now"}
          </button>

          <SpecialOffers />

          <Link href={`/product/${product.slug}`} onClick={() => setQuickView(null)} className="mt-6 inline-flex items-center gap-1 text-[14px] text-[#222] underline underline-offset-4 hover:no-underline">
            View full details <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <AnimatePresence>{guide && <SizeGuide onClose={() => setGuide(false)} />}</AnimatePresence>
    </>
  );
}

/** Bonkers-style "Select options" drawer that product cards open instead of adding straight to the bag. */
export function QuickAddDrawer() {
  const { quickView } = useUI();
  const catalog = useCatalog();
  const product = quickView ? findProduct(catalog, quickView.slug) : undefined;

  React.useEffect(() => {
    if (!product) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && !document.querySelector("[aria-label='Size guide']") && setQuickView(null);
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [product]);

  return (
    <AnimatePresence>
      {product && (
        <>
          <motion.div
            key="shade"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[3px]"
            onClick={() => setQuickView(null)}
          />
          <motion.aside
            key={product.slug}
            role="dialog"
            aria-modal="true"
            aria-label={`Select options for ${product.name}`}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.3, ease: SLIDE }}
            className={cn(narrow.className, "pointer-events-none fixed inset-y-0 right-0 z-50 flex w-full justify-end text-[#222] sm:w-auto [&>*]:pointer-events-auto")}
          >
            <Options product={product} initialColor={quickView?.color} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
