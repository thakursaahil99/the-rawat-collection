import Link from "next/link";

import { SwingIn } from "@/components/motion";
import { ctaClass } from "@/lib/ui";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <div className="relative w-64 pt-1">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 rounded-full bg-linear-to-b from-zinc-300 via-zinc-400 to-zinc-600" />
        <SwingIn from={30}>
          <p className="font-display text-[9rem] leading-none font-extrabold tracking-tighter italic">404</p>
        </SwingIn>
      </div>
      <h1 className="mt-4 font-display text-3xl font-extrabold uppercase italic">This hanger is empty</h1>
      <p className="mt-2 text-muted-foreground">The page you&apos;re looking for has been taken off the rail.</p>
      <Link href="/shop" className={`${ctaClass} mt-8`}>
        Back to the shop →
      </Link>
    </main>
  );
}
