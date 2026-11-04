import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getCatalog } from "@/lib/db";

export async function generateStaticParams() {
  return (await getCatalog()).pages.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: PageProps<"/info/[slug]">): Promise<Metadata> {
  const [{ slug }, catalog] = await Promise.all([params, getCatalog()]);
  return { title: catalog.pages.find((page) => page.slug === slug)?.title ?? "Page not found" };
}

/** Renders the admin's plain-text format: "## " headings, "- " bullets, blank lines between paragraphs. */
function Body({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  return (
    <div className="space-y-5 leading-relaxed text-muted-foreground">
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        if (lines.every((line) => line.startsWith("- "))) {
          return (
            <ul key={i} className="list-disc space-y-1.5 pl-5">
              {lines.map((line) => <li key={line}>{line.slice(2)}</li>)}
            </ul>
          );
        }
        if (lines[0]?.startsWith("## ")) {
          const rest = lines.slice(1);
          return (
            <div key={i} className="space-y-3">
              <h2 className="pt-2 font-display text-2xl font-extrabold text-foreground uppercase italic">{lines[0].slice(3)}</h2>
              {rest.length > 0 && (rest.every((line) => line.startsWith("- ")) ? (
                <ul className="list-disc space-y-1.5 pl-5">{rest.map((line) => <li key={line}>{line.slice(2)}</li>)}</ul>
              ) : (
                <p>{rest.join(" ")}</p>
              ))}
            </div>
          );
        }
        return <p key={i}>{lines.join(" ")}</p>;
      })}
    </div>
  );
}

async function InfoContent({ params }: { params: PageProps<"/info/[slug]">["params"] }) {
  const [{ slug }, catalog] = await Promise.all([params, getCatalog()]);
  const page = catalog.pages.find((item) => item.slug === slug);
  if (!page) notFound();
  const { business } = catalog.settings;
  return (
    <article>
      <h1 className="font-display text-5xl font-extrabold tracking-tight uppercase italic md:text-6xl">{page.title}</h1>
      <div className="mt-8">
        <Body text={page.body} />
      </div>
      {slug === "contact" && (business.email || business.phone || business.address) && (
        <dl className="mt-8 grid gap-4 border-2 border-foreground p-6 text-sm sm:grid-cols-3">
          {business.email && <div><dt className="font-bold tracking-widest uppercase">Email</dt><dd><a href={`mailto:${business.email}`} className="underline">{business.email}</a></dd></div>}
          {business.phone && <div><dt className="font-bold tracking-widest uppercase">Phone</dt><dd><a href={`tel:${business.phone}`} className="underline">{business.phone}</a></dd></div>}
          {business.address && <div><dt className="font-bold tracking-widest uppercase">Address</dt><dd>{business.address}</dd></div>}
        </dl>
      )}
      <p className="mt-12 text-sm">
        Questions? <Link href="/info/contact" className="font-semibold underline">Contact us</Link> or <Link href="/track" className="font-semibold underline">track an order</Link>.
      </p>
    </article>
  );
}

export default function InfoPage({ params }: PageProps<"/info/[slug]">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6">
      <Suspense fallback={<div aria-busy="true" className="h-96 animate-pulse bg-muted" />}>
        <InfoContent params={params} />
      </Suspense>
    </main>
  );
}
