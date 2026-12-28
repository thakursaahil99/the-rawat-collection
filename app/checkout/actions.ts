"use server";

import { updateTag } from "next/cache";

import { stockLeft } from "@/lib/catalog";
import { mutate, type StoredOrder } from "@/lib/db";

export type CheckoutInput = {
  lines: { slug: string; color: string; size: string; qty: number }[];
  customer: StoredOrder["customer"];
  payment: string;
  promo?: string;
};

const PAYMENTS = ["Cash on delivery", "UPI on delivery"];

/** Records an order. Prices, stock rules and totals come from the store, never from the browser. */
export async function placeOrder(input: CheckoutInput): Promise<{ order: StoredOrder } | { error: string }> {
  const customer = Object.fromEntries(Object.entries(input.customer ?? {}).map(([key, value]) => [key, String(value ?? "").trim().slice(0, 200)])) as StoredOrder["customer"];
  if (!customer.name || !/^\S+@\S+\.\S+$/.test(customer.email) || !/^[0-9+ ]{10,14}$/.test(customer.phone) || !customer.address || !customer.city || !/^[0-9]{6}$/.test(customer.pincode)) {
    return { error: "Please check your contact and delivery details." };
  }
  if (!PAYMENTS.includes(input.payment)) return { error: "Choose a payment method." };
  if (!Array.isArray(input.lines) || input.lines.length === 0 || input.lines.length > 50) return { error: "Your bag is empty." };

  const result = await mutate((store) => {
    const lines: StoredOrder["lines"] = [];
    const wanted = new Map<string, number>();
    for (const line of input.lines) {
      const product = store.products.find((item) => item.slug === line.slug && !item.hidden);
      const qty = Math.round(Number(line.qty));
      if (!product || !product.colors.some((color) => color.name === line.color) || !product.sizes.includes(line.size) || !(qty >= 1 && qty <= 10)) {
        return { error: `"${product?.name ?? line.slug}" in your bag is no longer available as chosen. Please update your bag.` };
      }
      const key = `${product.slug}|${line.size}`;
      wanted.set(key, (wanted.get(key) ?? 0) + qty);
      if (wanted.get(key)! > stockLeft(product, line.size)) {
        const left = stockLeft(product, line.size);
        return { error: left > 0 ? `Only ${left} left of "${product.name}" in size ${line.size}. Please update your bag.` : `"${product.name}" in size ${line.size} just sold out. Please update your bag.` };
      }
      lines.push({ slug: product.slug, name: product.name, color: line.color, size: line.size, qty, price: product.price });
    }
    for (const line of lines) {
      const product = store.products.find((item) => item.slug === line.slug);
      if (product?.stock) product.stock[line.size] = Math.max(0, (product.stock[line.size] ?? 0) - line.qty);
    }
    const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0);
    const promo = store.settings.promoCodes.find((item) => item.code === input.promo?.trim().toUpperCase());
    const discount = promo && subtotal >= (promo.minSubtotal ?? 0) ? Math.round((subtotal * promo.percent) / 100) : 0;
    const shipping = subtotal - discount >= store.settings.freeShippingOver ? 0 : store.settings.shippingFee;
    const order: StoredOrder = {
      id: `TRC-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      placedAt: new Date().toISOString(),
      status: "Pending",
      lines,
      subtotal,
      discount,
      shipping,
      total: subtotal - discount + shipping,
      promo: discount ? promo?.code : undefined,
      payment: input.payment,
      customer,
      paymentStatus: "Unpaid",
      history: [{ at: new Date().toISOString(), status: "Pending" }],
    };
    store.orders.push(order);
    return { order };
  });
  // Stock moved, so sold-out sizes must show in the shop straight away.
  if ("order" in result) updateTag("catalog");
  return result;
}
