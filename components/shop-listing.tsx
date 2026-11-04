"use client";

import * as React from "react";
import Link from "next/link";
import { Check, SlidersHorizontal, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { SplitText } from "@/components/motion";
import { ProductCard } from "@/components/product-card";
import { useCatalog } from "@/components/catalog-provider";
import type { Product } from "@/lib/products";
import { EASE } from "@/lib/ui";
import { cn } from "@/lib/utils";

const PRICES = [
  { id: "under-1500", label: "Under ₹1,500", test: (p: number) => p < 1500 },
  { id: "1500-3000", label: "₹1,500 – ₹3,000", test: (p: number) => p >= 1500 && p < 3000 },
  { id: "3000-5000", label: "₹3,000 – ₹5,000", test: (p: number) => p >= 3000 && p < 5000 },
  { id: "over-5000", label: "Over ₹5,000", test: (p: number) => p >= 5000 },
];

const SORTS = {
  featured: { label: "Featured", sort: () => 0 },
  newest: { label: "Newest", sort: (a: Product, b: Product) => b.addedAt - a.addedAt },
  "price-asc": { label: "Price: low to high", sort: (a: Product, b: Product) => a.price - b.price },
  "price-desc": { label: "Price: high to low", sort: (a: Product, b: Product) => b.price - a.price },
  rating: { label: "Top rated", sort: (a: Product, b: Product) => b.rating - a.rating },
};
type SortKey = keyof typeof SORTS;

function toggle(list: string[], value: string) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-border py-5">
      <legend className="font-display text-sm font-bold tracking-widest uppercase">{title}</legend>
      <div className="mt-3">{children}</div>
    </fieldset>
  );
}

export function ShopListing({ title, blurb, items, categoryFilter = true }: { title: string; blurb: string; items: Product[]; categoryFilter?: boolean }) {
  const [cats, setCats] = React.useState<string[]>([]);
  const [sizes, setSizes] = React.useState<string[]>([]);
  const [colors, setColors] = React.useState<string[]>([]);
  const [prices, setPrices] = React.useState<string[]>([]);
  const [sort, setSort] = React.useState<SortKey>("featured");
  const [panel, setPanel] = React.useState(false);
  const { categories } = useCatalog();

  const allSizes = [...new Set(items.flatMap((product) => product.sizes))];
  const allColors = [...new Map(items.flatMap((product) => product.colors).map((color) => [color.name, color])).values()];
  const usedCategories = categories.filter((category) => items.some((product) => product.category === category.slug));

  const shown = items
    .filter((product) => !cats.length || cats.includes(product.category))
    .filter((product) => !sizes.length || product.sizes.some((size) => sizes.includes(size)))
    .filter((product) => !colors.length || product.colors.some((color) => colors.includes(color.name)))
    .filter((product) => !prices.length || PRICES.some((range) => prices.includes(range.id) && range.test(product.price)))
    .sort(SORTS[sort].sort);

  const active = cats.length + sizes.length + colors.length + prices.length;
  const clear = () => {
    setCats([]);
    setSizes([]);
    setColors([]);
    setPrices([]);
  };

  const filters = (
    <div>
      {categoryFilter && usedCategories.length > 1 && (
        <FilterGroup title="Category">
          <ul className="space-y-2">
            {usedCategories.map((category) => (
              <li key={category.slug}>
                <label className="flex cursor-pointer items-center gap-3 text-sm">
                  <input type="checkbox" className="peer sr-only" checked={cats.includes(category.slug)} onChange={() => setCats(toggle(cats, category.slug))} />
                  <span className="grid size-5 place-items-center border border-foreground/40 transition-colors peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                    {cats.includes(category.slug) && <Check className="size-3.5" aria-hidden="true" />}
                  </span>
                  {category.title}
                  <span className="ml-auto text-xs text-muted-foreground">{items.filter((product) => product.category === category.slug).length}</span>
                </label>
              </li>
            ))}
          </ul>
        </FilterGroup>
      )}
      <FilterGroup title="Size">
        <div className="grid grid-cols-4 gap-1.5">
          {allSizes.map((size) => (
            <button
              key={size}
              type="button"
              aria-pressed={sizes.includes(size)}
              onClick={() => setSizes(toggle(sizes, size))}
              className={cn("h-9 border text-xs font-semibold transition-colors", sizes.includes(size) ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground")}
            >
              {size}
            </button>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup title="Colour">
        <div className="flex flex-wrap gap-2">
          {allColors.map((color) => (
            <button
              key={color.name}
              type="button"
              aria-pressed={colors.includes(color.name)}
              aria-label={color.name}
              title={color.name}
              onClick={() => setColors(toggle(colors, color.name))}
              className={cn("grid size-7 place-items-center rounded-full ring-1 ring-black/15 ring-offset-2 ring-offset-background transition-transform hover:scale-110", colors.includes(color.name) && "ring-2 ring-foreground")}
              style={{ backgroundColor: color.swatch }}
            >
              {colors.includes(color.name) && <Check className="size-3.5 text-white mix-blend-difference" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </FilterGroup>
      <FilterGroup title="Price">
        <ul className="space-y-2">
          {PRICES.map((range) => (
            <li key={range.id}>
              <label className="flex cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" className="peer sr-only" checked={prices.includes(range.id)} onChange={() => setPrices(toggle(prices, range.id))} />
                <span className="grid size-5 place-items-center border border-foreground/40 transition-colors peer-checked:border-foreground peer-checked:bg-foreground peer-checked:text-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
                  {prices.includes(range.id) && <Check className="size-3.5" aria-hidden="true" />}
                </span>
                {range.label}
              </label>
            </li>
          ))}
        </ul>
      </FilterGroup>
      {active > 0 && (
        <button type="button" onClick={clear} className="mt-4 text-xs font-semibold tracking-widest uppercase underline underline-offset-4">
          Clear all ({active})
        </button>
      )}
    </div>
  );

  return (
    <main className="flex-1">
      <section className="relative overflow-hidden border-b border-border bg-[#eceeef]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-6 -bottom-10 font-display text-[18vw] leading-none font-extrabold tracking-tighter text-foreground/[0.05] uppercase italic select-none">
          {title}
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            <Link href="/" className="hover:text-foreground">Home</Link> / <Link href="/shop" className="hover:text-foreground">Shop</Link>
          </nav>
          <h1 className="mt-3 font-display text-5xl font-extrabold tracking-tight uppercase italic md:text-7xl">
            <SplitText text={title} />
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mt-2 max-w-lg text-muted-foreground">
            {blurb}
          </motion.p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <p className="text-sm font-semibold" aria-live="polite">
            <motion.span key={shown.length} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block tabular-nums">
              {shown.length}
            </motion.span>{" "}
            {shown.length === 1 ? "item" : "items"}
          </p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setPanel(!panel)} aria-expanded={panel} className="flex h-10 items-center gap-2 border border-foreground px-4 text-xs font-bold tracking-widest uppercase lg:hidden">
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Filter {active > 0 && `(${active})`}
            </button>
            <label className="flex h-10 items-center gap-2 border border-border px-3 text-xs font-bold tracking-widest uppercase">
              <span className="text-muted-foreground">Sort</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)} className="bg-transparent font-bold uppercase outline-none">
                {Object.entries(SORTS).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="mt-6 grid gap-10 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:sticky lg:top-28 lg:block lg:self-start">{filters}</aside>
          <AnimatePresence>
            {panel && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="overflow-hidden lg:hidden">
                <div className="flex justify-end">
                  <button type="button" aria-label="Close filters" onClick={() => setPanel(false)} className="grid size-9 place-items-center">
                    <X className="size-5" />
                  </button>
                </div>
                {filters}
              </motion.div>
            )}
          </AnimatePresence>

          {shown.length === 0 ? (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="py-20 text-center">
              <p className="font-display text-3xl font-extrabold uppercase italic">Nothing on this rail</p>
              <p className="mt-2 text-sm text-muted-foreground">Try removing a filter.</p>
              <button type="button" onClick={clear} className="mt-6 border-2 border-foreground px-6 py-3 font-display text-sm font-bold tracking-widest uppercase hover:bg-foreground hover:text-background">
                Clear filters
              </button>
            </motion.div>
          ) : (
            <motion.ul layout className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {shown.map((product, i) => (
                  <motion.li
                    key={product.slug}
                    layout
                    initial={{ opacity: 0, y: 40, rotateX: -12 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.6, delay: Math.min(i, 8) * 0.06, ease: EASE }}
                    style={{ transformPerspective: 1000 }}
                  >
                    <ProductCard product={product} priority={i < 3} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </div>
      </div>
    </main>
  );
}
