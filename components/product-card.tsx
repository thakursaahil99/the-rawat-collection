"use client";

import * as React from "react";
import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { motion } from "motion/react";

import { ProductImage } from "@/components/product-image";
import { Tilt } from "@/components/tilt";
import { isSoldOut } from "@/lib/catalog";
import { formatPrice, type Product } from "@/lib/products";
import { setQuickView, toggleWishlist, useWishlist } from "@/lib/store";
import { cn } from "@/lib/utils";

const BADGE: Record<NonNullable<Product["badge"]>, string> = {
  New: "bg-background text-foreground",
  Bestseller: "bg-foreground text-background",
  Sale: "bg-[#d4341f] text-white",
};

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const [colorIndex, setColorIndex] = React.useState(0);
  const wishlist = useWishlist();
  const saved = wishlist.includes(product.slug);
  const color = product.colors[colorIndex] ?? product.colors[0];
  const href = `/product/${product.slug}`;
  const soldOut = isSoldOut(product);


  return (
    <article className="group/card relative">
      <Tilt max={8} className="overflow-hidden bg-[#eceeef]">
        <Link href={href} aria-label={product.name} className="block px-7 pt-8 pb-6 transition-colors duration-500 group-hover/card:bg-[#e4e6e8]">
          <span aria-hidden="true" className="absolute inset-x-4 top-8 h-1.5 rounded-full bg-linear-to-b from-zinc-300 via-zinc-400 to-zinc-600" />
          <div>
            <ProductImage
              product={product}
              color={color}
              priority={priority}
              sizes="(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 45vw"
              className={cn("mx-auto -mt-0.5 w-[86%] [transform:translateZ(40px)] group-hover/card:animate-swing motion-reduce:animate-none", soldOut && "opacity-50 grayscale")}
            />
          </div>
        </Link>
        {soldOut && (
          <span className="pointer-events-none absolute inset-x-0 top-1/2 z-20 -translate-y-1/2 bg-background/90 py-2 text-center font-display text-sm font-bold tracking-[0.3em] uppercase">Sold out</span>
        )}
        {product.badge && (
          <span className={cn("pointer-events-none absolute top-3 left-3 z-20 px-2 py-1 text-[10px] font-bold tracking-widest uppercase", BADGE[product.badge])}>
            {product.badge}
          </span>
        )}
        <motion.button
          type="button"
          whileTap={{ scale: 0.8 }}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={saved}
          onClick={() => toggleWishlist(product.slug)}
          className="absolute top-2.5 right-2.5 z-20 grid size-9 place-items-center bg-background/80 backdrop-blur transition-colors hover:bg-background"
        >
          <motion.span key={String(saved)} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }}>
            <Heart className={cn("size-4", saved && "fill-[#d4341f] text-[#d4341f]")} />
          </motion.span>
        </motion.button>
        {!soldOut && (
          <button
            type="button"
            onClick={() => setQuickView({ slug: product.slug, color: color?.name })}
            className="absolute inset-x-0 bottom-0 z-20 flex h-11 translate-y-full items-center justify-center gap-2 bg-[#111]/85 text-xs font-bold tracking-widest text-white uppercase backdrop-blur-sm transition-transform duration-300 group-hover/card:translate-y-0 group-focus-within/card:translate-y-0 hover:bg-[#111] max-md:translate-y-0 max-md:h-9 max-md:text-[10px]"
          >
            <Plus className="size-4 md:hidden" aria-hidden="true" />
            Add to cart
          </button>
        )}
      </Tilt>
      <div className="mt-3 flex flex-col gap-1">
        {product.colors.length > 1 && (
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label={`${product.name} colours`}>
            {product.colors.map((option, i) => (
              <button
                key={option.name}
                type="button"
                role="radio"
                aria-checked={i === colorIndex}
                aria-label={option.name}
                title={option.name}
                onClick={() => setColorIndex(i)}
                className={cn("size-4 rounded-full ring-1 ring-black/15 ring-offset-2 ring-offset-background transition-transform hover:scale-125", i === colorIndex && "ring-2 ring-foreground")}
                style={{ backgroundColor: option.swatch }}
              />
            ))}
            <span className="ml-1 text-xs text-muted-foreground">{product.colors.length} colours</span>
          </div>
        )}
        <Link href={href} className="text-sm font-semibold hover:underline">
          {product.name}
        </Link>
        <p className="text-xs text-muted-foreground">{color?.name}</p>
        <p className="text-sm font-semibold tabular-nums">
          {product.compareAt && <span className="mr-2 font-normal text-muted-foreground line-through">{formatPrice(product.compareAt)}</span>}
          <span className={cn(product.compareAt && "text-[#d4341f]")}>{formatPrice(product.price)}</span>
        </p>
      </div>
    </article>
  );
}
