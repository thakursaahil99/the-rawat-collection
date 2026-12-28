"use server";

import { cookies } from "next/headers";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { checkCredentials, createSessionToken, SESSION_COOKIE, SESSION_HOURS, verifySessionToken } from "@/lib/auth";
import { mutate, ORDER_STATUSES, PAYMENT_STATUSES, slugify, type Badge, type Colorway, type OrderStatus, type PaymentStatus, type Store, type StoreCategory, type StoreProduct } from "@/lib/db";

export type FormState = { error?: string; ok?: string };

export async function requireAdmin() {
  // The session check reads the clock, so it must only run for a real request.
  await connection();
  const store = await cookies();
  if (!(await verifySessionToken(store.get(SESSION_COOKIE)?.value))) redirect("/admin/login");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  if (!(await checkCredentials(String(form.get("email") ?? ""), String(form.get("password") ?? "")))) {
    return { error: "Wrong email or password." };
  }
  const store = await cookies();
  store.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
  const next = String(form.get("next") ?? "");
  redirect(next.startsWith("/admin") && !next.startsWith("/admin/login") ? next : "/admin");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

const HEX = /^#[0-9a-f]{6}$/i;
const BADGES: Badge[] = ["New", "Bestseller", "Sale"];

function cleanProduct(raw: Record<string, unknown>, categories: StoreCategory[]): StoreProduct | string {
  const text = (key: string) => String(raw[key] ?? "").trim();
  const number = (key: string) => Number(raw[key]);
  const name = text("name");
  if (!name) return "Give the product a name.";
  const slug = slugify(text("slug") || name);
  if (!slug) return "The URL slug needs letters or numbers.";
  const category = text("category");
  if (!categories.some((item) => item.slug === category)) return "Choose a category.";
  const price = Math.round(number("price"));
  if (!Number.isFinite(price) || price <= 0) return "Price must be more than 0.";
  const compareAt = raw.compareAt === "" || raw.compareAt == null ? undefined : Math.round(number("compareAt"));
  if (compareAt !== undefined && (!Number.isFinite(compareAt) || compareAt <= price)) return "The original price must be higher than the price.";
  const image = text("image");
  if (!image.startsWith("/")) return "Pick or upload an image.";
  const colors = (Array.isArray(raw.colors) ? raw.colors : [])
    .map((color) => color as Partial<Colorway>)
    .map((color) => ({ name: String(color.name ?? "").trim(), swatch: String(color.swatch ?? ""), tint: color.tint ? String(color.tint) : undefined }));
  if (colors.length === 0) return "Add at least one colour.";
  if (colors.some((color) => !color.name || !HEX.test(color.swatch) || (color.tint && !HEX.test(color.tint)))) return "Every colour needs a name and valid colours.";
  const sizes = (Array.isArray(raw.sizes) ? raw.sizes : []).map((size) => String(size).trim()).filter(Boolean);
  if (sizes.length === 0) return "Add at least one size.";
  const badge = BADGES.find((item) => item === raw.badge);
  const rawStock = raw.trackStock === true && raw.stock && typeof raw.stock === "object" ? (raw.stock as Record<string, unknown>) : null;
  const stock = rawStock ? Object.fromEntries([...new Set(sizes)].map((size) => [size, Math.max(0, Math.round(Number(rawStock[size])) || 0)])) : undefined;
  return {
    slug,
    name,
    category,
    price,
    compareAt,
    image,
    tintFrom: Math.min(40, Math.max(0, Math.round(number("tintFrom")) || 0)),
    colors: colors.map((color) => (color.tint ? color : { name: color.name, swatch: color.swatch })),
    sizes: [...new Set(sizes)],
    description: text("description"),
    details: (Array.isArray(raw.details) ? raw.details : []).map((line) => String(line).trim()).filter(Boolean),
    badge,
    rating: Math.min(5, Math.max(0, Number(number("rating").toFixed(1)) || 0)),
    reviews: Math.max(0, Math.round(number("reviews")) || 0),
    addedAt: 0,
    hidden: raw.hidden === true,
    stock,
  };
}

export async function saveProduct(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(String(form.get("payload") ?? "{}"));
  } catch {
    return { error: "Could not read the form." };
  }
  const original = String(form.get("original") ?? "");
  const result = await mutate((store) => {
    const product = cleanProduct(raw, store.categories);
    if (typeof product === "string") return product;
    const clash = store.products.find((item) => item.slug === product.slug && item.slug !== original);
    if (clash) return `Another product already uses the URL "${product.slug}".`;
    const index = store.products.findIndex((item) => item.slug === original);
    if (index >= 0) {
      product.addedAt = store.products[index]!.addedAt;
      store.products[index] = product;
      if (original !== product.slug) store.settings.featured = store.settings.featured.map((slug) => (slug === original ? product.slug : slug));
    } else {
      product.addedAt = Math.max(0, ...store.products.map((item) => item.addedAt)) + 1;
      store.products.unshift(product);
    }
    return null;
  });
  if (result) return { error: result };
  updateTag("catalog");
  redirect("/admin/products?saved=1");
}

export async function deleteProduct(slug: string) {
  await requireAdmin();
  await mutate((store) => {
    store.products = store.products.filter((item) => item.slug !== slug);
    store.settings.featured = store.settings.featured.filter((item) => item !== slug);
  });
  updateTag("catalog");
}

export async function toggleHidden(slug: string) {
  await requireAdmin();
  await mutate((store) => {
    const product = store.products.find((item) => item.slug === slug);
    if (product) product.hidden = !product.hidden;
  });
  updateTag("catalog");
}

export async function saveCategory(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const original = String(form.get("original") ?? "");
  const title = String(form.get("title") ?? "").trim();
  const category: StoreCategory = {
    slug: slugify(String(form.get("slug") ?? "") || title),
    title,
    blurb: String(form.get("blurb") ?? "").trim(),
    image: String(form.get("image") ?? "").trim(),
    tone: String(form.get("tone") ?? "#eceeef"),
  };
  if (!title || !category.slug) return { error: "Give the category a title." };
  if (["new", "sale", "bestsellers"].includes(category.slug)) return { error: `"${category.slug}" is reserved for a collection.` };
  if (!HEX.test(category.tone)) return { error: "Pick a background colour." };
  const error = await mutate((store) => {
    if (store.categories.some((item) => item.slug === category.slug && item.slug !== original)) return "That URL is already used by another category.";
    const index = store.categories.findIndex((item) => item.slug === original);
    if (index >= 0) {
      store.categories[index] = category;
      if (original !== category.slug) store.products.forEach((product) => product.category === original && (product.category = category.slug));
    } else store.categories.push(category);
    return null;
  });
  if (error) return { error };
  updateTag("catalog");
  return { ok: original ? "Saved" : "Category added" };
}

export async function deleteCategory(slug: string): Promise<FormState> {
  await requireAdmin();
  const error = await mutate((store) => {
    const used = store.products.filter((product) => product.category === slug).length;
    if (used) return `Move or delete its ${used} product${used === 1 ? "" : "s"} first.`;
    store.categories = store.categories.filter((item) => item.slug !== slug);
    return null;
  });
  if (error) return { error };
  updateTag("catalog");
  return { ok: "Deleted" };
}

export async function moveCategory(slug: string, direction: -1 | 1) {
  await requireAdmin();
  await mutate((store) => {
    const index = store.categories.findIndex((item) => item.slug === slug);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= store.categories.length) return;
    [store.categories[index], store.categories[target]] = [store.categories[target]!, store.categories[index]!];
  });
  updateTag("catalog");
}

/** Moves an order's units back into stock (sign 1) or out again (sign -1). */
function adjustStock(store: Store, lines: { slug: string; size: string; qty: number }[], sign: 1 | -1) {
  for (const line of lines) {
    const product = store.products.find((item) => item.slug === line.slug);
    if (product?.stock && line.size in product.stock) product.stock[line.size] = Math.max(0, product.stock[line.size]! + sign * line.qty);
  }
}

export async function setOrderStatus(id: string, status: OrderStatus) {
  await requireAdmin();
  if (!ORDER_STATUSES.includes(status)) return;
  const stockMoved = await mutate((store) => {
    const order = store.orders.find((item) => item.id === id);
    if (!order || order.status === status) return false;
    let moved = false;
    if (status === "Cancelled" && !order.restocked) {
      adjustStock(store, order.lines, 1);
      order.restocked = moved = true;
    } else if (status !== "Cancelled" && order.restocked) {
      adjustStock(store, order.lines, -1);
      order.restocked = false;
      moved = true;
    }
    order.status = status;
    order.history = [...(order.history ?? [{ at: order.placedAt, status: "Pending" }]), { at: new Date().toISOString(), status }];
    return moved;
  });
  if (stockMoved) updateTag("catalog");
}

export async function updateOrder(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  const paymentStatus = String(form.get("paymentStatus") ?? "") as PaymentStatus;
  if (!PAYMENT_STATUSES.includes(paymentStatus)) return { error: "Choose a payment status." };
  const courier = String(form.get("courier") ?? "").trim().slice(0, 60);
  const number = String(form.get("trackingNumber") ?? "").trim().slice(0, 60);
  const note = String(form.get("note") ?? "").trim().slice(0, 2000);
  const found = await mutate((store) => {
    const order = store.orders.find((item) => item.id === id);
    if (!order) return false;
    order.paymentStatus = paymentStatus;
    order.tracking = courier || number ? { courier, number } : undefined;
    order.note = note || undefined;
    return true;
  });
  return found ? { ok: "Order updated." } : { error: "Order not found." };
}

export async function savePage(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const slug = String(form.get("slug") ?? "");
  const title = String(form.get("title") ?? "").trim().slice(0, 120);
  const body = String(form.get("body") ?? "").replace(/\r\n/g, "\n").trim().slice(0, 20000);
  if (!title) return { error: "Give the page a title." };
  const found = await mutate((store) => {
    const page = store.pages.find((item) => item.slug === slug);
    if (!page) return false;
    Object.assign(page, { title, body, updatedAt: new Date().toISOString() });
    return true;
  });
  if (!found) return { error: "Page not found." };
  updateTag("catalog");
  return { ok: "Page saved. It's live on the shop." };
}

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const lines = (key: string) =>
    String(form.get(key) ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  const promoCodes = lines("promoCodes").map((line) => {
    const [code = "", percent = "", ...rest] = line.split(/[=:,@>\s]+/).filter(Boolean);
    const min = rest.map(Number).find((value) => Number.isFinite(value));
    return { code: code.toUpperCase(), percent: Number(percent), ...(min ? { minSubtotal: Math.round(min) } : {}), bad: rest.length > 0 && min === undefined };
  });
  if (promoCodes.some((item) => item.bad || !/^[A-Z0-9]{3,20}$/.test(item.code) || !(item.percent > 0 && item.percent <= 90) || (item.minSubtotal ?? 0) < 0)) {
    return { error: "Promo codes must look like CODE=10, or CODE=15 min 4999 (3–20 letters or digits, 1–90%)." };
  }
  const freeShippingOver = Math.round(Number(form.get("freeShippingOver")));
  const shippingFee = Math.round(Number(form.get("shippingFee")));
  if (!(freeShippingOver >= 0) || !(shippingFee >= 0)) return { error: "Delivery amounts must be 0 or more." };
  const gstRate = Number(form.get("gstRate"));
  const lowStockAt = Math.round(Number(form.get("lowStockAt")));
  if (!(gstRate >= 0 && gstRate <= 28)) return { error: "GST rate must be between 0 and 28%." };
  if (!(lowStockAt >= 0 && lowStockAt <= 100)) return { error: "Low stock level must be between 0 and 100." };
  const gstin = String(form.get("gstin") ?? "").trim().toUpperCase();
  if (gstin && !/^[0-9]{2}[A-Z0-9]{13}$/.test(gstin)) return { error: "A GSTIN has 15 characters, starting with the 2-digit state code." };
  const field = (key: string) => String(form.get(key) ?? "").trim().slice(0, 300);
  await mutate((store) => {
    store.settings = {
      ...store.settings,
      promos: lines("promos").slice(0, 6),
      freeShippingOver,
      shippingFee,
      promoCodes: promoCodes.map(({ bad: _bad, ...item }) => item),
      heroEyebrow: String(form.get("heroEyebrow") ?? "").trim(),
      heroTitle: String(form.get("heroTitle") ?? "").trim() || "Made to move.",
      heroText: String(form.get("heroText") ?? "").trim(),
      saleTitle: String(form.get("saleTitle") ?? "").trim(),
      saleText: String(form.get("saleText") ?? "").trim(),
      featured: form.getAll("featured").map(String).filter((slug) => store.products.some((product) => product.slug === slug)),
      gstRate,
      lowStockAt,
      business: { name: field("businessName") || store.settings.business.name, legalName: field("legalName"), gstin, address: field("businessAddress"), email: field("businessEmail"), phone: field("businessPhone") },
    };
  });
  updateTag("catalog");
  return { ok: "Settings saved. The shop is updated." };
}
