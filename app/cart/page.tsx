import type { Metadata } from "next";

import { BagView } from "@/components/checkout-views";

export const metadata: Metadata = { title: "Your bag" };

export default function CartPage() {
  return <BagView />;
}
