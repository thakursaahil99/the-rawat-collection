import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { AdminNav } from "@/components/admin/admin-nav";
import { adminEmail } from "@/lib/auth";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

function Loading() {
  return (
    <div aria-busy="true" className="space-y-4">
      <div className="h-12 w-64 animate-pulse bg-muted" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse bg-muted" />
        ))}
      </div>
      <div className="h-80 animate-pulse bg-muted" />
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-[#f5f5f4] md:flex-row">
      <aside className="shrink-0 bg-foreground p-3 text-background md:sticky md:top-0 md:h-dvh md:w-60 md:p-5">
        <Link href="/admin" className="mb-6 hidden flex-col leading-none md:flex">
          <span className="font-display text-[0.6rem] font-semibold tracking-[0.45em] uppercase">The</span>
          <span className="font-display text-2xl font-extrabold uppercase italic">Rawat</span>
          <span className="mt-1 font-display text-[0.6rem] font-semibold tracking-[0.3em] text-background/60 uppercase">Admin</span>
        </Link>
        <Suspense>
          <AdminNav />
        </Suspense>
        <p className="mt-6 hidden truncate border-t border-background/15 pt-4 text-xs text-background/60 md:block" title={adminEmail()}>
          Main admin
          <span className="block truncate font-semibold text-background">{adminEmail()}</span>
        </p>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-8">
        <Suspense fallback={<Loading />}>{children}</Suspense>
      </main>
    </div>
  );
}
