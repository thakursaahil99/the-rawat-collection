import { Suspense } from "react";
import { requireAdmin } from "@/app/admin/actions";
import { CategoryManager } from "@/components/admin/category-manager";
import { PageHeader } from "@/components/admin/ui";
import { listImages } from "@/lib/admin-images";
import { readStore } from "@/lib/db";
import { AdminLoading } from "@/components/admin/admin-loading";

async function CategoriesPageContent() {
  await requireAdmin();
  const [store, images] = await Promise.all([readStore(), listImages()]);
  const counts = Object.fromEntries(store.categories.map((category) => [category.slug, store.products.filter((product) => product.category === category.slug).length]));
  return (
    <div className="space-y-6">
      <PageHeader title="Categories" text="Each category gets its own shop page, menu tile and home page tile, in this order." />
      <CategoryManager categories={store.categories} counts={counts} images={images} />
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <CategoriesPageContent />
    </Suspense>
  );
}
