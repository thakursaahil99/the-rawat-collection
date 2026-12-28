"use client";

import * as React from "react";
import Link from "next/link";

import type { Point, Row } from "@/lib/analytics";
import { cn } from "@/lib/utils";

const SERIES = "#257de0";
const rupees = (value: number) => `₹${Math.round(value).toLocaleString("en-IN")}`;
const compact = (value: number) =>
  value >= 1e7 ? `₹${(value / 1e7).toFixed(1)}Cr` : value >= 1e5 ? `₹${(value / 1e5).toFixed(1)}L` : value >= 1e3 ? `₹${(value / 1e3).toFixed(value >= 1e4 ? 0 : 1)}k` : `₹${Math.round(value)}`;

function niceMax(value: number) {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * power >= value / 4)! * power;
  return Math.ceil(value / step) * step;
}

function useWidth<T extends HTMLElement>() {
  const ref = React.useRef<T>(null);
  const [width, setWidth] = React.useState(720);
  React.useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Revenue or orders over time: one measure at a time, so there is only ever one axis. */
export function TrendChart({ points, bucket }: { points: Point[]; bucket: "day" | "month" }) {
  const [metric, setMetric] = React.useState<"revenue" | "orders">("revenue");
  const [active, setActive] = React.useState<number | null>(null);
  const [table, setTable] = React.useState(false);
  const [ref, width] = useWidth<HTMLDivElement>();

  const height = 260;
  const pad = { top: 16, right: 12, bottom: 28, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const values = points.map((point) => point[metric]);
  const max = niceMax(Math.max(0, ...values));
  const x = (i: number) => pad.left + (points.length <= 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
  const y = (value: number) => pad.top + plotH - (value / max) * plotH;
  const line = points.map((_, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(values[i]).toFixed(1)}`).join("");
  const area = points.length ? `${line}L${x(points.length - 1)},${pad.top + plotH}L${x(0)},${pad.top + plotH}Z` : "";
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const format = (value: number) => (metric === "revenue" ? compact(value) : String(Math.round(value)));
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(plotW / 70))));
  const total = values.reduce((a, b) => a + b, 0);

  const locate = (clientX: number, rect: DOMRect) => {
    if (!points.length) return;
    const ratio = (clientX - rect.left - pad.left) / plotW;
    setActive(Math.max(0, Math.min(points.length - 1, Math.round(ratio * (points.length - 1)))));
  };
  const point = active === null ? null : points[active];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <div>
          <h2 className="font-display text-lg font-extrabold uppercase italic">{metric === "revenue" ? "Revenue" : "Orders"} over time</h2>
          <p className="text-xs text-muted-foreground">
            {metric === "revenue" ? rupees(total) : `${total} orders`} · per {bucket} · {metric === "revenue" ? "cancelled orders left out" : "all orders"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div role="tablist" aria-label="Measure" className="flex border border-border">
            {(["revenue", "orders"] as const).map((id) => (
              <button
                key={id}
                role="tab"
                aria-selected={metric === id}
                onClick={() => setMetric(id)}
                className={cn("px-3 py-1.5 text-[11px] font-bold tracking-widest uppercase", metric === id ? "bg-foreground text-background" : "hover:bg-muted")}
              >
                {id}
              </button>
            ))}
          </div>
          <button onClick={() => setTable((t) => !t)} aria-pressed={table} className="border border-border px-3 py-1.5 text-[11px] font-bold tracking-widest uppercase hover:border-foreground">
            {table ? "Chart" : "Table"}
          </button>
        </div>
      </div>

      {table ? (
        <div className="max-h-[300px] overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-background text-left text-xs tracking-widest text-muted-foreground uppercase">
              <tr className="border-b border-border">
                <th className="px-5 py-2 font-bold">{bucket === "day" ? "Day" : "Month"}</th>
                <th className="px-5 py-2 text-right font-bold">Orders</th>
                <th className="px-5 py-2 text-right font-bold">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {[...points].reverse().map((p) => (
                <tr key={p.key} className="border-b border-border last:border-0">
                  <td className="px-5 py-1.5">{p.label}</td>
                  <td className="px-5 py-1.5 text-right tabular-nums">{p.orders}</td>
                  <td className="px-5 py-1.5 text-right font-semibold tabular-nums">{rupees(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={ref} className="relative px-1 py-2">
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={`${metric} per ${bucket}, ${points.length} points, total ${metric === "revenue" ? rupees(total) : total}`}
            className="block touch-none select-none"
            tabIndex={0}
            onPointerMove={(event) => locate(event.clientX, event.currentTarget.getBoundingClientRect())}
            onPointerLeave={() => setActive(null)}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") setActive((i) => Math.min(points.length - 1, (i ?? -1) + 1));
              if (event.key === "ArrowLeft") setActive((i) => Math.max(0, (i ?? points.length) - 1));
              if (event.key === "Escape") setActive(null);
            }}
            onBlur={() => setActive(null)}
          >
            <defs>
              <linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={SERIES} stopOpacity="0.22" />
                <stop offset="100%" stopColor={SERIES} stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} stroke="currentColor" strokeOpacity={tick === 0 ? 0.35 : 0.08} />
                <text x={pad.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-muted-foreground text-[11px] tabular-nums">
                  {format(tick)}
                </text>
              </g>
            ))}
            {points.map((p, i) =>
              i % labelEvery === 0 ? (
                <text key={p.key} x={x(i)} y={height - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                  {p.label}
                </text>
              ) : null,
            )}
            <path d={area} fill="url(#trend-fill)" />
            <path d={line} fill="none" stroke={SERIES} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {point && active !== null && (
              <g>
                <line x1={x(active)} x2={x(active)} y1={pad.top} y2={pad.top + plotH} stroke="currentColor" strokeOpacity={0.35} />
                <circle cx={x(active)} cy={y(values[active])} r={5} fill={SERIES} stroke="white" strokeWidth={2} />
              </g>
            )}
          </svg>
          {point && active !== null && (
            <div
              role="status"
              className="pointer-events-none absolute top-3 z-10 min-w-36 border border-border bg-background px-3 py-2 text-xs shadow-lg"
              style={{ left: Math.min(Math.max(x(active) - 72, 4), width - 150) }}
            >
              <p className="text-muted-foreground">{point.label}</p>
              <p className="mt-1 flex items-center gap-2">
                <span className="h-0.5 w-3" style={{ background: SERIES }} />
                <strong className="text-sm tabular-nums">{rupees(point.revenue)}</strong>
                <span className="text-muted-foreground">revenue</span>
              </p>
              <p className="mt-0.5 pl-5">
                <strong className="tabular-nums">{point.orders}</strong> <span className="text-muted-foreground">orders</span>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Horizontal bars with the value written beside each, so nothing depends on hover. */
export function BarList({ rows, money = true, empty = "No sales in this period." }: { rows: Row[]; money?: boolean; empty?: string }) {
  const max = Math.max(0, ...rows.map((row) => row.value));
  const total = rows.reduce((a, row) => a + row.value, 0) || 1;
  if (!rows.length || max === 0) return <p className="px-5 py-8 text-center text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-3 px-5 py-4">
      {rows.map((row) => {
        const label = row.href ? (
          <Link href={row.href} target="_blank" className="truncate font-semibold hover:underline">{row.label}</Link>
        ) : (
          <span className="truncate font-semibold">{row.label}</span>
        );
        return (
          <li key={row.label} className="group text-sm" title={`${row.label}: ${money ? rupees(row.value) : row.value} · ${Math.round((row.value / total) * 100)}% of total${row.hint ? ` · ${row.hint}` : ""}`}>
            <div className="mb-1 flex items-baseline justify-between gap-3">
              {label}
              <span className="shrink-0 tabular-nums">
                <strong>{money ? rupees(row.value) : row.value}</strong>
                <span className="ml-2 text-xs text-muted-foreground">{row.hint ?? `${Math.round((row.value / total) * 100)}%`}</span>
              </span>
            </div>
            <div className="h-2 bg-muted">
              <div className="h-full rounded-r-[4px] transition-[filter] group-hover:brightness-110" style={{ width: `${Math.max(1.5, (row.value / max) * 100)}%`, background: SERIES }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Orders by hour of day, as a strip of columns. */
export function HourColumns({ hours }: { hours: number[] }) {
  const max = Math.max(0, ...hours);
  const [active, setActive] = React.useState<number | null>(null);
  if (max === 0) return <p className="px-5 py-8 text-center text-sm text-muted-foreground">No orders in this period.</p>;
  const busiest = hours.indexOf(max);
  const label = (h: number) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;
  return (
    <div className="px-5 py-4">
      <p className="mb-3 text-xs text-muted-foreground" aria-live="polite">
        {active === null ? <>Busiest hour: <strong className="text-foreground">{label(busiest)}–{label((busiest + 1) % 24)}</strong> ({max} orders)</> : <><strong className="text-foreground">{hours[active]} orders</strong> between {label(active)} and {label((active + 1) % 24)}</>}
      </p>
      <div className="flex h-28 items-end gap-[2px]" onPointerLeave={() => setActive(null)}>
        {hours.map((count, h) => (
          <button
            key={h}
            type="button"
            aria-label={`${label(h)}: ${count} orders`}
            onPointerEnter={() => setActive(h)}
            onFocus={() => setActive(h)}
            onBlur={() => setActive(null)}
            className="flex h-full flex-1 items-end outline-none"
          >
            <span
              className={cn("block w-full rounded-t-[4px] transition-opacity", active !== null && active !== h && "opacity-45")}
              style={{ height: `${Math.max(count ? 4 : 1, (count / max) * 100)}%`, background: count ? SERIES : "var(--color-border)" }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
        <span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>11pm</span>
      </div>
    </div>
  );
}
