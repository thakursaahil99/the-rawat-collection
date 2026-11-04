import { Suspense } from "react";
import type { Metadata } from "next";

import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Admin login", robots: { index: false, follow: false } };

async function Form({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const next = (await searchParams).next;
  return <LoginForm next={typeof next === "string" ? next : "/admin"} />;
}

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-foreground p-4">
      <div className="w-full max-w-sm bg-background p-8 shadow-2xl">
        <p className="font-display text-[0.65rem] font-semibold tracking-[0.45em] uppercase">The Rawat Collection</p>
        <h1 className="mt-1 font-display text-4xl font-extrabold uppercase italic">Admin</h1>
        <p className="mt-2 text-sm text-muted-foreground">Sign in to manage products, orders and the shop.</p>
        <Suspense>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
