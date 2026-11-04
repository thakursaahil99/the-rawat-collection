import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAdmin } from "@/app/admin/actions";
import { Printer } from "lucide-react";

import { OrderEditor } from "@/components/admin/order-editor";
import { StatusSelect } from "@/components/admin/orders-table";
import { ghostButtonClass, PageHeader, PaymentPill, StatusPill } from "@/components/admin/ui";
import { readStore } from "@/lib/db";
import { formatPrice } from "@/lib/products";
import { AdminLoading } from "@/components/admin/admin-loading";

async function OrderPageContent({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const order = (await readStore()).orders.find((item) => item.id === id);
  if (!order) notFound();
  const { customer } = order;
  return (
    <div className="space-y-6">
      <PageHeader title={order.id} text={`Placed ${new Date(order.placedAt).toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short" })}`}>
        <PaymentPill status={order.paymentStatus} />
        <StatusPill status={order.status} />
        <StatusSelect order={order} />
        <Link href={`/admin/invoice/${order.id}`} target="_blank" className={ghostButtonClass}>
          <Printer className="size-4" aria-hidden="true" /> Invoice
        </Link>
      </PageHeader>
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="border border-border bg-background">
          <h2 className="border-b border-border px-5 py-3 font-display text-lg font-extrabold uppercase italic">Items</h2>
          <table className="w-full text-sm">
            <tbody>
              {order.lines.map((line) => (
                <tr key={`${line.slug}-${line.color}-${line.size}`} className="border-b border-border">
                  <td className="px-5 py-3">
                    <Link href={`/product/${line.slug}`} target="_blank" className="font-semibold hover:underline">{line.name}</Link>
                    <p className="text-xs text-muted-foreground">{line.color} · Size {line.size}</p>
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums">{line.qty} × {formatPrice(line.price)}</td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatPrice(line.qty * line.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="space-y-1 px-5 py-4 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatPrice(order.subtotal)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount {order.promo && `(${order.promo})`}</dt><dd className="tabular-nums">−{formatPrice(order.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery</dt><dd className="tabular-nums">{order.shipping ? formatPrice(order.shipping) : "Free"}</dd></div>
            <div className="flex justify-between border-t border-border pt-2 text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(order.total)}</dd></div>
          </dl>
        </section>
        <div className="space-y-6">
        <section className="h-fit space-y-4 border border-border bg-background p-5 text-sm">
          <h2 className="font-display text-lg font-extrabold uppercase italic">Customer</h2>
          <div>
            <p className="font-semibold">{customer.name}</p>
            <p><a href={`mailto:${customer.email}`} className="hover:underline">{customer.email}</a></p>
            <p><a href={`tel:${customer.phone}`} className="hover:underline">{customer.phone}</a></p>
          </div>
          <div>
            <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Deliver to</p>
            <p>{customer.address}</p>
            <p>{customer.city} {customer.pincode}</p>
          </div>
          <div>
            <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Payment</p>
            <p>{order.payment}</p>
          </div>
        </section>
        <OrderEditor order={order} />
        <section className="border border-border bg-background p-5 text-sm">
          <h2 className="font-display text-lg font-extrabold uppercase italic">History</h2>
          <ol className="mt-3 space-y-2">
            {(order.history ?? [{ at: order.placedAt, status: "Pending" as const }]).map((entry, i) => (
              <li key={i} className="flex items-center justify-between gap-3">
                <StatusPill status={entry.status} />
                <span className="text-xs text-muted-foreground">{new Date(entry.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
              </li>
            ))}
          </ol>
        </section>
        </div>
      </div>
      <Link href="/admin/orders" className="text-xs font-bold tracking-widest uppercase hover:underline">← All orders</Link>
    </div>
  );
}

export default function OrderPage(props: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <OrderPageContent {...props} />
    </Suspense>
  );
}
