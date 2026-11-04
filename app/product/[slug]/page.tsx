import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { ProductCard } from "@/components/product-card";
import { ProductView } from "@/components/product-view";
import { RecentlyViewed } from "@/components/recently-viewed";
import { findProduct } from "@/lib/catalog";
import { getCatalog } from "@/lib/db";

export async function generateStaticParams() {
  return (await getCatalog()).products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const [{ slug }, catalog] = await Promise.all([params, getCatalog()]);
  const product = findProduct(catalog, slug);
  return product ? { title: product.name, description: product.description } : { title: "Product not found" };
}

async function ProductContent({ params }: { params: PageProps<"/product/[slug]">["params"] }) {
  const [{ slug }, catalog] = await Promise.all([params, getCatalog()]);
  const { products } = catalog;
  const product = findProduct(catalog, slug);
  if (!product) notFound();
  const related = [
    ...products.filter((item) => item.category === product.category && item.slug !== product.slug),
    ...products.filter((item) => item.category !== product.category),
  ].slice(0, 4);

  return (
    <>
      <ProductView product={product} />
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <Reveal>
          <h2 className="font-display text-4xl font-extrabold tracking-tight uppercase italic">You may also like</h2>
        </Reveal>
        <Stagger className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {related.map((item) => (
            <StaggerItem key={item.slug}>
              <ProductCard product={item} />
            </StaggerItem>
          ))}
        </Stagger>
      </section>
      <RecentlyViewed exclude={product.slug} />
    </>
  );
}

function ProductSkeleton() {
  return (
    <div aria-busy="true" className="mx-auto grid max-w-7xl gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[1.25fr_1fr]">
      <div className="aspect-[4/5] animate-pulse bg-[#eceeef]" />
      <div className="space-y-4">
        <div className="h-14 w-3/4 animate-pulse bg-[#eceeef]" />
        <div className="h-6 w-1/3 animate-pulse bg-[#eceeef]" />
        <div className="h-24 animate-pulse bg-[#eceeef]" />
        <div className="h-12 animate-pulse bg-[#eceeef]" />
      </div>
    </div>
  );
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <main className="flex-1">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductContent params={params} />
      </Suspense>
    </main>
  );
}
