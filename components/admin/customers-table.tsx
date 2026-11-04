"use client";

import * as React from "react";
import Link from "next/link";
import { Search } from "lucide-react";

import { inputClass } from "@/components/admin/ui";
import { formatPrice } from "@/lib/products";
import { cn } from "@/lib/utils";

export type CustomerRow = { email: string; name: string; phone: string; city: string; orders: number; spent: number; lastOrder: string; lastOrderId: string };

export function CustomersTable({ customers }: { customers: CustomerRow[] }) {
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const shown = customers.filter((row) => !q || [row.name, row.email, row.phone, row.city].some((value) => value.toLowerCase().includes(q)));
  return (
    <div className="border border-border bg-background">
      <div className="border-b border-border p-3">
        <label className="relative block max-w-md">
          <Search className="absolute top-3 left-3 size-4 text-muted-foreground" aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, phone or city" aria-label="Search customers" className={cn(inputClass, "pl-9")} />
        </label>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs tracking-widest text-muted-foreground uppercase">
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3 text-right">Orders</th>
              <th className="px-4 py-3 text-right">Spent</th>
              <th className="px-4 py-3">Last order</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.email} className="border-b border-border last:border-0">
                <td className="px-4 py-3">
                  <p className="font-semibold">{row.name}</p>
                  <a href={`mailto:${row.email}`} className="text-xs text-muted-foreground hover:underline">{row.email}</a>
                </td>
                <td className="px-4 py-3"><a href={`tel:${row.phone}`} className="hover:underline">{row.phone}</a></td>
                <td className="px-4 py-3">{row.city}</td>
                <td className="px-4 py-3 text-right tabular-nums">{row.orders}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatPrice(row.spent)}</td>
                <td className="px-4 py-3">
                  <Link href={`/admin/orders/${row.lastOrderId}`} className="font-semibold hover:underline">{row.lastOrderId}</Link>
                  <p className="text-xs text-muted-foreground">{new Date(row.lastOrder).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted-foreground">{customers.length ? "No customers match." : "Customers appear here after their first order."}</p>}
      </div>
    </div>
  );
}
