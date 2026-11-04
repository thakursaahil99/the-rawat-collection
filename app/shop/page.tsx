import type { Metadata } from "next";

import { ShopListing } from "@/components/shop-listing";
import { getCatalog } from "@/lib/db";

export const metadata: Metadata = { title: "Shop all" };

export default async function ShopPage() {
  const { products } = await getCatalog();
  return <ShopListing title="Shop all" blurb="Every piece on the rail, from socks to coats." items={products} />;
}
