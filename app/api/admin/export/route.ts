import { cookies } from "next/headers";

import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { readStore } from "@/lib/db";

/** Quotes a value for CSV, and stops spreadsheet apps from running it as a formula. */
function cell(value: unknown) {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const csv = (rows: unknown[][]) => "﻿" + rows.map((row) => row.map(cell).join(",")).join("\r\n");

export async function GET(request: Request) {
  if (!(await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value))) {
    return Response.json({ error: "Not signed in" }, { status: 401 });
  }
  const type = new URL(request.url).searchParams.get("type");
  const store = await readStore();
  const stamp = new Date().toISOString().slice(0, 10);
  const download = (body: string, name: string, contentType: string) =>
    new Response(body, { headers: { "Content-Type": contentType, "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" } });

  if (type === "orders") {
    const rows = [["Order", "Placed", "Status", "Payment", "Payment status", "Customer", "Email", "Phone", "Address", "City", "PIN", "Items", "Subtotal", "Discount", "Promo", "Delivery", "Total", "Courier", "Tracking", "Note"]];
    for (const order of [...store.orders].sort((a, b) => b.placedAt.localeCompare(a.placedAt))) {
      const { customer } = order;
      rows.push([
        order.id, order.placedAt, order.status, order.payment, order.paymentStatus ?? "Unpaid",
        customer.name, customer.email, customer.phone, customer.address, customer.city, customer.pincode,
        order.lines.map((line) => `${line.qty}× ${line.name} (${line.color}, ${line.size})`).join("; "),
        String(order.subtotal), String(order.discount), order.promo ?? "", String(order.shipping), String(order.total),
        order.tracking?.courier ?? "", order.tracking?.number ?? "", order.note ?? "",
      ]);
    }
    return download(csv(rows), `orders-${stamp}.csv`, "text/csv; charset=utf-8");
  }

  if (type === "products") {
    const rows = [["Slug", "Name", "Category", "Price", "Original price", "Badge", "Colours", "Sizes", "Stock", "Hidden"]];
    for (const product of store.products) {
      rows.push([
        product.slug, product.name, product.category, String(product.price), product.compareAt ? String(product.compareAt) : "", product.badge ?? "",
        product.colors.map((color) => color.name).join("; "), product.sizes.join("; "),
        product.stock ? product.sizes.map((size) => `${size}: ${product.stock?.[size] ?? 0}`).join("; ") : "Not tracked",
        product.hidden ? "Yes" : "No",
      ]);
    }
    return download(csv(rows), `products-${stamp}.csv`, "text/csv; charset=utf-8");
  }

  if (type === "backup") {
    return download(JSON.stringify(store, null, 2), `store-backup-${stamp}.json`, "application/json");
  }

  return Response.json({ error: "Use ?type=orders, products or backup" }, { status: 400 });
}
