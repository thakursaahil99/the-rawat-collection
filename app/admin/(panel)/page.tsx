import { Suspense } from "react";
import Link from "next/link";

import { requireAdmin } from "@/app/admin/actions";
import { PageHeader, StatCard, StatusPill } from "@/components/admin/ui";
import { readStore } from "@/lib/db";
import { formatPrice } from "@/lib/products";
import { AdminLoading } from "@/components/admin/admin-loading";

async function DashboardContent() {
  await requireAdmin();
  const store = await readStore();
  const live = store.orders.filter((order) => order.status !== "Cancelled");
  const revenue = live.reduce((sum, order) => sum + order.total, 0);
  const pending = store.orders.filter((order) => order.status === "Pending").length;
  const units = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const order of live) {
    for (const line of order.lines) {
      const entry = units.get(line.slug) ?? { name: line.name, qty: 0, revenue: 0 };
      entry.qty += line.qty;
      entry.revenue += line.qty * line.price;
      units.set(line.slug, entry);
    }
  }
  const top = [...units.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  const recent = [...store.orders].sort((a, b) => b.placedAt.localeCompare(a.placedAt)).slice(0, 6);
  const hidden = store.products.filter((product) => product.hidden).length;
  const unpaid = live.filter((order) => (order.paymentStatus ?? "Unpaid") === "Unpaid");
  const { lowStockAt } = store.settings;
  const lowStock = store.products
    .filter((product) => product.stock)
    .flatMap((product) => product.sizes.map((size) => ({ product, size, units: product.stock?.[size] ?? 0 })))
    .filter((entry) => entry.units <= lowStockAt)
    .sort((a, b) => a.units - b.units);

  return (
    <div className="space-y-8">
      <PageHeader title="Dashboard" text="How the shop is doing at a glance.">
        <Link href="/admin/analytics" className="inline-flex h-10 items-center justify-center gap-2 bg-foreground px-4 text-xs font-bold tracking-widest text-background uppercase transition-opacity hover:opacity-85">Full analytics →</Link>
      </PageHeader>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue" value={formatPrice(revenue)} hint="All orders except cancelled" />
        <StatCard label="Orders" value={String(store.orders.length)} hint={`${pending} waiting to be confirmed`} />
        <StatCard label="To collect" value={formatPrice(unpaid.reduce((sum, order) => sum + order.total, 0))} hint={`${unpaid.length} unpaid orders (cash or UPI on delivery)`} />
        <StatCard label="Products" value={String(store.products.length)} hint={`${store.categories.length} categories · ${hidden} hidden · ${lowStock.length} sizes low`} />
      </div>
      {lowStock.length > 0 && (
        <section className="border border-amber-300 bg-amber-50">
          <h2 className="border-b border-amber-300 px-5 py-3 font-display text-lg font-extrabold uppercase italic">Low stock</h2>
          <ul className="grid gap-x-6 px-5 py-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {lowStock.slice(0, 12).map(({ product, size, units }) => (
              <li key={`${product.slug}-${size}`} className="flex justify-between gap-3 py-1.5">
                <Link href={`/admin/products/${product.slug}`} className="truncate font-semibold hover:underline">{product.name} · {size}</Link>
                <span className={units === 0 ? "font-bold text-[#b42318]" : "text-amber-900"}>{units === 0 ? "Sold out" : `${units} left`}</span>
              </li>
            ))}
          </ul>
          {lowStock.length > 12 && <p className="px-5 pb-3 text-xs text-amber-900">and {lowStock.length - 12} more</p>}
        </section>
      )}
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section className="border border-border bg-background">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <h2 className="font-display text-lg font-extrabold uppercase italic">Recent orders</h2>
            <Link href="/admin/orders" className="text-xs font-bold tracking-widest uppercase hover:underline">All orders →</Link>
          </div>
          {recent.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">No orders yet. Orders placed at checkout appear here.</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {recent.map((order) => (
                  <tr key={order.id} className="border-b border-border last:border-0">
                    <td className="px-5 py-3">
                      <Link href={`/admin/orders/${order.id}`} className="font-semibold hover:underline">{order.id}</Link>
                      <p className="text-xs text-muted-foreground">{order.customer.name}</p>
                    </td>
                    <td className="px-5 py-3 text-xs text-muted-foreground">{new Date(order.placedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</td>
                    <td className="px-5 py-3"><StatusPill status={order.status} /></td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatPrice(order.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section className="border border-border bg-background">
          <h2 className="border-b border-border px-5 py-3 font-display text-lg font-extrabold uppercase italic">Top sellers</h2>
          {top.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">Sales will show here.</p>
          ) : (
            <ol className="divide-y divide-border">
              {top.map((item, i) => (
                <li key={item.name} className="flex items-center gap-3 px-5 py-3 text-sm">
                  <span className="grid size-6 place-items-center bg-foreground text-xs font-bold text-background">{i + 1}</span>
                  <span className="flex-1 truncate font-semibold">{item.name}</span>
                  <span className="text-muted-foreground tabular-nums">{item.qty} sold</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}

export default function Dashboard() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <DashboardContent />
    </Suspense>
  );
}
