import type { RailGarment } from "@/components/ui/product-rail-gallery";
import type { Catalog } from "@/lib/db";
import { formatPrice } from "@/lib/products";

export type { Catalog } from "@/lib/db";

export const RESERVED_COLLECTIONS = [
  { slug: "new", title: "New Arrivals", blurb: "The latest drops, fresh on the rail" },
  { slug: "sale", title: "Sale", blurb: "End-of-season prices on favourites" },
  { slug: "bestsellers", title: "Bestsellers", blurb: "The pieces everyone keeps coming back for" },
];

/** Listing pages: every category, then New, Sale and Bestsellers. */
export function collectionsOf(catalog: Catalog) {
  return [...catalog.categories.map(({ slug, title, blurb }) => ({ slug, title, blurb })), ...RESERVED_COLLECTIONS];
}

export function productsIn(catalog: Catalog, collection: string) {
  const { products } = catalog;
  if (collection === "new") return [...products].sort((a, b) => b.addedAt - a.addedAt).slice(0, 8);
  if (collection === "sale") return products.filter((product) => product.compareAt);
  if (collection === "bestsellers") return products.filter((product) => product.badge === "Bestseller");
  return products.filter((product) => product.category === collection);
}

export const findProduct = (catalog: Catalog, slug: string) => catalog.products.find((product) => product.slug === slug);
export const findCategory = (catalog: Catalog, slug: string) => catalog.categories.find((category) => category.slug === slug);

/** The hanging rail on the home page, in the order chosen in the admin. */
export function railItems(catalog: Catalog): RailGarment[] {
  return catalog.settings.featured
    .map((slug) => findProduct(catalog, slug))
    .filter((product) => product !== undefined)
    .map((product) => ({ id: product.slug, name: product.name, image: product.image, tag: formatPrice(product.price), description: product.description, details: product.details }));
}

export const findPromo = (catalog: Catalog, code?: string) => catalog.settings.promoCodes.find((item) => item.code === code?.trim().toUpperCase());

/** The share taken off by `code`; 0 when it doesn't exist or `subtotal` is below its minimum. */
export function promoRate(catalog: Catalog, code?: string, subtotal = Infinity) {
  const match = findPromo(catalog, code);
  return match && subtotal >= (match.minSubtotal ?? 0) ? match.percent / 100 : 0;
}

type Stocked = { sizes: string[]; stock?: Record<string, number> };

/** Units left in a size; Infinity when the product doesn't track stock. */
export const stockLeft = (product: Stocked, size: string) => (product.stock ? Math.max(0, product.stock[size] ?? 0) : Infinity);

export const isSoldOut = (product: Stocked) => product.sizes.every((size) => stockLeft(product, size) <= 0);
