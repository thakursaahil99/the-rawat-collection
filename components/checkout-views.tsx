"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Lock, ShoppingBag, Tag } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { CartLineItem, FreeShippingMeter } from "@/components/cart-drawer";
import { ProductCard } from "@/components/product-card";
import { ProductImage } from "@/components/product-image";
import { placeOrder } from "@/app/checkout/actions";
import { useCatalog } from "@/components/catalog-provider";
import { findProduct, findPromo, promoRate } from "@/lib/catalog";
import { formatPrice } from "@/lib/products";
import { cartTotals, completeOrder, setPromo, useCart, useLastOrder, usePromo, useWishlist } from "@/lib/store";
import { ctaClass, ctaOutlineClass, EASE } from "@/lib/ui";
import { cn } from "@/lib/utils";

function PageTitle({ children }: { children: React.ReactNode }) {
  return (
    <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }} className="font-display text-5xl font-extrabold tracking-tight uppercase italic md:text-6xl">
      {children}
    </motion.h1>
  );
}

function Empty({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <motion.span initial={{ scale: 0.5, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 10 }} className="grid size-24 place-items-center rounded-full bg-muted">
        {icon}
      </motion.span>
      <p className="font-display text-3xl font-extrabold uppercase italic">{title}</p>
      <p className="max-w-sm text-muted-foreground">{text}</p>
      <Link href="/shop" className={cn(ctaClass, "mt-2")}>
        Shop now →
      </Link>
    </div>
  );
}

function PromoField({ subtotal }: { subtotal: number }) {
  const catalog = useCatalog();
  const promo = usePromo();
  const [code, setCode] = React.useState(promo);
  const [error, setError] = React.useState(false);
  const valid = promoRate(catalog, promo, subtotal) > 0;
  const applied = findPromo(catalog, promo);
  const short = applied && !valid ? (applied.minSubtotal ?? 0) - subtotal : 0;
  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        const next = code.trim().toUpperCase();
        const known = Boolean(findPromo(catalog, next));
        setError(Boolean(next) && !known);
        setPromo(known ? next : "");
      }}
    >
      <label htmlFor="promo" className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase">
        <Tag className="size-3.5" aria-hidden="true" /> Promo code
      </label>
      <div className="flex">
        <input id="promo" value={code} onChange={(event) => setCode(event.target.value)} placeholder="RAWAT10" className="h-10 min-w-0 flex-1 border border-border bg-background px-3 text-sm uppercase outline-none focus:border-foreground" />
        <button type="submit" className="h-10 bg-foreground px-4 text-xs font-bold tracking-widest text-background uppercase">Apply</button>
      </div>
      <AnimatePresence mode="wait">
        {valid && <motion.p key="ok" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-xs font-semibold text-emerald-700">{promo} applied: {Math.round(promoRate(catalog, promo) * 100)}% off</motion.p>}
        {short > 0 && <motion.p key="short" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-xs font-semibold text-amber-800">Add {formatPrice(short)} more to use {promo}.</motion.p>}
        {error && <motion.p key="bad" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="text-xs font-semibold text-[#d4341f]">That code doesn&apos;t exist.</motion.p>}
      </AnimatePresence>
    </form>
  );
}

function Totals({ subtotal, discount, shipping, total }: { subtotal: number; discount: number; shipping: number; total: number }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatPrice(subtotal)}</dd></div>
      {discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd className="tabular-nums">−{formatPrice(discount)}</dd></div>}
      <div className="flex justify-between"><dt>Delivery</dt><dd className="tabular-nums">{shipping ? formatPrice(shipping) : "Free"}</dd></div>
      <div className="flex justify-between border-t border-border pt-3 text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(total)}</dd></div>
    </dl>
  );
}

export function BagView() {
  const lines = useCart();
  const promo = usePromo();
  const totals = cartTotals(lines, useCatalog(), promo);
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
      <PageTitle>Your bag</PageTitle>
      {lines.length === 0 ? (
        <Empty icon={<ShoppingBag className="size-10" aria-hidden="true" />} title="Your bag is empty" text="Once you add something to your bag, it will appear here." />
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
          <div>
            <p className="text-sm text-muted-foreground">{totals.count} items</p>
            <ul className="mt-2 border-t border-border">
              <AnimatePresence initial={false}>
                {lines.map((line) => (
                  <CartLineItem key={line.key} line={line} />
                ))}
              </AnimatePresence>
            </ul>
          </div>
          <motion.aside initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2, ease: EASE, duration: 0.6 }} className="h-fit space-y-6 bg-[#f3f4f5] p-6 lg:sticky lg:top-28">
            <p className="font-display text-xl font-extrabold uppercase italic">Order summary</p>
            <FreeShippingMeter subtotal={totals.subtotal - totals.discount} />
            <PromoField subtotal={totals.subtotal} />
            <Totals {...totals} />
            <Link href="/checkout" className={cn(ctaClass, "w-full")}>Checkout →</Link>
          </motion.aside>
        </div>
      )}
    </main>
  );
}

const PAYMENTS = [
  { id: "cod", label: "Cash on delivery", text: "Pay in cash when your order arrives" },
  { id: "upi", label: "UPI on delivery", text: "Scan and pay with any UPI app at your door" },
];

function Field({ label, className, ...props }: React.ComponentProps<"input"> & { label: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="text-xs font-bold tracking-widest uppercase">{label}</span>
      <input {...props} className="peer mt-1.5 h-11 w-full border border-border bg-background px-3 text-sm outline-none transition-colors focus:border-foreground user-invalid:border-[#d4341f]" />
    </label>
  );
}

export function CheckoutView() {
  const lines = useCart();
  const promo = usePromo();
  const catalog = useCatalog();
  const totals = cartTotals(lines, catalog, promo);
  const [error, setError] = React.useState("");
  const router = useRouter();
  const [payment, setPayment] = React.useState("cod");
  const [placing, setPlacing] = React.useState(false);

  if (lines.length === 0 && !placing) {
    return (
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
        <PageTitle>Checkout</PageTitle>
        <Empty icon={<ShoppingBag className="size-10" aria-hidden="true" />} title="Nothing to check out" text="Your bag is empty. Add a few pieces and come back." />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
      <PageTitle>Checkout</PageTitle>
      <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
        <Lock className="size-3.5" aria-hidden="true" /> Demo checkout: no payment is taken and no order is sent.
      </p>
      <form
        className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px]"
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const value = (key: string) => String(data.get(key) ?? "").trim();
          setPlacing(true);
          setError("");
          const result = await placeOrder({
            lines: lines.map(({ slug, color, size, qty }) => ({ slug, color, size, qty })),
            customer: { name: value("name"), email: value("email"), phone: value("phone"), address: value("address"), city: value("city"), pincode: value("pincode") },
            payment: PAYMENTS.find((option) => option.id === payment)?.label ?? payment,
            promo,
          });
          if ("error" in result) {
            setError(result.error);
            setPlacing(false);
            return;
          }
          completeOrder(result.order);
          router.push("/checkout/success");
        }}
      >
        <div className="space-y-10">
          {[
            {
              step: "1",
              title: "Contact",
              fields: (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" name="name" required autoComplete="name" className="sm:col-span-2" />
                  <Field label="Email" name="email" type="email" required autoComplete="email" />
                  <Field label="Phone" name="phone" type="tel" required pattern="[0-9+ ]{10,14}" title="10-digit mobile number" autoComplete="tel" />
                </div>
              ),
            },
            {
              step: "2",
              title: "Delivery address",
              fields: (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Address" name="address" required autoComplete="street-address" className="sm:col-span-2" />
                  <Field label="City" name="city" required autoComplete="address-level2" />
                  <Field label="PIN code" name="pincode" required pattern="[0-9]{6}" title="6-digit PIN code" inputMode="numeric" autoComplete="postal-code" />
                </div>
              ),
            },
            {
              step: "3",
              title: "Payment",
              fields: (
                <div className="grid gap-3" role="radiogroup" aria-label="Payment method">
                  {PAYMENTS.map((option) => (
                    <label key={option.id} className={cn("relative flex cursor-pointer items-start gap-3 border p-4 transition-colors", payment === option.id ? "border-foreground" : "border-border hover:border-foreground/50")}>
                      <input type="radio" name="payment" value={option.id} checked={payment === option.id} onChange={() => setPayment(option.id)} className="mt-1 accent-foreground" />
                      <span>
                        <span className="block text-sm font-bold">{option.label}</span>
                        <span className="block text-xs text-muted-foreground">{option.text}</span>
                      </span>
                      {payment === option.id && <motion.span layoutId="payment-ring" className="pointer-events-none absolute inset-0 border-2 border-foreground" />}
                    </label>
                  ))}
                </div>
              ),
            },
          ].map((section, i) => (
            <motion.fieldset key={section.step} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.1, duration: 0.6, ease: EASE }}>
              <legend className="flex items-center gap-3 font-display text-2xl font-extrabold uppercase italic">
                <span className="grid size-8 place-items-center bg-foreground text-sm text-background not-italic">{section.step}</span>
                {section.title}
              </legend>
              <div className="mt-5">{section.fields}</div>
            </motion.fieldset>
          ))}
        </div>
        <motion.aside initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2, duration: 0.6, ease: EASE }} className="h-fit space-y-5 bg-[#f3f4f5] p-6 lg:sticky lg:top-28">
          <p className="font-display text-xl font-extrabold uppercase italic">Your order ({totals.count})</p>
          <ul className="max-h-72 space-y-3 overflow-y-auto">
            {lines.map((line) => {
              const product = findProduct(catalog, line.slug);
              if (!product) return null;
              return (
                <li key={line.key} className="flex items-center gap-3">
                  <div className="relative w-14 shrink-0 bg-background px-1 pt-1">
                    <ProductImage product={product} color={product.colors.find((option) => option.name === line.color)} sizes="60px" />
                    <span className="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full bg-foreground text-[10px] font-bold text-background">{line.qty}</span>
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-semibold">{product.name}</p>
                    <p className="text-xs text-muted-foreground">{line.color} · {line.size}</p>
                  </div>
                  <p className="text-sm tabular-nums">{formatPrice(product.price * line.qty)}</p>
                </li>
              );
            })}
          </ul>
          <Totals {...totals} />
          {error && <p role="alert" className="bg-red-50 px-3 py-2 text-sm font-medium text-[#b42318]">{error}</p>}
          <button type="submit" disabled={placing} className={cn(ctaClass, "w-full disabled:opacity-60")}>
            {placing ? "Placing order…" : `Place order · ${formatPrice(totals.total)}`}
          </button>
        </motion.aside>
      </form>
      <div className="mt-10 max-w-sm">
        <PromoField subtotal={totals.subtotal} />
      </div>
    </main>
  );
}

const CONFETTI = Array.from({ length: 36 }, (_, i) => ({
  x: Math.sin(i * 2.4) * 46,
  y: -30 - ((i * 37) % 60),
  r: (i * 47) % 360,
  color: ["#111111", "#d4341f", "#c99a3b", "#456450", "#34539a"][i % 5],
  delay: (i % 6) * 0.04,
}));

export function SuccessView() {
  const order = useLastOrder();
  if (!order) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 sm:px-6">
        <Empty icon={<ShoppingBag className="size-10" aria-hidden="true" />} title="No recent order" text="Orders you place in this browser show up here." />
      </main>
    );
  }
  return (
    <main className="relative mx-auto w-full max-w-3xl flex-1 overflow-hidden px-4 py-16 text-center sm:px-6">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-24 flex justify-center">
        {CONFETTI.map((piece, i) => (
          <motion.span
            key={i}
            className="absolute size-2.5"
            style={{ backgroundColor: piece.color }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0 }}
            animate={{ x: `${piece.x}vw`, y: [0, `${piece.y}vh`, "60vh"], rotate: piece.r * 3, opacity: [1, 1, 0], scale: 1 }}
            transition={{ duration: 2.4, delay: 0.3 + piece.delay, ease: "easeOut" }}
          />
        ))}
      </div>
      <svg viewBox="0 0 80 80" className="mx-auto size-24" aria-hidden="true">
        <motion.circle cx="40" cy="40" r="36" fill="none" stroke="currentColor" strokeWidth="4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: EASE }} />
        <motion.path d="M24 41 l11 11 l22 -24" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.6, duration: 0.5, ease: EASE }} />
      </svg>
      <PageTitle>Thank you, {order.customer.name.split(" ")[0]}!</PageTitle>
      <p className="mt-3 text-muted-foreground">
        Order <span className="font-bold text-foreground">{order.id}</span> is confirmed. We&apos;ll email {order.customer.email} when it ships.
      </p>
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.6, ease: EASE }} className="mt-10 bg-[#f3f4f5] p-6 text-left">
        <ul className="divide-y divide-border">
          {order.lines.map((line) => (
            <li key={`${line.slug}-${line.color}-${line.size}`} className="flex justify-between gap-4 py-3 text-sm">
              <span>{line.name} · {line.color} · {line.size} × {line.qty}</span>
              <span className="tabular-nums">{formatPrice(line.price * line.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-border pt-4">
          <Totals subtotal={order.subtotal} discount={order.discount} shipping={order.shipping} total={order.total} />
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Delivering to {order.customer.address}, {order.customer.city} {order.customer.pincode} · {order.payment}</p>
      </motion.div>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Link href="/shop" className={ctaClass}>Continue shopping →</Link>
        <Link href="/track" className={ctaOutlineClass}>Track this order</Link>
      </div>
    </main>
  );
}

export function WishlistView() {
  const wishlist = useWishlist();
  const saved = useCatalog().products.filter((product) => wishlist.includes(product.slug));
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6">
      <PageTitle>Wishlist</PageTitle>
      {saved.length === 0 ? (
        <Empty icon={<Heart className="size-10" aria-hidden="true" />} title="Nothing saved yet" text="Tap the heart on any piece to save it for later." />
      ) : (
        <>
          <p className="mt-2 text-sm text-muted-foreground">{saved.length} saved</p>
          <motion.ul layout className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {saved.map((product) => (
                <motion.li key={product.slug} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8, rotate: -4 }}>
                  <ProductCard product={product} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
          <Link href="/shop" className={cn(ctaOutlineClass, "mt-12")}>Keep browsing →</Link>
        </>
      )}
    </main>
  );
}
