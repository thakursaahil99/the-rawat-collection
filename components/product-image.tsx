import Image from "next/image";

import type { Colorway, Product } from "@/lib/products";
import { cn } from "@/lib/utils";

/**
 * A hanging garment cut-out. A colourway with a `tint` dyes the photo by multiplying its colour
 * over the garment, masked to the PNG's alpha and kept off the hanger at the top.
 */
export function ProductImage({
  product,
  color,
  sizes,
  priority,
  className,
}: {
  product: Product;
  color?: Colorway;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const tint = color?.tint;
  const fade = product.tintFrom;
  const mask = `url("${product.image}"), linear-gradient(to bottom, transparent ${fade}%, #000 ${fade + 4}%)`;
  return (
    <div className={cn("relative isolate aspect-[200/310] origin-top", className)}>
      <Image
        src={product.image}
        alt={`${product.name}${color ? ` in ${color.name}` : ""}`}
        fill
        sizes={sizes}
        priority={priority}
        unoptimized={Boolean(tint) || product.image.startsWith("/media/")}
        className="object-contain object-top drop-shadow-[0_18px_16px_rgb(0_0_0/0.16)]"
      />
      {tint && (
        <span
          aria-hidden="true"
          className="absolute inset-0 mix-blend-multiply transition-colors duration-500"
          style={{
            backgroundColor: tint,
            maskImage: mask,
            WebkitMaskImage: mask,
            maskSize: "contain, 100% 100%",
            WebkitMaskSize: "contain, 100% 100%",
            maskPosition: "top center, 0 0",
            WebkitMaskPosition: "top center, 0 0",
            maskRepeat: "no-repeat",
            WebkitMaskRepeat: "no-repeat",
            maskComposite: "intersect",
            WebkitMaskComposite: "source-in",
          }}
        />
      )}
    </div>
  );
}
