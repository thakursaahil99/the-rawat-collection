"use client";

import * as React from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { ProductImage } from "@/components/product-image";
import { useCatalog } from "@/components/catalog-provider";
import { findCategory } from "@/lib/catalog";
import { formatPrice } from "@/lib/products";
import { setSearchOpen, useUI } from "@/lib/store";

const EASE = [0.22, 1, 0.36, 1] as const;
const POPULAR = ["Hoodie", "Tee", "Knit", "Denim", "Trench", "Black"];

export function SearchOverlay() {
  const { searchOpen } = useUI();
  const catalog = useCatalog();
  const { categories, products } = catalog;
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const results = q
    ? products.filter((product) =>
        [product.name, findCategory(catalog, product.category)?.title ?? "", ...product.colors.map((color) => color.name)].some((text) => text.toLowerCase().includes(q)),
      )
    : products.filter((product) => product.badge === "Bestseller");

  React.useEffect(() => {
    if (!searchOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setSearchOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen]);

  const close = () => {
    setSearchOpen(false);
    setQuery("");
  };

  return (
    <AnimatePresence>
      {searchOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" onClick={close} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            initial={{ y: "-100%" }}
            animate={{ y: 0 }}
            exit={{ y: "-100%" }}
            transition={{ duration: 0.5, ease: EASE }}
            className="fixed inset-x-0 top-0 z-50 max-h-[90dvh] overflow-y-auto bg-background shadow-2xl"
          >
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
              <div className="flex items-center gap-3 border-b-2 border-foreground pb-3">
                <Search className="size-6 shrink-0" aria-hidden="true" />
                <input
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search tees, hoodies, colours…"
                  aria-label="Search products"
                  className="w-full bg-transparent font-display text-2xl font-bold tracking-wide uppercase outline-none placeholder:text-muted-foreground/60 md:text-4xl"
                />
                <button type="button" aria-label="Close search" onClick={close} className="grid size-10 shrink-0 place-items-center transition-transform hover:rotate-90">
                  <X className="size-6" />
                </button>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Popular</span>
                {POPULAR.map((term) => (
                  <button key={term} type="button" onClick={() => setQuery(term)} className="border border-border px-3 py-1 text-xs font-semibold transition-colors hover:border-foreground hover:bg-foreground hover:text-background">
                    {term}
                  </button>
                ))}
              </div>
              <p className="mt-6 text-xs font-semibold tracking-widest text-muted-foreground uppercase" aria-live="polite">
                {q ? `${results.length} result${results.length === 1 ? "" : "s"}` : "Bestsellers"}
              </p>
              {results.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="font-display text-2xl font-bold uppercase">No matches</p>
                  <p className="mt-2 text-sm text-muted-foreground">Try a category:</p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {categories.map((category) => (
                      <Link key={category.slug} href={`/shop/${category.slug}`} onClick={close} className="border border-border px-3 py-1.5 text-xs font-semibold uppercase hover:bg-muted">
                        {category.title}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <motion.ul layout className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                  <AnimatePresence mode="popLayout">
                    {results.map((product, i) => (
                      <motion.li
                        key={product.slug}
                        layout
                        initial={{ opacity: 0, scale: 0.9, y: 12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ delay: i * 0.03, ease: EASE }}
                      >
                        <Link href={`/product/${product.slug}`} onClick={close} className="group block">
                          <div className="bg-[#eceeef] px-3 pt-3">
                            <ProductImage product={product} color={product.colors[0]} sizes="15vw" className="group-hover:animate-swing motion-reduce:animate-none" />
                          </div>
                          <p className="mt-2 truncate text-xs font-semibold">{product.name}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">{formatPrice(product.price)}</p>
                        </Link>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </motion.ul>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
