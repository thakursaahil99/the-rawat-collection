import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAdmin } from "@/app/admin/actions";
import { PrintButton } from "@/components/admin/print-button";
import { readStore } from "@/lib/db";
import { formatPrice } from "@/lib/products";

export const metadata: Metadata = { title: "Invoice", robots: { index: false, follow: false } };

async function Invoice({ params }: { params: PageProps<"/admin/invoice/[id]">["params"] }) {
  await requireAdmin();
  const { id } = await params;
  const store = await readStore();
  const order = store.orders.find((item) => item.id === id);
  if (!order) notFound();
  const { business, gstRate } = store.settings;
  const taxable = Math.round((order.total / (1 + gstRate / 100)) * 100) / 100;
  const gst = Math.round((order.total - taxable) * 100) / 100;
  const money = (value: number) => `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="mx-auto max-w-3xl bg-background p-8 text-sm print:max-w-none print:p-0">
      <div className="mb-6 flex items-center justify-between gap-4 print:hidden">
        <Link href={`/admin/orders/${order.id}`} className="text-xs font-bold tracking-widest uppercase hover:underline">← Back to order</Link>
        <PrintButton />
      </div>
      <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-foreground pb-6">
        <div>
          <p className="font-display text-3xl font-extrabold uppercase italic">{business.name}</p>
          {business.legalName && business.legalName !== business.name && <p>{business.legalName}</p>}
          {business.address && <p className="max-w-xs whitespace-pre-line text-muted-foreground">{business.address}</p>}
          {business.gstin && <p className="mt-1">GSTIN: <span className="font-mono font-semibold">{business.gstin}</span></p>}
          {(business.email || business.phone) && <p className="text-muted-foreground">{[business.email, business.phone].filter(Boolean).join(" · ")}</p>}
        </div>
        <div className="text-right">
          <p className="font-display text-2xl font-extrabold uppercase">Tax invoice</p>
          <p>Invoice no. <span className="font-semibold">{order.id}</span></p>
          <p>Date {new Date(order.placedAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
          <p>Payment: {order.payment} ({order.paymentStatus ?? "Unpaid"})</p>
        </div>
      </header>

      <section className="grid gap-6 py-6 sm:grid-cols-2">
        <div>
          <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Bill and ship to</p>
          <p className="font-semibold">{order.customer.name}</p>
          <p>{order.customer.address}</p>
          <p>{order.customer.city} {order.customer.pincode}</p>
          <p className="text-muted-foreground">{order.customer.phone} · {order.customer.email}</p>
        </div>
      </section>

      <table className="w-full border-collapse">
        <thead>
          <tr className="border-y border-foreground text-left text-xs tracking-widest uppercase">
            <th className="py-2">Item</th>
            <th className="py-2 text-right">Qty</th>
            <th className="py-2 text-right">Rate</th>
            <th className="py-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {order.lines.map((line) => (
            <tr key={`${line.slug}-${line.color}-${line.size}`} className="border-b border-border">
              <td className="py-2">{line.name}<span className="block text-xs text-muted-foreground">{line.color} · Size {line.size}</span></td>
              <td className="py-2 text-right tabular-nums">{line.qty}</td>
              <td className="py-2 text-right tabular-nums">{formatPrice(line.price)}</td>
              <td className="py-2 text-right tabular-nums">{formatPrice(line.price * line.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="ml-auto mt-4 w-full max-w-xs space-y-1">
        <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatPrice(order.subtotal)}</dd></div>
        {order.discount > 0 && <div className="flex justify-between"><dt>Discount{order.promo && ` (${order.promo})`}</dt><dd className="tabular-nums">−{formatPrice(order.discount)}</dd></div>}
        <div className="flex justify-between"><dt>Delivery</dt><dd className="tabular-nums">{order.shipping ? formatPrice(order.shipping) : "Free"}</dd></div>
        <div className="flex justify-between border-t-2 border-foreground pt-2 text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(order.total)}</dd></div>
        {gstRate > 0 && (
          <div className="pt-2 text-xs text-muted-foreground">
            <div className="flex justify-between"><dt>Taxable value</dt><dd className="tabular-nums">{money(taxable)}</dd></div>
            <div className="flex justify-between"><dt>GST included @ {gstRate}%</dt><dd className="tabular-nums">{money(gst)}</dd></div>
          </div>
        )}
      </dl>

      <footer className="mt-12 border-t border-border pt-4 text-xs text-muted-foreground">
        Prices include GST. This is a computer-generated invoice. Check the tax split (CGST and SGST, or IGST) with your accountant.
      </footer>
    </div>
  );
}

export default function InvoicePage({ params }: PageProps<"/admin/invoice/[id]">) {
  return (
    <main className="min-h-dvh bg-[#f5f5f4] p-4 print:bg-white print:p-0">
      <Suspense fallback={<div aria-busy="true" className="mx-auto h-[80dvh] max-w-3xl animate-pulse bg-muted" />}>
        <Invoice params={params} />
      </Suspense>
    </main>
  );
}
