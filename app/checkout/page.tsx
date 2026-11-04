import type { Metadata } from "next";

import { CheckoutView } from "@/components/checkout-views";

export const metadata: Metadata = { title: "Checkout" };

export default function CheckoutPage() {
  return <CheckoutView />;
}
