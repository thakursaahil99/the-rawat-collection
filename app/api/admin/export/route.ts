import { cookies } from "next/headers";

import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { buildReport, parseRange, sampleOrders } from "@/lib/analytics";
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

  if (type === "analytics") {
    const params = new URL(request.url).searchParams;
    const range = parseRange(params.get("range"));
    const now = new Date();
    const orders = params.get("demo") === "1" ? sampleOrders(store.products, store.settings, now) : store.orders;
    const report = buildReport({ orders, products: store.products, categories: store.categories, settings: store.settings, range, now });
    const k = report.kpis;
    const rows: unknown[][] = [
      ["Sales report", range, params.get("demo") === "1" ? "SAMPLE DATA" : ""],
      [],
      ["Measure", "This period", "Previous period"],
      ["Revenue", k.revenue.value, k.revenue.previous ?? ""],
      ["Orders", k.orders.value, k.orders.previous ?? ""],
      ["Avg order value", Math.round(k.aov.value), k.aov.previous === null ? "" : Math.round(k.aov.previous)],
      ["Units sold", k.units.value, k.units.previous ?? ""],
      ["Customers", k.customers.value, k.customers.previous ?? ""],
      ["Cancel rate %", (k.cancelRate.value * 100).toFixed(1), k.cancelRate.previous === null ? "" : (k.cancelRate.previous * 100).toFixed(1)],
      ["Discounts", report.discount],
      ["Delivery charged", report.shipping],
      ["GST included (est.)", Math.round(report.gst)],
      [],
      [report.bucket === "day" ? "Day" : "Month", "Orders", "Revenue"],
      ...report.series.map((point) => [point.key, point.orders, point.revenue]),
      [],
      ["Product", "Units", "Revenue"],
      ...report.products.map((row) => [row.name, row.units, row.revenue]),
      [],
      ["Category", "Revenue"],
      ...report.categories.map((row) => [row.label, row.value]),
      [],
      ["City", "Revenue"],
      ...report.cities.map((row) => [row.label, row.value]),
    ];
    return download(csv(rows), `sales-report-${range}-${stamp}.csv`, "text/csv; charset=utf-8");
  }

  if (type === "backup") {
    return download(JSON.stringify(store, null, 2), `store-backup-${stamp}.json`, "application/json");
  }

  return Response.json({ error: "Use ?type=orders, products or backup" }, { status: 400 });
}
