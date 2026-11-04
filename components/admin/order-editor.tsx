"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";

import { updateOrder, type FormState } from "@/app/admin/actions";
import { buttonClass, inputClass, labelClass, Notice } from "@/components/admin/ui";
import type { StoredOrder } from "@/lib/db";
import { PAYMENT_STATUSES } from "@/lib/order-status";
import { cn } from "@/lib/utils";

/** Payment status, courier tracking and an internal note for one order. */
export function OrderEditor({ order }: { order: StoredOrder }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<FormState, FormData>(updateOrder, {});
  React.useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={action} className="space-y-4 border border-border bg-background p-5 text-sm">
      <h2 className="font-display text-lg font-extrabold uppercase italic">Fulfilment</h2>
      <input type="hidden" name="id" value={order.id} />
      <label className="block space-y-1.5">
        <span className={labelClass}>Payment</span>
        <select name="paymentStatus" defaultValue={order.paymentStatus ?? "Unpaid"} className={inputClass}>
          {PAYMENT_STATUSES.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className={labelClass}>Courier</span>
          <input name="courier" defaultValue={order.tracking?.courier} placeholder="Delhivery, Blue Dart…" className={inputClass} />
        </label>
        <label className="block space-y-1.5">
          <span className={labelClass}>Tracking number</span>
          <input name="trackingNumber" defaultValue={order.tracking?.number} className={inputClass} />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">The customer sees the courier and tracking number on the Track order page.</p>
      <label className="block space-y-1.5">
        <span className={labelClass}>Internal note</span>
        <textarea name="note" rows={3} defaultValue={order.note} placeholder="Only admins see this" className={cn(inputClass, "h-auto py-2")} />
      </label>
      {(state.error || state.ok) && <Notice tone={state.error ? "error" : "ok"}>{state.error ?? state.ok}</Notice>}
      <button type="submit" disabled={pending} className={buttonClass}>
        <Save className="size-4" aria-hidden="true" /> {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
