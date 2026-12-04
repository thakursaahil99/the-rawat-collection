"use client";

import * as React from "react";
import Link from "next/link";
import { Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";

import { ProductImage } from "@/components/product-image";
import { useCatalog } from "@/components/catalog-provider";
import { RESERVED_COLLECTIONS } from "@/lib/catalog";
import { site, type Product } from "@/lib/products";
import { setCartOpen, setSearchOpen, useCart, useUI, useWishlist } from "@/lib/store";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const NAV = [
  { href: "/shop/new", label: "New" },
  { href: "/shop", label: "Shop", mega: true },
  { href: "/spotlight", label: "Spotlight" },
  { href: "/runway", label: "Runway" },
  { href: "/shop/bestsellers", label: "Bestsellers" },
  { href: "/shop/sale", label: "Sale", accent: true },
];

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" aria-label={`${site.name} home`} className={cn("group flex flex-col leading-none", className)}>
      <span className="font-display text-[0.6rem] font-semibold tracking-[0.45em] uppercase">The</span>
      <span className="font-display text-2xl font-extrabold tracking-tight uppercase italic transition-transform duration-300 group-hover:-skew-x-6">{site.short}</span>
      <span className="font-display text-[0.6rem] font-semibold tracking-[0.3em] uppercase">Collection</span>
    </Link>
  );
}

function PromoBar() {
  const promos = useCatalog().settings.promos;
  const [index, setIndex] = React.useState(0);
  React.useEffect(() => {
    if (promos.length < 2) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % promos.length), 4000);
    return () => window.clearInterval(timer);
  }, [promos.length]);
  if (promos.length === 0) return null;
  return (
    <div className="relative flex h-8 items-center justify-center overflow-hidden bg-foreground text-[11px] font-semibold tracking-[0.2em] text-background uppercase">
      <AnimatePresence mode="wait">
        <motion.p key={index} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }}>
          {promos[index % promos.length]}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

function CountBadge({ count }: { count: number }) {
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.span
          key={count}
          initial={{ scale: 0.3, y: -6 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0 }}
          transition={{ type: "spring", stiffness: 600, damping: 14 }}
          className="absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#d4341f] px-1 text-[10px] font-bold text-white tabular-nums"
        >
          {count}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

function MegaMenu({ onNavigate }: { onNavigate: () => void }) {
  const { categories } = useCatalog();
  return (
    <motion.div
      initial={{ clipPath: "inset(0 0 100% 0)" }}
      animate={{ clipPath: "inset(0 0 0% 0)" }}
      exit={{ clipPath: "inset(0 0 100% 0)" }}
      transition={{ duration: 0.45, ease: EASE }}
      className="absolute inset-x-0 top-full hidden border-b border-border bg-background shadow-[0_30px_60px_-30px_rgb(0_0_0/0.35)] md:block"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_3fr] gap-10 px-6 py-8">
        <div>
          <p className="font-display text-sm font-bold tracking-widest uppercase">Collections</p>
          <ul className="mt-4 space-y-2.5">
            {[{ slug: "", title: "Shop all" }, ...RESERVED_COLLECTIONS].map((item, i) => (
              <motion.li key={item.slug} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
                <Link href={`/shop${item.slug ? `/${item.slug}` : ""}`} onClick={onNavigate} className="text-sm text-muted-foreground transition-colors hover:text-foreground hover:underline">
                  {item.title}
                </Link>
              </motion.li>
            ))}
          </ul>
        </div>
        <ul className="grid grid-cols-5 gap-3">
          {categories.map((category, i) => {
            const sample = { slug: category.slug, name: category.title, image: category.image, tintFrom: 0, colors: [] } as unknown as Product;
            return (
              <motion.li key={category.slug} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + i * 0.06, ease: EASE, duration: 0.5 }}>
                <Link href={`/shop/${category.slug}`} onClick={onNavigate} className="group block p-3 transition-colors" style={{ backgroundColor: category.tone }}>
                  <ProductImage product={sample} sizes="10vw" className="mx-auto w-1/2 group-hover:animate-swing motion-reduce:animate-none" />
                  <p className="mt-2 font-display text-sm font-bold tracking-wide uppercase">{category.title}</p>
                </Link>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </motion.div>
  );
}

export function SiteHeader() {
  const { categories } = useCatalog();
  const [hidden, setHidden] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [mega, setMega] = React.useState(false);
  const [mobile, setMobile] = React.useState(false);
  const { scrollY } = useScroll();
  const lines = useCart();
  const wishlist = useWishlist();
  const { bump } = useUI();
  const count = lines.reduce((sum, line) => sum + line.qty, 0);

  useMotionValueEvent(scrollY, "change", (y) => {
    const previous = scrollY.getPrevious() ?? 0;
    setScrolled(y > 8);
    setHidden(y > 160 && y > previous && !mega && !mobile);
  });

  React.useEffect(() => {
    if (!mobile) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = "";
    };
  }, [mobile]);

  return (
    <motion.header
      animate={{ y: hidden ? "-100%" : 0 }}
      transition={{ duration: 0.4, ease: EASE }}
      className={cn("sticky top-0 z-40 bg-background transition-shadow duration-300", scrolled && "shadow-[0_6px_24px_rgb(0_0_0/0.07)]")}
      onPointerLeave={() => setMega(false)}
    >
      <PromoBar />
      <div className="relative border-b border-border">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Open menu" onClick={() => setMobile(true)} className="grid size-9 place-items-center md:hidden">
              <Menu className="size-5" />
            </button>
            <Logo />
          </div>
          <nav aria-label="Main" className="hidden h-full items-stretch md:flex">
            {NAV.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onPointerEnter={() => setMega(Boolean(item.mega))}
                onFocus={() => setMega(Boolean(item.mega))}
                className={cn(
                  "relative flex items-center px-4 font-display text-sm font-bold tracking-widest uppercase after:absolute after:inset-x-4 after:bottom-0 after:h-[3px] after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 hover:after:scale-x-100",
                  item.accent && "text-[#d4341f]",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Search" onClick={() => setSearchOpen(true)} className="grid size-10 place-items-center transition-transform hover:-translate-y-0.5">
              <Search className="size-5" />
            </button>
            <Link href="/wishlist" aria-label={`Wishlist, ${wishlist.length} items`} className="relative grid size-10 place-items-center transition-transform hover:-translate-y-0.5">
              <Heart className="size-5" />
              <CountBadge count={wishlist.length} />
            </Link>
            <motion.button
              id="cart-button"
              type="button"
              key={bump}
              animate={bump ? { scale: [1, 1.35, 0.9, 1.1, 1], rotate: [0, -12, 10, -4, 0] } : undefined}
              transition={{ duration: 0.7, delay: bump ? 0.75 : 0 }}
              aria-label={`Bag, ${count} items`}
              onClick={() => setCartOpen(true)}
              className="relative grid size-10 place-items-center"
            >
              <ShoppingBag className="size-5" />
              <CountBadge count={count} />
            </motion.button>
          </div>
        </div>
        <AnimatePresence>{mega && <MegaMenu onNavigate={() => setMega(false)} />}</AnimatePresence>
      </div>

      <AnimatePresence>
        {mobile && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm md:hidden"
              onClick={() => setMobile(false)}
            />
            <motion.nav
              aria-label="Mobile"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.45, ease: EASE }}
              className="fixed inset-y-0 left-0 z-50 flex w-[86%] max-w-sm flex-col overflow-y-auto bg-background md:hidden"
              onKeyDown={(event) => event.key === "Escape" && setMobile(false)}
            >
              <div className="flex h-16 items-center justify-between border-b border-border px-4">
                <Logo />
                <button type="button" aria-label="Close menu" onClick={() => setMobile(false)} className="grid size-9 place-items-center">
                  <X className="size-5" />
                </button>
              </div>
              <ul className="flex flex-col px-4 py-4">
                {[...NAV.filter((item) => !item.mega), ...categories.map((category) => ({ href: `/shop/${category.slug}`, label: category.title, accent: false }))].map((item, i) => (
                  <motion.li key={item.href} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.04, ease: EASE }}>
                    <Link
                      href={item.href}
                      onClick={() => setMobile(false)}
                      className={cn("flex items-center justify-between border-b border-border py-4 font-display text-xl font-bold tracking-wide uppercase", item.accent && "text-[#d4341f]")}
                    >
                      {item.label}
                      <span aria-hidden="true">→</span>
                    </Link>
                  </motion.li>
                ))}
              </ul>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
