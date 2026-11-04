import type { Metadata } from "next";

import { TrackOrder } from "@/components/track-order";

export const metadata: Metadata = { title: "Track your order" };

export default function TrackPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6">
      <h1 className="font-display text-5xl font-extrabold tracking-tight uppercase italic md:text-6xl">Track your order</h1>
      <p className="mt-2 mb-8 text-muted-foreground">Enter the order number from your confirmation and the email you used at checkout.</p>
      <TrackOrder />
    </main>
  );
}
