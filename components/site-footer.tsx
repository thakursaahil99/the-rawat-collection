import Link from "next/link";

import { Reveal } from "@/components/motion";
import { collectionsOf } from "@/lib/catalog";
import { getCatalog } from "@/lib/db";
import { site } from "@/lib/products";

export async function SiteFooter() {
  const catalog = await getCatalog();
  const { categories, settings, pages } = catalog;
  const columns = [
    { title: "Shop", links: [{ href: "/shop", label: "Shop all" }, ...categories.map((category) => ({ href: `/shop/${category.slug}`, label: category.title }))] },
    { title: "Collections", links: collectionsOf(catalog).slice(categories.length).map((item) => ({ href: `/shop/${item.slug}`, label: item.title })) },
    { title: "Your account", links: [{ href: "/cart", label: "Bag" }, { href: "/wishlist", label: "Wishlist" }, { href: "/track", label: "Track order" }] },
    { title: "Help", links: pages.map((page) => ({ href: `/info/${page.slug}`, label: page.title })) },
  ];
  return (
    <footer className="mt-auto overflow-hidden bg-foreground text-background">
      <Reveal className="mx-auto grid max-w-7xl gap-10 px-4 pt-16 pb-10 sm:px-6 sm:grid-cols-2 md:grid-cols-[2fr_1fr_1fr_1fr_1fr]">
        <div>
          <p className="font-display text-3xl font-extrabold uppercase italic">Made to move. Built to last.</p>
          <p className="mt-3 max-w-xs text-sm text-background/60">
            {site.tagline} Free delivery over ₹{settings.freeShippingOver.toLocaleString("en-IN")} and 30-day returns.
          </p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <p className="font-display text-sm font-bold tracking-widest uppercase">{column.title}</p>
            <ul className="mt-4 space-y-2.5 text-sm text-background/60">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="inline-block transition-[color,transform] duration-300 hover:translate-x-1 hover:text-background">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Reveal>
      <Reveal y={80} className="select-none px-2 text-center font-display text-[22vw] leading-[0.8] font-extrabold tracking-tighter uppercase italic text-background/10" aria-hidden="true">
        {site.short}
      </Reveal>
      <div className="border-t border-background/15">
        <p className="mx-auto max-w-7xl px-4 pt-6 text-sm text-background/80 sm:px-6">
          Designed &amp; built by <span className="font-display text-base font-extrabold tracking-wide text-background uppercase italic">{site.creator}</span>
        </p>
        <p className="mx-auto max-w-7xl px-4 pt-2 pb-6 text-xs text-background/50 sm:px-6">
          © {site.name}. All rights reserved. Demo store: no real orders or payments. Photos from{" "}
          <a href="https://unsplash.com" className="underline underline-offset-2 hover:text-background">Unsplash</a> and{" "}
          <a href="https://www.pexels.com" className="underline underline-offset-2 hover:text-background">Pexels</a>.
        </p>
      </div>
    </footer>
  );
}
