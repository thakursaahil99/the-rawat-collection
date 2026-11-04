import Link from "next/link";
import { ArrowRight, Leaf, RotateCcw, Truck } from "lucide-react";

import { Magnetic } from "@/components/flourish";
import { HorizontalRail } from "@/components/horizontal-rail";
import { CountUp, Parallax, Reveal, SplitText, Stagger, StaggerItem, SwingIn } from "@/components/motion";
import { NewsletterForm } from "@/components/newsletter-form";
import { ProductCard } from "@/components/product-card";
import { ProductImage } from "@/components/product-image";
import { Tilt } from "@/components/tilt";
import { ClothingRailHero } from "@/components/ui/product-rail-gallery";
import { findProduct, productsIn, railItems } from "@/lib/catalog";
import { getCatalog } from "@/lib/db";
import { formatPrice, site, type Product } from "@/lib/products";
import { ctaClass, ctaOutlineClass } from "@/lib/ui";
import { cn } from "@/lib/utils";

export default async function Home() {
  const catalog = await getCatalog();
  const { categories, products, settings } = catalog;
  const sale = productsIn(catalog, "sale");
  const freeOver = formatPrice(settings.freeShippingOver);
  const perks = [
    { icon: Truck, title: "Free delivery", text: `On orders over ${freeOver}` },
    { icon: RotateCcw, title: "30-day returns", text: "Easy, no-questions returns" },
    { icon: Leaf, title: "Made responsibly", text: "Natural fibres, fair factories" },
  ];
  const ticker = ["New autumn edit", "Made to move", "Built to last", `Free delivery over ${freeOver}`, "30-day returns"];
  const storyPieces = ["midnight-blazer", "marl-blue-tee", "vintage-denim-jacket"].map((slug) => findProduct(catalog, slug)).filter((product) => product !== undefined);
  return (
    <main id="top" className="flex-1">
      <section className="relative isolate overflow-hidden bg-linear-to-b from-[#eceeef] to-background pt-12 pb-16 md:pt-16">
        <Parallax offset={120} className="pointer-events-none absolute inset-x-0 top-10 -z-10 select-none" >
          <p aria-hidden="true" className="text-center font-display text-[30vw] leading-none font-extrabold tracking-tighter text-foreground/[0.04] uppercase italic">
            {site.short}
          </p>
        </Parallax>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto mb-8 max-w-4xl text-center">
            <Reveal y={12}>
              <p className="inline-block bg-foreground px-3 py-1 text-[11px] font-bold tracking-[0.3em] text-background uppercase">{settings.heroEyebrow}</p>
            </Reveal>
            <h1 className="mt-5 font-display text-6xl leading-[0.85] font-extrabold tracking-tight uppercase italic sm:text-8xl md:text-9xl">
              <SplitText text={settings.heroTitle} delay={0.15} />
            </h1>
            <Reveal delay={0.5} y={16}>
              <p className="mx-auto mt-4 max-w-xl text-muted-foreground">{settings.heroText}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-4">
                <Magnetic>
                  <Link href="/shop/new" className={ctaClass}>Shop new in <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></Link>
                </Magnetic>
                <Magnetic>
                  <Link href="/shop/sale" className={ctaOutlineClass}>Shop sale</Link>
                </Magnetic>
              </div>
            </Reveal>
          </div>
          <Reveal y={60} delay={0.6}>
            <ClothingRailHero items={railItems(catalog)} caption="Hover or tap a piece to turn it to the front. Click again for details." autoplay hanger="none" />
          </Reveal>
        </div>
      </section>

      <div aria-hidden="true" className="-rotate-1 overflow-hidden bg-foreground py-4 text-background">
        <div className="flex w-max animate-marquee motion-reduce:animate-none">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {ticker.concat(ticker).map((text, i) => (
                <span key={`${copy}-${i}`} className="flex items-center gap-10 pr-10 font-display text-3xl font-extrabold tracking-tight uppercase italic md:text-5xl">
                  {text}
                  <span className="size-3 rotate-45 bg-background" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <Reveal className="flex items-end justify-between gap-4">
          <h2 className="font-display text-5xl font-extrabold tracking-tight uppercase italic md:text-6xl">Shop by category</h2>
          <Link href="/shop" className="hidden text-xs font-bold tracking-widest uppercase underline-offset-4 hover:underline sm:block">Shop all →</Link>
        </Reveal>
        <Stagger className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {categories.map((category, i) => {
            const sample = { slug: category.slug, name: category.title, image: category.image, tintFrom: 0, colors: [] } as unknown as Product;
            return (
              <StaggerItem key={category.slug} className={cn(categories.length % 2 === 1 && i === categories.length - 1 && "col-span-2 md:col-span-1")}>
                <Tilt max={12} className="h-full">
                  <Link href={`/shop/${category.slug}`} className="group relative flex h-full flex-col overflow-hidden px-6 pt-8 pb-5" style={{ backgroundColor: category.tone }}>
                    <span aria-hidden="true" className="absolute inset-x-4 top-8 h-1.5 rounded-full bg-linear-to-b from-zinc-300 via-zinc-400 to-zinc-600" />
                    <SwingIn from={i % 2 ? -16 : 16} delay={0.2 + i * 0.08} className="mx-auto -mt-0.5 w-3/4 max-w-56">
                      <ProductImage product={sample} color={sample.colors[0]} sizes="(min-width: 1024px) 16vw, 40vw" className="group-hover:animate-swing motion-reduce:animate-none" />
                    </SwingIn>
                    <div className="mt-auto flex items-end justify-between gap-2 pt-4">
                      <div>
                        <p className="font-display text-2xl font-extrabold uppercase italic">{category.title}</p>
                        <p className="text-xs text-muted-foreground">{category.blurb}</p>
                      </div>
                      <span className="grid size-9 shrink-0 place-items-center bg-foreground text-background transition-transform duration-300 group-hover:translate-x-1">
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </Tilt>
              </StaggerItem>
            );
          })}
        </Stagger>
      </section>

      <HorizontalRail eyebrow="Trending now" title="On the rail" href="/shop">
        {products.map((product, i) => (
          <div key={product.slug} className="w-64 shrink-0 md:w-72">
            <ProductCard product={product} priority={i < 2} />
          </div>
        ))}
      </HorizontalRail>

      <section className="relative isolate overflow-hidden bg-foreground text-background">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 md:grid-cols-2">
          <Reveal className="flex flex-col items-start gap-5">
            <p className="bg-[#d4341f] px-3 py-1 text-[11px] font-bold tracking-[0.3em] uppercase">Limited time</p>
            <h2 className="font-display text-6xl leading-[0.85] font-extrabold tracking-tight uppercase italic md:text-8xl">{settings.saleTitle}</h2>
            <p className="max-w-md text-background/70">{settings.saleText}</p>
            <Link href="/shop/sale" className="group inline-flex h-12 items-center gap-3 bg-background px-6 font-display text-sm font-bold tracking-widest text-foreground uppercase transition-transform hover:-translate-y-0.5">
              Shop the sale <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </Reveal>
          <div className="relative mx-auto w-full max-w-lg pt-1">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-2 rounded-full bg-linear-to-b from-zinc-300 via-zinc-400 to-zinc-600" />
            <div className="flex justify-center -space-x-8">
              {sale.slice(0, 2).map((product, i) => (
                <Parallax key={product.slug} offset={i ? -40 : 40} className="w-1/2">
                  <SwingIn from={i ? -20 : 20} delay={i * 0.2}>
                    <Link href={`/product/${product.slug}`} aria-label={product.name} className="block hover:animate-swing motion-reduce:animate-none">
                      <ProductImage product={product} color={product.colors[0]} sizes="(min-width: 768px) 24vw, 48vw" />
                    </Link>
                  </SwingIn>
                </Parallax>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <Reveal className="flex items-end justify-between gap-4">
          <h2 className="font-display text-5xl font-extrabold tracking-tight uppercase italic md:text-6xl">Bestsellers</h2>
          <Link href="/shop/bestsellers" className="text-xs font-bold tracking-widest uppercase underline-offset-4 hover:underline">View all →</Link>
        </Reveal>
        <Stagger className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {productsIn(catalog, "bestsellers").slice(0, 4).map((product) => (
            <StaggerItem key={product.slug}>
              <ProductCard product={product} />
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="border-y border-border">
        <Stagger className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:grid-cols-3 sm:px-6">
          {perks.map(({ icon: Icon, title, text }) => (
            <StaggerItem key={title} className="group flex items-center gap-4">
              <span className="grid size-12 shrink-0 place-items-center bg-foreground text-background transition-transform duration-500 group-hover:-rotate-12 group-hover:scale-110">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-display text-lg font-extrabold uppercase italic">{title}</p>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section id="story" className="mx-auto grid max-w-7xl scroll-mt-28 gap-12 px-4 py-20 sm:px-6 md:grid-cols-2 md:items-center">
        <Reveal className="relative overflow-hidden bg-[#efe9df] px-6 pt-10 pb-8">
          <span aria-hidden="true" className="absolute inset-x-5 top-10 h-1.5 rounded-full bg-linear-to-b from-zinc-300 via-zinc-400 to-zinc-600" />
          <div className="flex justify-center -space-x-10">
            {storyPieces.map((product, i) => {
              return (
                <SwingIn key={product.slug} from={[20, -16, 18][i]} delay={0.1 + i * 0.15} className={cn("w-1/3", i === 1 ? "relative z-10" : i ? "rotate-3" : "-rotate-3")}>
                  <ProductImage product={product} color={product.colors[0]} sizes="(min-width: 768px) 16vw, 33vw" className="hover:animate-swing motion-reduce:animate-none" />
                </SwingIn>
              );
            })}
          </div>
        </Reveal>
        <div>
          <Reveal>
            <p className="text-xs font-semibold tracking-[0.3em] text-muted-foreground uppercase">Our story</p>
            <h2 className="mt-2 font-display text-5xl leading-[0.9] font-extrabold tracking-tight uppercase italic">Fewer, better clothes.</h2>
            <p className="mt-5 max-w-lg leading-relaxed text-muted-foreground">
              {site.name} is a small range of essentials in natural fibres, with honest prices and no seasonal churn. Every piece is cut to be worn hard, washed often and kept for years.
            </p>
          </Reveal>
          <Stagger className="mt-8 grid grid-cols-3 gap-3">
            {[
              { value: products.length, suffix: "", label: "core pieces" },
              { value: 100, suffix: "%", label: "natural fibres" },
              { value: 30, suffix: "", label: "day returns" },
            ].map((stat) => (
              <StaggerItem key={stat.label} className="border-2 border-foreground p-4">
                <p className="font-display text-4xl font-extrabold tabular-nums italic">
                  <CountUp to={stat.value} suffix={stat.suffix} />
                </p>
                <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">{stat.label}</p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section className="bg-[#eceeef]">
        <Reveal className="mx-auto flex max-w-7xl flex-col items-center px-4 py-20 text-center sm:px-6">
          <h2 className="font-display text-5xl font-extrabold tracking-tight uppercase italic">Join the club</h2>
          <p className="mt-2 mb-6 text-muted-foreground">First look at new drops and 15% off your first order with WELCOME15.</p>
          <NewsletterForm />
        </Reveal>
      </section>
    </main>
  );
}
