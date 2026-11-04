"use server";

import { readStore, type StoredOrder } from "@/lib/db";

export type TrackedOrder = Pick<StoredOrder, "id" | "placedAt" | "status" | "total" | "tracking" | "history"> & {
  items: { name: string; color: string; size: string; qty: number }[];
  city: string;
};

/** Looks up an order for its customer. Both the order number and the email must match. */
export async function trackOrder(id: string, email: string): Promise<{ order: TrackedOrder } | { error: string }> {
  const wantedId = String(id ?? "").trim().toUpperCase();
  const wantedEmail = String(email ?? "").trim().toLowerCase();
  if (!wantedId || !wantedEmail) return { error: "Enter your order number and email." };
  const order = (await readStore()).orders.find((item) => item.id === wantedId && item.customer.email.toLowerCase() === wantedEmail);
  if (!order) return { error: "We couldn't find an order with that number and email." };
  return {
    order: {
      id: order.id,
      placedAt: order.placedAt,
      status: order.status,
      total: order.total,
      tracking: order.tracking,
      history: order.history ?? [{ at: order.placedAt, status: "Pending" }],
      items: order.lines.map(({ name, color, size, qty }) => ({ name, color, size, qty })),
      city: order.customer.city,
    },
  };
}

export type TrackState = { order?: TrackedOrder; error?: string };

/** Form-action version, so a submit made before the page hydrates still runs on the server. */
export async function trackOrderForm(_: TrackState, form: FormData): Promise<TrackState> {
  return trackOrder(String(form.get("id") ?? ""), String(form.get("email") ?? ""));
}
