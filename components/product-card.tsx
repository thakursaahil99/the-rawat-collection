"use client";

import * as React from "react";
import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { ProductImage } from "@/components/product-image";
import { Tilt } from "@/components/tilt";
import { isSoldOut, stockLeft } from "@/lib/catalog";
import { formatPrice, type Product } from "@/lib/products";
import { addToCart, flyToCart, setCartOpen, toggleWishlist, useWishlist } from "@/lib/store";
import { cn } from "@/lib/utils";

const BADGE: Record<NonNullable<Product["badge"]>, string> = {
  New: "bg-background text-foreground",
  Bestseller: "bg-foreground text-background",
  Sale: "bg-[#d4341f] text-white",
};

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const [colorIndex, setColorIndex] = React.useState(0);
  const [picking, setPicking] = React.useState(false);
  const wishlist = useWishlist();
  const saved = wishlist.includes(product.slug);
  const imageRef = React.useRef<HTMLDivElement>(null);
  const color = product.colors[colorIndex] ?? product.colors[0];
  const href = `/product/${product.slug}`;
  const soldOut = isSoldOut(product);

  const quickAdd = (size: string) => {
    if (!color) return;
    flyToCart(imageRef.current);
    addToCart(product.slug, color.name, size);
    setPicking(false);
    window.setTimeout(() => setCartOpen(true), 700);
  };

  return (
    <article className="group/card relative" onPointerLeave={() => setPicking(false)}>
      <Tilt max={8} className="overflow-hidden bg-[#eceeef]">
        <Link href={href} aria-label={product.name} className="block px-7 pt-8 pb-6 transition-colors duration-500 group-hover/card:bg-[#e4e6e8]">
          <span aria-hidden="true" className="absolute inset-x-4 top-8 h-1.5 rounded-full bg-linear-to-b from-zinc-300 via-zinc-400 to-zinc-600" />
          <div ref={imageRef}>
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
        {!soldOut && <div className="absolute inset-x-0 bottom-0 z-20 translate-y-full transition-transform duration-300 group-hover/card:translate-y-0 group-focus-within/card:translate-y-0">
          <AnimatePresence initial={false} mode="wait">
            {picking ? (
              <motion.div
                key="sizes"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex flex-wrap gap-1 bg-background p-2"
                role="group"
                aria-label="Choose a size"
              >
                {product.sizes.map((size, i) => (
                  <motion.button
                    key={size}
                    type="button"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    disabled={stockLeft(product, size) <= 0}
                    onClick={() => quickAdd(size)}
                    className="h-8 min-w-9 flex-1 border border-border px-1 text-xs font-semibold transition-colors hover:border-foreground hover:bg-foreground hover:text-background disabled:pointer-events-none disabled:text-muted-foreground disabled:line-through"
                  >
                    {size}
                  </motion.button>
                ))}
              </motion.div>
            ) : (
              <motion.button
                key="add"
                type="button"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setPicking(true)}
                className="flex h-11 w-full items-center justify-center gap-2 bg-foreground text-xs font-bold tracking-widest text-background uppercase"
              >
                <Plus className="size-4" aria-hidden="true" />
                Quick add
              </motion.button>
            )}
          </AnimatePresence>
        </div>}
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
