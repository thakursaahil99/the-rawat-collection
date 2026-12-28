"use client";

import { useSyncExternalStore } from "react";

import { findProduct, promoRate, type Catalog } from "@/lib/catalog";
import type { StoredOrder } from "@/lib/db";

type Listener = () => void;

/** A tiny external store; when `key` is given it survives reloads through localStorage. */
function createStore<T>(initial: T, key?: string, accept: (value: unknown) => value is T = (_: unknown): _ is T => true) {
  let state = initial;
  let loaded = !key;
  const listeners = new Set<Listener>();

  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
      const raw = window.localStorage.getItem(key!);
      const value: unknown = raw ? JSON.parse(raw) : undefined;
      if (raw && accept(value)) state = value;
    } catch {}
  };

  return {
    get: () => {
      load();
      return state;
    },
    set(next: T) {
      load();
      state = next;
      if (key) {
        try {
          window.localStorage.setItem(key, JSON.stringify(next));
        } catch {}
      }
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: Listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    initial,
  };
}

function useStore<T>(store: ReturnType<typeof createStore<T>>) {
  return useSyncExternalStore(store.subscribe, store.get, () => store.initial);
}

export type CartLine = { key: string; slug: string; color: string; size: string; qty: number };

const isArray = (value: unknown): value is never[] => Array.isArray(value);
const isOrder = (value: unknown): value is StoredOrder | null => value === null || (typeof value === "object" && value !== null && "customer" in value);

const cartStore = createStore<CartLine[]>([], "trc-cart", isArray);
const wishlistStore = createStore<string[]>([], "trc-wishlist", isArray);
const orderStore = createStore<StoredOrder | null>(null, "trc-last-order-v2", isOrder);
const uiStore = createStore<{ cartOpen: boolean; searchOpen: boolean; bump: number; quickView: { slug: string; color?: string } | null }>({ cartOpen: false, searchOpen: false, bump: 0, quickView: null });
const promoStore = createStore<string>("", "trc-promo", (value): value is string => typeof value === "string");
const recentStore = createStore<string[]>([], "trc-recent", isArray);

export const useCart = () => useStore(cartStore);
export const useWishlist = () => useStore(wishlistStore);
export const useLastOrder = () => useStore(orderStore);
export const useUI = () => useStore(uiStore);
export const usePromo = () => useStore(promoStore);
export const useRecent = () => useStore(recentStore);

export const setPromo = (code: string) => promoStore.set(code.trim().toUpperCase());
export const addRecent = (slug: string) => recentStore.set([slug, ...recentStore.get().filter((item) => item !== slug)].slice(0, 8));
export const setCartOpen = (cartOpen: boolean) => uiStore.set({ ...uiStore.get(), cartOpen, ...(cartOpen ? { quickView: null } : {}) });
/** Opens the "Select options" drawer for a product, optionally on a colourway. */
export const setQuickView = (quickView: { slug: string; color?: string } | null) => uiStore.set({ ...uiStore.get(), quickView });
export const setSearchOpen = (searchOpen: boolean) => uiStore.set({ ...uiStore.get(), searchOpen });

export function addToCart(slug: string, color: string, size: string, qty = 1) {
  const key = `${slug}|${color}|${size}`;
  const lines = cartStore.get();
  const existing = lines.find((line) => line.key === key);
  cartStore.set(existing ? lines.map((line) => (line.key === key ? { ...line, qty: Math.min(10, line.qty + qty) } : line)) : [...lines, { key, slug, color, size, qty }]);
  const ui = uiStore.get();
  uiStore.set({ ...ui, bump: ui.bump + 1 });
}

export function setQty(key: string, qty: number) {
  cartStore.set(qty <= 0 ? cartStore.get().filter((line) => line.key !== key) : cartStore.get().map((line) => (line.key === key ? { ...line, qty: Math.min(10, qty) } : line)));
}

export const removeLine = (key: string) => setQty(key, 0);

/** Moves a bag line to another size, merging it into a line that already has that size. */
export function changeSize(key: string, size: string) {
  const lines = cartStore.get();
  const line = lines.find((item) => item.key === key);
  if (!line || line.size === size) return;
  const nextKey = `${line.slug}|${line.color}|${size}`;
  const existing = lines.find((item) => item.key === nextKey);
  cartStore.set(
    existing
      ? lines.filter((item) => item.key !== key).map((item) => (item.key === nextKey ? { ...item, qty: Math.min(10, item.qty + line.qty) } : item))
      : lines.map((item) => (item.key === key ? { ...item, key: nextKey, size } : item)),
  );
}

export function toggleWishlist(slug: string) {
  const list = wishlistStore.get();
  wishlistStore.set(list.includes(slug) ? list.filter((item) => item !== slug) : [...list, slug]);
}

/** Bag totals with the catalogue's prices, delivery rules and promo codes. Lines for removed products count as 0. */
export function cartTotals(lines: CartLine[], catalog: Catalog, promo?: string) {
  const subtotal = lines.reduce((sum, line) => sum + (findProduct(catalog, line.slug)?.price ?? 0) * line.qty, 0);
  const discount = Math.round(subtotal * promoRate(catalog, promo, subtotal));
  const { freeShippingOver, shippingFee } = catalog.settings;
  const shipping = subtotal === 0 || subtotal - discount >= freeShippingOver ? 0 : shippingFee;
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  return { subtotal, discount, shipping, total: subtotal - discount + shipping, count };
}

/** Called after the server records an order: remember it for the thank-you page and empty the bag. */
export function completeOrder(order: StoredOrder) {
  orderStore.set(order);
  cartStore.set([]);
  promoStore.set("");
}

/** Sends a copy of `source` flying into the bag button in the header. */
export function flyToCart(source: HTMLElement | null) {
  const target = document.getElementById("cart-button");
  if (!source || !target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const ghost = source.cloneNode(true) as HTMLElement;
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    margin: "0",
    zIndex: "100",
    pointerEvents: "none",
  });
  document.body.appendChild(ghost);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  ghost
    .animate(
      [
        { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1 },
        { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - 120}px) scale(0.55) rotate(-12deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.08) rotate(20deg)`, opacity: 0.3 },
      ],
      { duration: 850, easing: "cubic-bezier(0.5, 0, 0.3, 1)" },
    )
    .finished.finally(() => ghost.remove());
}
