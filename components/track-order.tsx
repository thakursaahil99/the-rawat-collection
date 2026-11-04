"use client";

import * as React from "react";
import { useActionState } from "react";
import { Check, Package, Search, Truck, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { trackOrderForm, type TrackedOrder, type TrackState } from "@/app/track/actions";
import { formatPrice } from "@/lib/products";
import { ctaClass, EASE } from "@/lib/ui";
import { cn } from "@/lib/utils";

const STEPS = ["Pending", "Confirmed", "Shipped", "Delivered"] as const;
const LABELS: Record<(typeof STEPS)[number], string> = { Pending: "Order placed", Confirmed: "Confirmed", Shipped: "Shipped", Delivered: "Delivered" };

function Timeline({ order }: { order: TrackedOrder }) {
  if (order.status === "Cancelled") {
    return (
      <p className="flex items-center gap-2 bg-muted px-4 py-3 text-sm font-semibold">
        <X className="size-4" aria-hidden="true" /> This order was cancelled. Contact us if you have any questions.
      </p>
    );
  }
  const reached = STEPS.indexOf(order.status);
  const when = (step: string) => order.history?.findLast((entry) => entry.status === step)?.at;
  return (
    <ol className="grid gap-4 sm:grid-cols-4">
      {STEPS.map((step, i) => {
        const done = i <= reached;
        const at = when(step);
        return (
          <motion.li key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.12, ease: EASE }} className="relative">
            <div className="flex items-center gap-3 sm:flex-col sm:items-start">
              <span className={cn("grid size-9 place-items-center rounded-full border-2", done ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground")}>
                {done ? <Check className="size-4" aria-hidden="true" /> : <span className="text-xs font-bold">{i + 1}</span>}
              </span>
              <div>
                <p className={cn("text-sm font-bold", !done && "text-muted-foreground")}>{LABELS[step]}</p>
                {done && at && <p className="text-xs text-muted-foreground">{new Date(at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>}
              </div>
            </div>
            {i < STEPS.length - 1 && (
              <div className="absolute top-4 left-11 hidden h-0.5 w-[calc(100%-2.5rem)] bg-border sm:block">
                <motion.div className="h-full origin-left bg-foreground" initial={{ scaleX: 0 }} animate={{ scaleX: i < reached ? 1 : 0 }} transition={{ delay: 0.2 + i * 0.15, duration: 0.5 }} />
              </div>
            )}
          </motion.li>
        );
      })}
    </ol>
  );
}

export function TrackOrder() {
  const [state, action, busy] = useActionState<TrackState, FormData>(trackOrderForm, {});

  return (
    <div className="space-y-8">
      <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <label className="block">
          <span className="text-xs font-bold tracking-widest uppercase">Order number</span>
          <input name="id" required placeholder="TRC-…" className="mt-1.5 h-12 w-full border border-border bg-background px-3 uppercase outline-none focus:border-foreground" />
        </label>
        <label className="block">
          <span className="text-xs font-bold tracking-widest uppercase">Email used at checkout</span>
          <input name="email" type="email" required className="mt-1.5 h-12 w-full border border-border bg-background px-3 outline-none focus:border-foreground" />
        </label>
        <button type="submit" disabled={busy} className={cn(ctaClass, "self-end disabled:opacity-60")}>
          <Search className="size-4" aria-hidden="true" /> {busy ? "Finding…" : "Track"}
        </button>
      </form>

      <AnimatePresence mode="wait">
        {state.error && (
          <motion.p key="error" role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="bg-red-50 px-4 py-3 text-sm font-medium text-[#b42318]">
            {state.error}
          </motion.p>
        )}
        {state.order && (
          <motion.section key={state.order.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ ease: EASE }} className="space-y-6 border border-border p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">Order</p>
                <p className="font-display text-3xl font-extrabold uppercase italic">{state.order.id}</p>
              </div>
              <p className="text-sm text-muted-foreground">
                Placed {new Date(state.order.placedAt).toLocaleDateString("en-IN", { dateStyle: "medium" })} · {formatPrice(state.order.total)} · to {state.order.city}
              </p>
            </div>
            <Timeline order={state.order} />
            {state.order.tracking && (
              <p className="flex flex-wrap items-center gap-2 bg-muted px-4 py-3 text-sm">
                <Truck className="size-4" aria-hidden="true" />
                <span className="font-semibold">{state.order.tracking.courier || "Courier"}</span>
                {state.order.tracking.number && <span>· Tracking number <span className="font-mono font-semibold">{state.order.tracking.number}</span></span>}
              </p>
            )}
            <ul className="divide-y divide-border text-sm">
              {state.order.items.map((item) => (
                <li key={`${item.name}-${item.color}-${item.size}`} className="flex items-center gap-3 py-2">
                  <Package className="size-4 text-muted-foreground" aria-hidden="true" />
                  {item.name} · {item.color} · {item.size} × {item.qty}
                </li>
              ))}
            </ul>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
