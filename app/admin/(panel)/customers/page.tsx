import { Suspense } from "react";

import { requireAdmin } from "@/app/admin/actions";
import { AdminLoading } from "@/components/admin/admin-loading";
import { CustomersTable, type CustomerRow } from "@/components/admin/customers-table";
import { PageHeader } from "@/components/admin/ui";
import { readStore } from "@/lib/db";

async function CustomersContent() {
  await requireAdmin();
  const { orders } = await readStore();
  const byEmail = new Map<string, CustomerRow>();
  for (const order of [...orders].sort((a, b) => a.placedAt.localeCompare(b.placedAt))) {
    const key = order.customer.email.toLowerCase();
    const row = byEmail.get(key) ?? { email: key, name: "", phone: "", city: "", orders: 0, spent: 0, lastOrder: "", lastOrderId: "" };
    // Later orders win, so the row shows the customer's latest details.
    Object.assign(row, { name: order.customer.name, phone: order.customer.phone, city: order.customer.city, lastOrder: order.placedAt, lastOrderId: order.id });
    row.orders += 1;
    if (order.status !== "Cancelled") row.spent += order.total;
    byEmail.set(key, row);
  }
  const customers = [...byEmail.values()].sort((a, b) => b.lastOrder.localeCompare(a.lastOrder));
  return (
    <div className="space-y-6">
      <PageHeader title="Customers" text={`${customers.length} customers, built from orders placed at checkout`} />
      <CustomersTable customers={customers} />
    </div>
  );
}

export default function CustomersPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <CustomersContent />
    </Suspense>
  );
}
