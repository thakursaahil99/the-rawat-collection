import { Suspense } from "react";
import { requireAdmin } from "@/app/admin/actions";
import { OrdersTable } from "@/components/admin/orders-table";
import { PageHeader } from "@/components/admin/ui";
import { readStore } from "@/lib/db";
import { AdminLoading } from "@/components/admin/admin-loading";

async function OrdersPageContent() {
  await requireAdmin();
  const store = await readStore();
  const orders = [...store.orders].sort((a, b) => b.placedAt.localeCompare(a.placedAt));
  return (
    <div className="space-y-6">
      <PageHeader title="Orders" text={`${orders.length} orders placed at checkout`} />
      <OrdersTable orders={orders} />
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <OrdersPageContent />
    </Suspense>
  );
}
