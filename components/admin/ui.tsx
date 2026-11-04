import type { OrderStatus, PaymentStatus } from "@/lib/order-status";
import { cn } from "@/lib/utils";

export const inputClass =
  "h-10 w-full border border-border bg-background px-3 text-sm outline-none transition-colors focus:border-foreground disabled:opacity-60";
export const labelClass = "text-xs font-bold tracking-widest uppercase";
export const buttonClass =
  "inline-flex h-10 items-center justify-center gap-2 bg-foreground px-4 text-xs font-bold tracking-widest text-background uppercase transition-opacity hover:opacity-85 disabled:opacity-50";
export const ghostButtonClass =
  "inline-flex h-10 items-center justify-center gap-2 border border-border px-4 text-xs font-bold tracking-widest uppercase transition-colors hover:border-foreground disabled:opacity-50";

export function PageHeader({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
      <div>
        <h1 className="font-display text-4xl font-extrabold tracking-tight uppercase italic">{title}</h1>
        {text && <p className="mt-1 text-sm text-muted-foreground">{text}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="border border-border bg-background p-5">
      <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">{label}</p>
      <p className="mt-2 font-display text-4xl font-extrabold tabular-nums italic">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

const STATUS_TONES: Record<OrderStatus, string> = {
  Pending: "bg-amber-100 text-amber-900",
  Confirmed: "bg-sky-100 text-sky-900",
  Shipped: "bg-indigo-100 text-indigo-900",
  Delivered: "bg-emerald-100 text-emerald-900",
  Cancelled: "bg-zinc-200 text-zinc-700",
};

export function StatusPill({ status }: { status: OrderStatus }) {
  return <span className={cn("inline-block px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase", STATUS_TONES[status])}>{status}</span>;
}

const PAYMENT_TONES: Record<PaymentStatus, string> = {
  Unpaid: "bg-orange-100 text-orange-900",
  Paid: "bg-emerald-100 text-emerald-900",
  Refunded: "bg-zinc-200 text-zinc-700",
};

export function PaymentPill({ status = "Unpaid" }: { status?: PaymentStatus }) {
  return <span className={cn("inline-block px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase", PAYMENT_TONES[status])}>{status}</span>;
}

export function Notice({ tone = "error", children }: { tone?: "error" | "ok"; children: React.ReactNode }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={cn("px-3 py-2 text-sm font-medium", tone === "error" ? "bg-red-50 text-[#b42318]" : "bg-emerald-50 text-emerald-800")}>
      {children}
    </p>
  );
}
