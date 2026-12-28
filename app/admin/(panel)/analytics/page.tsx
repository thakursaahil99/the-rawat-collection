import { Suspense } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Download, FlaskConical, Minus } from "lucide-react";

import { requireAdmin } from "@/app/admin/actions";
import { AdminLoading } from "@/components/admin/admin-loading";
import { BarList, HourColumns, TrendChart } from "@/components/admin/analytics-charts";
import { PageHeader, StatusPill, ghostButtonClass } from "@/components/admin/ui";
import { RANGES, buildReport, parseRange, sampleOrders, type Kpi } from "@/lib/analytics";
import { readStore } from "@/lib/db";
import { formatPrice } from "@/lib/products";
import { cn } from "@/lib/utils";

type Search = Promise<{ [key: string]: string | string[] | undefined }>;

const pct = (value: number) => `${(value * 100).toFixed(value > 0 && value < 0.1 ? 1 : 0)}%`;

function Delta({ kpi, invert = false }: { kpi: Kpi; invert?: boolean }) {
  if (kpi.previous === null) return <span className="text-muted-foreground">All recorded orders</span>;
  if (kpi.previous === 0) return <span className="text-muted-foreground">{kpi.value ? "New this period" : "No change"}</span>;
  const change = (kpi.value - kpi.previous) / kpi.previous;
  const flat = Math.abs(change) < 0.005;
  const good = flat ? null : (change > 0) !== invert;
  const Icon = flat ? Minus : change > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex items-center gap-1 font-semibold", good === null ? "text-muted-foreground" : good ? "text-emerald-700" : "text-[#b42318]")}>
      <Icon className="size-3.5" aria-hidden="true" />
      {flat ? "No change" : `${change > 0 ? "+" : ""}${(change * 100).toFixed(0)}%`}
      <span className="font-normal text-muted-foreground">vs previous period</span>
    </span>
  );
}

function Tile({ label, value, kpi, invert, note }: { label: string; value: string; kpi?: Kpi; invert?: boolean; note?: string }) {
  return (
    <div className="border border-border bg-background p-5">
      <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">{label}</p>
      <p className="mt-2 font-display text-3xl font-extrabold tabular-nums italic sm:text-4xl">{value}</p>
      <p className="mt-1 text-xs">{kpi ? <Delta kpi={kpi} invert={invert} /> : <span className="text-muted-foreground">{note}</span>}</p>
    </div>
  );
}

function Panel({ title, text, action, children, className }: { title: string; text?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("border border-border bg-background", className)}>
      <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-3">
        <div>
          <h2 className="font-display text-lg font-extrabold uppercase italic">{title}</h2>
          {text && <p className="text-xs text-muted-foreground">{text}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

async function AnalyticsContent({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const params = await searchParams;
  const range = parseRange(params.range);
  const demo = params.demo === "1";
  const store = await readStore();
  const now = new Date();
  const orders = demo ? sampleOrders(store.products, store.settings, now) : store.orders;
  const report = buildReport({ orders, products: store.products, categories: store.categories, settings: store.settings, range, now });
  const { kpis } = report;
  const rangeLabel = RANGES.find((item) => item.id === range)!.label;
  const href = (next: { range?: string; demo?: boolean }) => {
    const query = new URLSearchParams();
    const r = next.range ?? range;
    if (r !== "30d") query.set("range", r);
    if (next.demo ?? demo) query.set("demo", "1");
    const text = query.toString();
    return `/admin/analytics${text ? `?${text}` : ""}`;
  };
  const statusTotal = report.status.reduce((a, row) => a + row.count, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" text={`Sales, customers and stock for the last ${rangeLabel.toLowerCase()}${demo ? " (sample data)" : ""}.`}>
        <a href={`/api/admin/export?type=analytics&range=${range}${demo ? "&demo=1" : ""}`} className={ghostButtonClass}>
          <Download className="size-4" aria-hidden="true" /> Report CSV
        </a>
      </PageHeader>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Date range" className="flex flex-wrap border border-border bg-background">
          {RANGES.map((item) => (
            <Link
              key={item.id}
              href={href({ range: item.id })}
              aria-current={item.id === range ? "page" : undefined}
              className={cn("px-3.5 py-2 text-xs font-bold tracking-widest uppercase transition-colors", item.id === range ? "bg-foreground text-background" : "hover:bg-muted")}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href={href({ demo: !demo })} className={cn(ghostButtonClass, "bg-background", demo && "border-foreground")}>
          <FlaskConical className="size-4" aria-hidden="true" />
          {demo ? "Show real orders" : "Preview with sample data"}
        </Link>
      </div>

      {demo && (
        <p role="status" className="border border-violet-300 bg-violet-50 px-4 py-3 text-sm text-violet-950">
          <strong>Sample data.</strong> These {orders.length.toLocaleString("en-IN")} orders are made up from your catalogue so you can see how the reports look. They are not saved and don&apos;t change your shop.
        </p>
      )}
      {!demo && store.orders.length === 0 && (
        <p role="status" className="border border-border bg-background px-4 py-3 text-sm">
          No orders yet, so the reports below are empty. Orders placed at checkout show up here straight away. Use <Link href={href({ demo: true })} className="font-semibold underline">Preview with sample data</Link> to see a filled-in example.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <Tile label="Revenue" value={formatPrice(kpis.revenue.value)} kpi={kpis.revenue} />
        <Tile label="Orders" value={kpis.orders.value.toLocaleString("en-IN")} kpi={kpis.orders} />
        <Tile label="Avg order value" value={formatPrice(Math.round(kpis.aov.value))} kpi={kpis.aov} />
        <Tile label="Units sold" value={kpis.units.value.toLocaleString("en-IN")} kpi={kpis.units} />
        <Tile label="Customers" value={kpis.customers.value.toLocaleString("en-IN")} kpi={kpis.customers} />
        <Tile label="Cancel rate" value={pct(kpis.cancelRate.value)} kpi={kpis.cancelRate} invert />
      </div>

      <section className="border border-border bg-background">
        <TrendChart points={report.series} bucket={report.bucket} />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Money" text="Orders in this period, except cancelled">
          <dl className="divide-y divide-border text-sm">
            {[
              ["Collected", formatPrice(report.money.paid), "Marked paid"],
              ["To collect", formatPrice(report.money.unpaid), "Cash / UPI on delivery, not yet paid"],
              ["Refunded", formatPrice(report.money.refunded), "Marked refunded"],
              ["Discounts given", formatPrice(report.discount), "Promo codes"],
              ["Delivery charged", formatPrice(report.shipping), "Below the free-delivery amount"],
              ["GST included", formatPrice(Math.round(report.gst)), `Estimate at ${store.settings.gstRate}% of item sales`],
            ].map(([label, value, hint]) => (
              <div key={label} className="flex items-baseline justify-between gap-3 px-5 py-2.5">
                <dt>
                  <span className="font-semibold">{label}</span>
                  <span className="block text-xs text-muted-foreground">{hint}</span>
                </dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel title="Order status" text={`${statusTotal} orders in this period`}>
          <ul className="divide-y divide-border text-sm">
            {report.status.map(({ status, count }) => (
              <li key={status} className="flex items-center gap-3 px-5 py-2.5">
                <span className="w-24"><StatusPill status={status} /></span>
                <span className="h-2 flex-1 bg-muted">
                  <span className="block h-full rounded-r-[4px] bg-[#257de0]" style={{ width: `${statusTotal ? Math.max(count ? 2 : 0, (count / statusTotal) * 100) : 0}%` }} />
                </span>
                <span className="w-20 text-right tabular-nums"><strong>{count}</strong> <span className="text-xs text-muted-foreground">{statusTotal ? pct(count / statusTotal) : "0%"}</span></span>
              </li>
            ))}
          </ul>
          <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
            Repeat customers: <strong className="text-foreground">{pct(report.repeatRate)}</strong> of this period&apos;s customers have ordered more than once.
          </p>
        </Panel>

        <Panel title="Payment method" text="Revenue by how customers chose to pay">
          <BarList rows={report.payments} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Sales by category" text="Item revenue after cancellations, before discounts">
          <BarList rows={report.categories} />
        </Panel>
        <Panel title="Top cities" text="Revenue by delivery city">
          <BarList rows={report.cities} />
        </Panel>
      </div>

      <Panel title="Top products" text="Ranked by item revenue in this period" action={<Link href="/admin/products" className="text-xs font-bold tracking-widest whitespace-nowrap uppercase hover:underline">All products →</Link>}>
        {report.products.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">No sales in this period.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="text-left text-xs tracking-widest text-muted-foreground uppercase">
                <tr className="border-b border-border">
                  <th className="w-10 px-5 py-2 font-bold">#</th>
                  <th className="px-5 py-2 font-bold">Product</th>
                  <th className="px-5 py-2 text-right font-bold">Units</th>
                  <th className="px-5 py-2 text-right font-bold">Revenue</th>
                  <th className="w-48 px-5 py-2 font-bold">Share</th>
                </tr>
              </thead>
              <tbody>
                {report.products.map((row, i) => (
                  <tr key={row.slug} className="border-b border-border last:border-0">
                    <td className="px-5 py-2.5 text-muted-foreground tabular-nums">{i + 1}</td>
                    <td className="px-5 py-2.5 font-semibold"><Link href={`/admin/products/${row.slug}`} className="hover:underline">{row.name}</Link></td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{row.units}</td>
                    <td className="px-5 py-2.5 text-right font-semibold tabular-nums">{formatPrice(row.revenue)}</td>
                    <td className="px-5 py-2.5">
                      <span className="flex items-center gap-2">
                        <span className="h-2 flex-1 bg-muted"><span className="block h-full rounded-r-[4px] bg-[#257de0]" style={{ width: `${Math.max(2, row.share * 100 / report.products[0].share)}%` }} /></span>
                        <span className="w-10 text-right text-xs tabular-nums">{pct(row.share)}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="When people order" text="Orders by hour of day (IST)">
          <HourColumns hours={report.hours} />
        </Panel>
        <Panel title="Busiest days" text="Orders by day of the week">
          <BarList rows={report.weekdays} money={false} empty="No orders in this period." />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Promo codes" text="Uses and discount given">
          {report.promos.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">No promo codes used in this period.</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {report.promos.map((promo) => (
                  <tr key={promo.code} className="border-b border-border last:border-0">
                    <td className="px-5 py-2.5 font-mono font-semibold">{promo.code}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{promo.uses} uses</td>
                    <td className="px-5 py-2.5 text-right font-semibold tabular-nums">−{formatPrice(promo.discount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel title="Stock" text={`${report.inventory.tracked} products with tracked stock`}>
          <dl className="grid grid-cols-2 gap-px bg-border text-sm">
            {[
              ["Units in stock", report.inventory.units.toLocaleString("en-IN")],
              ["Stock value", formatPrice(report.inventory.value)],
              ["Sizes low", String(report.inventory.low)],
              ["Sizes sold out", String(report.inventory.soldOut)],
            ].map(([label, value]) => (
              <div key={label} className="bg-background px-5 py-4">
                <dt className="text-xs font-bold tracking-widest text-muted-foreground uppercase">{label}</dt>
                <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums italic">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">Stock value is units × current selling price. Low means {store.settings.lowStockAt} or fewer left.</p>
        </Panel>

        <Panel title="Not selling" text="Live products with no sales in this period">
          {report.slow.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">Every live product sold at least once.</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {report.slow.map((item) => (
                <li key={item.slug} className="flex items-center justify-between gap-3 px-5 py-2.5">
                  <Link href={`/admin/products/${item.slug}`} className="truncate font-semibold hover:underline">{item.name}</Link>
                  <span className="shrink-0 text-xs text-muted-foreground">{item.stock === null ? "Stock not tracked" : `${item.stock} in stock`}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <p className="text-xs text-muted-foreground">
        Dates use India time. Revenue is order totals (items after discount, plus delivery) for orders that weren&apos;t cancelled. Store visits and page views are in Vercel → Analytics.
      </p>
    </div>
  );
}

export default function AnalyticsPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}
