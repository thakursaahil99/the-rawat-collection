"use client";

import { AnimatePresence, motion } from "motion/react";

import { ProductCard } from "@/components/product-card";
import { useCatalog } from "@/components/catalog-provider";
import { findProduct } from "@/lib/catalog";
import type { Product } from "@/lib/products";
import { useRecent } from "@/lib/store";
import { EASE } from "@/lib/ui";

/** The last few products this visitor opened, minus the one on screen. */
export function RecentlyViewed({ exclude }: { exclude: string }) {
  const recent = useRecent();
  const catalog = useCatalog();
  const items = recent
    .filter((slug) => slug !== exclude)
    .map((slug) => findProduct(catalog, slug))
    .filter((product): product is Product => Boolean(product))
    .slice(0, 4);
  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
      <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, ease: EASE }} className="font-display text-4xl font-extrabold tracking-tight uppercase italic">
        Recently viewed
      </motion.h2>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
        <AnimatePresence>
          {items.map((product, i) => (
            <motion.li key={product.slug} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08, duration: 0.6, ease: EASE }}>
              <ProductCard product={product} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  );
}
