"use client";

import * as React from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { ProductImage } from "@/components/product-image";
import { useCatalog } from "@/components/catalog-provider";
import { findProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/products";
import { cartTotals, removeLine, setCartOpen, setQty, useCart, usePromo, useUI, type CartLine } from "@/lib/store";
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
            aria-label="Your bag"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.5, ease: EASE }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-background shadow-2xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-border px-5">
              <h2 className="font-display text-xl font-extrabold tracking-wide uppercase italic">
                Your bag <span className="text-muted-foreground not-italic">({totals.count})</span>
              </h2>
              <button type="button" autoFocus aria-label="Close bag" onClick={() => setCartOpen(false)} className="grid size-9 place-items-center transition-transform hover:rotate-90">
                <X className="size-5" />
              </button>
            </div>
            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                <motion.span initial={{ scale: 0.6, rotate: -15 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 10 }} className="grid size-20 place-items-center rounded-full bg-muted">
                  <ShoppingBag className="size-8" aria-hidden="true" />
                </motion.span>
                <p className="font-display text-2xl font-bold uppercase">Your bag is empty</p>
                <p className="text-sm text-muted-foreground">Pull something off the rail and it will show up here.</p>
                <Link href="/shop" onClick={() => setCartOpen(false)} className={ctaClass}>
                  Start shopping →
                </Link>
              </div>
            ) : (
              <>
                <div className="border-b border-border px-5 py-4">
                  <FreeShippingMeter subtotal={totals.subtotal} />
                </div>
                <ul className="flex-1 overflow-y-auto px-5">
                  <AnimatePresence initial={false}>
                    {lines.map((line) => (
                      <CartLineItem key={line.key} line={line} compact />
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="space-y-3 border-t border-border px-5 py-5">
                  <div className="flex justify-between text-sm">
                    <span>Subtotal</span>
                    <span className="font-semibold tabular-nums">{formatPrice(totals.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>Delivery</span>
                    <span className="tabular-nums">{totals.shipping ? formatPrice(totals.shipping) : "Free"}</span>
                  </div>
                  <Link href="/checkout" onClick={() => setCartOpen(false)} className={cn(ctaClass, "w-full")}>
                    Checkout · {formatPrice(totals.total)} →
                  </Link>
                  <Link href="/cart" onClick={() => setCartOpen(false)} className="block text-center text-xs font-semibold tracking-widest uppercase underline-offset-4 hover:underline">
                    View bag
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
