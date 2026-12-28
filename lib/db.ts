import { promises as fs } from "node:fs";
import path from "node:path";
import { cacheTag } from "next/cache";

import { categories as seedCategories, featured as seedFeatured, products as seedProducts, site } from "@/lib/products";

import type { Category, Product } from "@/lib/products";

export type { Colorway } from "@/lib/products";
export type Badge = NonNullable<Product["badge"]>;
export type StoreProduct = Product;
export type StoreCategory = Category;

import type { OrderStatus, PaymentStatus } from "@/lib/order-status";

export { ORDER_STATUSES, PAYMENT_STATUSES, type OrderStatus, type PaymentStatus } from "@/lib/order-status";

export type OrderLine = { slug: string; name: string; color: string; size: string; qty: number; price: number };
export type StoredOrder = {
  id: string;
  placedAt: string;
  status: OrderStatus;
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  promo?: string;
  payment: string;
  customer: { name: string; email: string; phone: string; address: string; city: string; pincode: string };
  paymentStatus?: PaymentStatus;
  tracking?: { courier: string; number: string };
  note?: string;
  /** Set once a cancelled order's units have gone back into stock. */
  restocked?: boolean;
  history?: { at: string; status: OrderStatus }[];
};

export type ContentPage = { slug: string; title: string; body: string; updatedAt: string };

export type Business = { name: string; legalName: string; gstin: string; address: string; email: string; phone: string };

export type Settings = {
  promos: string[];
  freeShippingOver: number;
  shippingFee: number;
  /** `minSubtotal` is the bag value (before discount) needed to use the code. */
  promoCodes: { code: string; percent: number; minSubtotal?: number }[];
  heroEyebrow: string;
  heroTitle: string;
  heroText: string;
  saleTitle: string;
  saleText: string;
  featured: string[];
  business: Business;
  /** GST included in prices, in percent. */
  gstRate: number;
  /** A tracked size at or below this many units counts as low stock. */
  lowStockAt: number;
};

export type Store = { categories: StoreCategory[]; products: StoreProduct[]; orders: StoredOrder[]; settings: Settings; pages: ContentPage[] };

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

function seed(): Store {
  return {
    categories: seedCategories.map((category) => ({ ...category })),
    products: seedProducts.map((product) => structuredClone(product)),
    orders: [],
    settings: {
      promos: [`Free delivery on orders over ₹${site.freeShippingOver.toLocaleString("en-IN")}`, "30-day free returns", "Use code RAWAT10 for 10% off your first order"],
      freeShippingOver: site.freeShippingOver,
      shippingFee: site.shippingFee,
      promoCodes: [
        { code: "RAWAT10", percent: 10 },
        { code: "RAWAT15", percent: 15, minSubtotal: 4999 },
        { code: "RAWAT20", percent: 20, minSubtotal: 9999 },
      ],
      heroEyebrow: "Autumn edit · Out now",
      heroTitle: "Made to move.",
      heroText: "Heavy cotton tees, brushed fleece, chunky knits and outerwear, cut to be worn hard and kept for years.",
      saleTitle: "End of season sale",
      saleText: "Up to 33% off tees and hoodies while stocks last. Stack it with code RAWAT10 at checkout.",
      featured: seedFeatured.map((item) => item.id),
      business: { name: site.name, legalName: site.name, gstin: "", address: "", email: "", phone: "" },
      gstRate: 12,
      lowStockAt: 3,
    },
    pages: seedPages(),
  };
}

/** Reads the store from disk, falling back to the catalogue in lib/products.ts until the admin saves something. */
export async function readStore(): Promise<Store> {
  try {
    const parsed = JSON.parse(await fs.readFile(STORE_FILE, "utf8")) as Partial<Store>;
    const fallback = seed();
    return {
      categories: parsed.categories ?? fallback.categories,
      products: parsed.products ?? fallback.products,
      orders: parsed.orders ?? [],
      settings: { ...fallback.settings, ...parsed.settings, business: { ...fallback.settings.business, ...parsed.settings?.business } },
      pages: parsed.pages ?? fallback.pages,
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return seed();
    throw error;
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Applies `change` to the store and saves it atomically; writes run one at a time. */
export function mutate<T>(change: (store: Store) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const store = await readStore();
    const result = await change(store);
    await fs.mkdir(DATA_DIR, { recursive: true });
    const temp = `${STORE_FILE}.${process.pid}.tmp`;
    await fs.writeFile(temp, JSON.stringify(store, null, 2));
    await fs.rename(temp, STORE_FILE);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export type Catalog = { categories: StoreCategory[]; products: StoreProduct[]; settings: Settings; pages: ContentPage[] };

/** The public catalogue for the shop, cached until an admin change calls updateTag("catalog"). */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag("catalog");
  const store = await readStore();
  return {
    categories: store.categories,
    products: store.products.filter((product) => !product.hidden),
    settings: store.settings,
    pages: store.pages,
  };
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Starter text for the shop's policy pages. Edit them in Admin → Pages before going live. */
function seedPages(): ContentPage[] {
  const at = new Date(0).toISOString();
  const page = (slug: string, title: string, body: string): ContentPage => ({ slug, title, body: body.trim(), updatedAt: at });
  return [
    page("about", "About us", `
${site.name} makes a small range of everyday clothes in natural fibres: heavy cotton tees, brushed fleece, chunky knits and outerwear.

## What we believe
- Fewer, better pieces you will wear for years
- Honest prices with no seasonal churn
- Fabrics that get better with every wash
`),
    page("contact", "Contact us", `
We're happy to help with sizing, orders and returns.

## Get in touch
- Email: add your support email in Admin → Settings
- Phone: add your support number in Admin → Settings
- Hours: Monday to Saturday, 10am to 6pm

Please include your order number (it starts with TRC-) so we can help faster.
`),
    page("shipping-returns", "Shipping & returns", `
## Shipping
- Orders are packed within 1–2 working days and delivered in 3–5 working days.
- Delivery is free on orders over the amount shown at checkout; otherwise a flat delivery charge applies.
- You'll get a tracking number as soon as your order ships. Track it any time on the Track order page.

## Returns and exchanges
- Return or exchange unworn items with tags within 30 days of delivery.
- Refunds go back to your original payment method, or as a bank transfer for cash-on-delivery orders, within 7 working days of us receiving the item.
- Socks and other hygiene items can't be returned once opened.
`),
    page("privacy", "Privacy policy", `
This policy explains what we collect when you shop with us and how we use it.

## What we collect
- Your name, email, phone number and delivery address when you place an order
- Your bag, wishlist and recently viewed items, stored only in your browser

## How we use it
- To deliver your order and contact you about it
- We don't sell your details. We share them only with the courier that delivers your order.

## Your choices
Email us to see, correct or delete the details we hold about you.

This is a starting template, not legal advice. Have it reviewed before launch.
`),
    page("terms", "Terms of service", `
By placing an order you agree to these terms.

## Orders and prices
- Prices are in Indian rupees and include GST.
- We may cancel an order if an item is out of stock or a price was shown in error; you'll get a full refund.

## Payment
- We accept cash on delivery and UPI on delivery.

## Returns
Our Shipping & returns page explains how returns and refunds work.

This is a starting template, not legal advice. Have it reviewed before launch.
`),
  ];
}
