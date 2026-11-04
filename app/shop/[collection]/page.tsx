import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ShopListing } from "@/components/shop-listing";
import { collectionsOf, productsIn } from "@/lib/catalog";
import { getCatalog } from "@/lib/db";

export async function generateStaticParams() {
  return collectionsOf(await getCatalog()).map((collection) => ({ collection: collection.slug }));
}

export async function generateMetadata({ params }: PageProps<"/shop/[collection]">): Promise<Metadata> {
  const [{ collection }, catalog] = await Promise.all([params, getCatalog()]);
  return { title: collectionsOf(catalog).find((item) => item.slug === collection)?.title ?? "Shop" };
}

async function Collection({ params }: { params: PageProps<"/shop/[collection]">["params"] }) {
  const [{ collection }, catalog] = await Promise.all([params, getCatalog()]);
  const meta = collectionsOf(catalog).find((item) => item.slug === collection);
  if (!meta) notFound();
  const isCategory = catalog.categories.some((category) => category.slug === collection);
  return <ShopListing title={meta.title} blurb={meta.blurb} items={productsIn(catalog, collection)} categoryFilter={!isCategory} />;
}

function ListingSkeleton() {
  return (
    <main className="flex-1" aria-busy="true">
      <div className="h-48 animate-pulse bg-[#eceeef]" />
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-10 sm:px-6 md:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse bg-[#eceeef]" />
        ))}
      </div>
    </main>
  );
}

export default function CollectionPage({ params }: PageProps<"/shop/[collection]">) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <Collection params={params} />
    </Suspense>
  );
}
