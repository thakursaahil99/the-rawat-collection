"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, Search } from "lucide-react";

import { setOrderStatus } from "@/app/admin/actions";
import { ghostButtonClass, inputClass, PaymentPill, StatusPill } from "@/components/admin/ui";
import type { StoredOrder } from "@/lib/db";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/order-status";
import { formatPrice } from "@/lib/products";
import { cn } from "@/lib/utils";

export function StatusSelect({ order }: { order: StoredOrder }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  return (
    <select
      aria-label={`Status of ${order.id}`}
      value={order.status}
      disabled={busy}
      onChange={async (event) => {
        setBusy(true);
        await setOrderStatus(order.id, event.target.value as OrderStatus);
        setBusy(false);
        router.refresh();
      }}
      className={cn(inputClass, "h-9 w-36")}
    >
      {ORDER_STATUSES.map((status) => (
        <option key={status}>{status}</option>
      ))}
    </select>
  );
}

export function OrdersTable({ orders }: { orders: StoredOrder[] }) {
  const [filter, setFilter] = React.useState<OrderStatus | "">("");
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const shown = orders
    .filter((order) => !filter || order.status === filter)
    .filter((order) => !q || [order.id, order.customer.name, order.customer.email, order.customer.phone].some((value) => value.toLowerCase().includes(q)));
  return (
    <div className="border border-border bg-background">
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
        <label className="relative min-w-56 flex-1">
          <Search className="absolute top-3 left-3 size-4 text-muted-foreground" aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search order number, name, email or phone" aria-label="Search orders" className={cn(inputClass, "pl-9")} />
        </label>
        <a href="/api/admin/export?type=orders" className={ghostButtonClass}>
          <Download className="size-4" aria-hidden="true" /> Download CSV
        </a>
      </div>
      <div className="flex flex-wrap gap-1 border-b border-border p-3">
        {(["", ...ORDER_STATUSES] as const).map((status) => (
          <button
            key={status || "all"}
            type="button"
            aria-pressed={filter === status}
            onClick={() => setFilter(status)}
            className={cn("px-3 py-1.5 text-xs font-bold tracking-widest uppercase", filter === status ? "bg-foreground text-background" : "hover:bg-muted")}
          >
            {status || "All"} ({status ? orders.filter((order) => order.status === status).length : orders.length})
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs tracking-widest text-muted-foreground uppercase">
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((order) => (
              <tr key={order.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3">
                  <Link href={`/admin/orders/${order.id}`} className="font-semibold hover:underline">{order.id}</Link>
                  <p className="text-xs text-muted-foreground">{new Date(order.placedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium">{order.customer.name}</p>
                  <p className="text-xs text-muted-foreground">{order.customer.city}</p>
                </td>
                <td className="px-4 py-3 text-xs">{order.lines.reduce((sum, line) => sum + line.qty, 0)} items</td>
                <td className="px-4 py-3 text-xs">
                  <PaymentPill status={order.paymentStatus} />
                  <p className="mt-1 text-muted-foreground">{order.payment}</p>
                </td>
                <td className="px-4 py-3 font-semibold tabular-nums">{formatPrice(order.total)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <StatusPill status={order.status} />
                    <StatusSelect order={order} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted-foreground">No orders here yet.</p>}
      </div>
    </div>
  );
}
