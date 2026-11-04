import { Suspense } from "react";
import { notFound } from "next/navigation";

import { requireAdmin } from "@/app/admin/actions";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/ui";
import { listImages } from "@/lib/admin-images";
import { readStore } from "@/lib/db";
import { AdminLoading } from "@/components/admin/admin-loading";

async function EditProductPageContent({ params }: PageProps<"/admin/products/[slug]">) {
  await requireAdmin();
  const { slug } = await params;
  const [store, images] = await Promise.all([readStore(), listImages()]);
  const product = slug === "new" ? undefined : store.products.find((item) => item.slug === slug);
  if (slug !== "new" && !product) notFound();
  return (
    <div className="space-y-6">
      <PageHeader title={product ? product.name : "New product"} text={product ? `/product/${product.slug}` : "Add a piece to the shop."} />
      <ProductForm product={product} categories={store.categories} images={images} />
    </div>
  );
}

export default function EditProductPage(props: PageProps<"/admin/products/[slug]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <EditProductPageContent {...props} />
    </Suspense>
  );
}
