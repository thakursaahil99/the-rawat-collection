import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";

import { requireAdmin } from "@/app/admin/actions";
import { ProductTable } from "@/components/admin/product-table";
import { buttonClass, Notice, PageHeader } from "@/components/admin/ui";
import { readStore } from "@/lib/db";
import { AdminLoading } from "@/components/admin/admin-loading";

async function ProductsPageContent({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const [store, query] = await Promise.all([readStore(), searchParams]);
  return (
    <div className="space-y-6">
      <PageHeader title="Products" text={`${store.products.length} products in ${store.categories.length} categories`}>
        <Link href="/admin/products/new" className={buttonClass}>
          <Plus className="size-4" aria-hidden="true" /> New product
        </Link>
      </PageHeader>
      {query.saved && <Notice tone="ok">Product saved. The shop shows the change now.</Notice>}
      <ProductTable products={store.products} categories={store.categories} lowStockAt={store.settings.lowStockAt} />
    </div>
  );
}

export default function ProductsPage(props: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ProductsPageContent {...props} />
    </Suspense>
  );
}
