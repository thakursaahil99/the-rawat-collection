import type { Settings, StoreCategory, StoreProduct, StoredOrder } from "@/lib/db";
import type { OrderStatus } from "@/lib/order-status";
import { ORDER_STATUSES } from "@/lib/order-status";

export const RANGES = [
  { id: "7d", label: "7 days", days: 7 },
  { id: "30d", label: "30 days", days: 30 },
  { id: "90d", label: "90 days", days: 90 },
  { id: "12m", label: "12 months", days: 365 },
  { id: "all", label: "All time", days: 0 },
] as const;
export type RangeId = (typeof RANGES)[number]["id"];

export function parseRange(value: unknown): RangeId {
  return RANGES.some((range) => range.id === value) ? (value as RangeId) : "30d";
}

const DAY = 86_400_000;
const ZONE = "Asia/Kolkata";
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const weekdayOf = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, weekday: "short" });
const hourOf = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, hour: "2-digit", hourCycle: "h23" });
const dayLabel = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short" });
const monthLabel = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", month: "short", year: "2-digit" });

/** "2026-12-28" for the shop's local (IST) calendar day. */
const keyOf = (date: Date) => dayKey.format(date);

export type Point = { key: string; label: string; revenue: number; orders: number };
export type Row = { label: string; value: number; hint?: string; href?: string };
export type Kpi = { value: number; previous: number | null };

export type Report = {
  range: RangeId;
  bucket: "day" | "month";
  from: string;
  kpis: {
    revenue: Kpi;
    orders: Kpi;
    aov: Kpi;
    units: Kpi;
    customers: Kpi;
    cancelRate: Kpi;
  };
  repeatRate: number;
  discount: number;
  shipping: number;
  gst: number;
  money: { paid: number; unpaid: number; refunded: number };
  series: Point[];
  status: { status: OrderStatus; count: number }[];
  categories: Row[];
  products: { slug: string; name: string; units: number; revenue: number; share: number }[];
  cities: Row[];
  payments: Row[];
  weekdays: Row[];
  hours: number[];
  promos: { code: string; uses: number; discount: number }[];
  inventory: { tracked: number; units: number; value: number; soldOut: number; low: number };
  slow: { slug: string; name: string; stock: number | null }[];
  orderCount: number;
};

const sum = <T,>(items: T[], pick: (item: T) => number) => items.reduce((total, item) => total + pick(item), 0);

function headline(orders: StoredOrder[], allOrders: StoredOrder[]) {
  const live = orders.filter((order) => order.status !== "Cancelled");
  const revenue = sum(live, (order) => order.total);
  const customers = new Set(orders.map((order) => order.customer.email.toLowerCase()));
  return {
    revenue,
    orders: orders.length,
    aov: live.length ? revenue / live.length : 0,
    units: sum(live, (order) => sum(order.lines, (line) => line.qty)),
    customers: customers.size,
    cancelRate: orders.length ? (orders.length - live.length) / orders.length : 0,
    live,
    customerSet: customers,
    allOrders,
  };
}

export function buildReport(input: {
  orders: StoredOrder[];
  products: StoreProduct[];
  categories: StoreCategory[];
  settings: Settings;
  range: RangeId;
  now: Date;
}): Report {
  const { orders, products, categories, settings, range, now } = input;
  const spec = RANGES.find((item) => item.id === range)!;
  const sorted = [...orders].sort((a, b) => a.placedAt.localeCompare(b.placedAt));
  const end = now.getTime();
  const earliest = sorted.length ? new Date(sorted[0].placedAt).getTime() : end;
  const start = spec.days ? end - spec.days * DAY : Math.min(earliest, end - 30 * DAY);
  const inRange = sorted.filter((order) => {
    const at = new Date(order.placedAt).getTime();
    return at > start && at <= end;
  });
  const previous = spec.days ? sorted.filter((order) => {
    const at = new Date(order.placedAt).getTime();
    return at > start - spec.days * DAY && at <= start;
  }) : null;

  const now_ = headline(inRange, sorted);
  const prev = previous ? headline(previous, sorted) : null;
  const kpi = (pick: (h: ReturnType<typeof headline>) => number): Kpi => ({ value: pick(now_), previous: prev ? pick(prev) : null });

  // Repeat customers: people in this window with more than one order, ever.
  const ordersPerCustomer = new Map<string, number>();
  for (const order of sorted.filter((order) => new Date(order.placedAt).getTime() <= end)) {
    const email = order.customer.email.toLowerCase();
    ordersPerCustomer.set(email, (ordersPerCustomer.get(email) ?? 0) + 1);
  }
  const repeat = [...now_.customerSet].filter((email) => (ordersPerCustomer.get(email) ?? 0) > 1).length;

  // Time series, one bucket per day (up to 90 days) or per month.
  const bucket: Report["bucket"] = spec.days && spec.days <= 90 ? "day" : "month";
  const series: Point[] = [];
  const index = new Map<string, Point>();
  if (bucket === "day") {
    for (let at = start + DAY; at <= end + 1; at += DAY) {
      const key = keyOf(new Date(at));
      if (index.has(key)) continue;
      const point = { key, label: dayLabel.format(new Date(`${key}T00:00:00Z`)), revenue: 0, orders: 0 };
      index.set(key, point);
      series.push(point);
    }
  } else {
    const first = keyOf(new Date(start + DAY)).slice(0, 7);
    const last = keyOf(now).slice(0, 7);
    let [year, month] = first.split("-").map(Number);
    for (let guard = 0; guard < 240; guard++) {
      const key = `${year}-${String(month).padStart(2, "0")}`;
      const point = { key, label: monthLabel.format(new Date(Date.UTC(year, month - 1, 1))), revenue: 0, orders: 0 };
      index.set(key, point);
      series.push(point);
      if (key >= last) break;
      month += 1;
      if (month > 12) { month = 1; year += 1; }
    }
  }
  for (const order of inRange) {
    const key = keyOf(new Date(order.placedAt));
    const point = index.get(bucket === "day" ? key : key.slice(0, 7));
    if (!point) continue;
    point.orders += 1;
    if (order.status !== "Cancelled") point.revenue += order.total;
  }

  const live = now_.live;
  const bySlug = new Map(products.map((product) => [product.slug, product]));
  const categoryName = new Map(categories.map((category) => [category.slug, category.title]));

  const productRows = new Map<string, { slug: string; name: string; units: number; revenue: number }>();
  const categoryRows = new Map<string, { units: number; revenue: number }>();
  const cityRows = new Map<string, { revenue: number; orders: number }>();
  const paymentRows = new Map<string, { revenue: number; orders: number }>();
  const promoRows = new Map<string, { uses: number; discount: number }>();
  const weekdays = new Map(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => [day, 0]));
  const hours = Array.from({ length: 24 }, () => 0);

  for (const order of live) {
    for (const line of order.lines) {
      const value = line.qty * line.price;
      const row = productRows.get(line.slug) ?? { slug: line.slug, name: line.name, units: 0, revenue: 0 };
      row.units += line.qty;
      row.revenue += value;
      productRows.set(line.slug, row);
      const category = bySlug.get(line.slug)?.category ?? "other";
      const cat = categoryRows.get(category) ?? { units: 0, revenue: 0 };
      cat.units += line.qty;
      cat.revenue += value;
      categoryRows.set(category, cat);
    }
    const city = titleCase(order.customer.city.trim() || "Unknown");
    const cityRow = cityRows.get(city) ?? { revenue: 0, orders: 0 };
    cityRow.revenue += order.total;
    cityRow.orders += 1;
    cityRows.set(city, cityRow);
    const pay = paymentRows.get(order.payment || "Unknown") ?? { revenue: 0, orders: 0 };
    pay.revenue += order.total;
    pay.orders += 1;
    paymentRows.set(order.payment || "Unknown", pay);
    if (order.promo) {
      const promo = promoRows.get(order.promo.toUpperCase()) ?? { uses: 0, discount: 0 };
      promo.uses += 1;
      promo.discount += order.discount;
      promoRows.set(order.promo.toUpperCase(), promo);
    }
    const placed = new Date(order.placedAt);
    const weekday = weekdayOf.format(placed);
    weekdays.set(weekday, (weekdays.get(weekday) ?? 0) + 1);
    hours[Number(hourOf.format(placed)) % 24] += 1;
  }

  const itemRevenue = sum(live, (order) => order.subtotal - order.discount);
  const productList = [...productRows.values()].sort((a, b) => b.revenue - a.revenue);
  const productTotal = sum(productList, (row) => row.revenue) || 1;

  const sold = new Set(productRows.keys());
  const tracked = products.filter((product) => product.stock);
  const sizes = tracked.flatMap((product) => product.sizes.map((size) => ({ product, units: product.stock?.[size] ?? 0 })));

  return {
    range,
    bucket,
    from: new Date(start).toISOString(),
    kpis: {
      revenue: kpi((h) => h.revenue),
      orders: kpi((h) => h.orders),
      aov: kpi((h) => h.aov),
      units: kpi((h) => h.units),
      customers: kpi((h) => h.customers),
      cancelRate: kpi((h) => h.cancelRate),
    },
    repeatRate: now_.customers ? repeat / now_.customers : 0,
    discount: sum(live, (order) => order.discount),
    shipping: sum(live, (order) => order.shipping),
    gst: (itemRevenue * settings.gstRate) / (100 + settings.gstRate),
    money: {
      paid: sum(inRange.filter((order) => order.paymentStatus === "Paid"), (order) => order.total),
      unpaid: sum(live.filter((order) => (order.paymentStatus ?? "Unpaid") === "Unpaid"), (order) => order.total),
      refunded: sum(inRange.filter((order) => order.paymentStatus === "Refunded"), (order) => order.total),
    },
    series,
    status: ORDER_STATUSES.map((status) => ({ status, count: inRange.filter((order) => order.status === status).length })),
    categories: [...categoryRows.entries()]
      .map(([slug, row]) => ({ label: categoryName.get(slug) ?? titleCase(slug), value: row.revenue, hint: `${row.units} units`, href: categoryName.has(slug) ? `/shop/${slug}` : undefined }))
      .sort((a, b) => b.value - a.value),
    products: productList.slice(0, 10).map((row) => ({ ...row, share: row.revenue / productTotal })),
    cities: [...cityRows.entries()].map(([label, row]) => ({ label, value: row.revenue, hint: `${row.orders} orders` })).sort((a, b) => b.value - a.value).slice(0, 8),
    payments: [...paymentRows.entries()].map(([label, row]) => ({ label, value: row.revenue, hint: `${row.orders} orders` })).sort((a, b) => b.value - a.value),
    weekdays: [...weekdays.entries()].map(([label, value]) => ({ label, value })),
    hours,
    promos: [...promoRows.entries()].map(([code, row]) => ({ code, ...row })).sort((a, b) => b.uses - a.uses),
    inventory: {
      tracked: tracked.length,
      units: sum(sizes, (entry) => entry.units),
      value: sum(sizes, (entry) => entry.units * entry.product.price),
      soldOut: sizes.filter((entry) => entry.units === 0).length,
      low: sizes.filter((entry) => entry.units > 0 && entry.units <= settings.lowStockAt).length,
    },
    slow: products
      .filter((product) => !product.hidden && !sold.has(product.slug))
      .map((product) => ({ slug: product.slug, name: product.name, stock: product.stock ? sum(Object.values(product.stock), (units) => units) : null }))
      .sort((a, b) => (b.stock ?? -1) - (a.stock ?? -1))
      .slice(0, 8),
    orderCount: orders.length,
  };
}

function titleCase(text: string) {
  return text.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (match) => match.toUpperCase());
}

/* ------------------------------------------------------------------ */
/* Sample orders, so the reports can be previewed before real sales.   */
/* ------------------------------------------------------------------ */

function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Aarav", "Diya", "Kabir", "Ananya", "Vihaan", "Ishita", "Arjun", "Meera", "Rohan", "Saanvi", "Aditya", "Kavya", "Karan", "Riya", "Neel", "Tara", "Dev", "Nisha", "Yash", "Pooja"];
const LAST = ["Sharma", "Rawat", "Verma", "Negi", "Iyer", "Singh", "Mehta", "Bisht", "Kapoor", "Reddy", "Joshi", "Nair"];
const CITIES = [
  ["Delhi", 18], ["Mumbai", 15], ["Bengaluru", 14], ["Dehradun", 10], ["Pune", 8], ["Hyderabad", 8],
  ["Chandigarh", 6], ["Jaipur", 5], ["Kolkata", 5], ["Chennai", 5], ["Lucknow", 3], ["Shimla", 3],
] as const;

/** Builds about a year of made-up orders from the live catalogue. Never saved anywhere. */
export function sampleOrders(products: StoreProduct[], settings: Settings, now: Date): StoredOrder[] {
  const pool = products.filter((product) => !product.hidden);
  if (!pool.length) return [];
  const rand = random(20261228);
  const pick = <T,>(items: readonly T[]) => items[Math.floor(rand() * items.length)];
  const weights = pool.map((product) => 1 + (product.badge === "Bestseller" ? 3 : 0) + product.rating);
  const totalWeight = sum(weights, (w) => w);
  const pickProduct = () => {
    let roll = rand() * totalWeight;
    for (let i = 0; i < pool.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  };
  const cityWeight = sum([...CITIES], ([, w]) => w);
  const pickCity = () => {
    let roll = rand() * cityWeight;
    for (const [city, w] of CITIES) {
      roll -= w;
      if (roll <= 0) return city;
    }
    return "Delhi";
  };
  const customers = Array.from({ length: 900 }, (_, i) => {
    const name = `${pick(FIRST)} ${pick(LAST)}`;
    return { name, email: `${name.toLowerCase().replace(" ", ".")}${i}@example.com`, city: pickCity() };
  });
  const promo = settings.promoCodes[0];
  const orders: StoredOrder[] = [];
  const today = new Date(`${keyOf(now)}T00:00:00+05:30`).getTime();

  for (let back = 400; back >= 0; back--) {
    const day = today - back * DAY;
    const growth = 1 + (400 - back) / 220;
    const weekend = [0, 6].includes(new Date(day + 5.5 * 3_600_000).getUTCDay()) ? 1.5 : 1;
    const festive = [9, 10].includes(new Date(day).getUTCMonth()) ? 1.6 : 1;
    const count = Math.floor(rand() * 2.6 * growth * weekend * festive);
    for (let n = 0; n < count; n++) {
      const hour = Math.min(23, Math.floor(9 + rand() * 14 + (rand() < 0.3 ? -6 : 0)));
      const placed = day + hour * 3_600_000 + Math.floor(rand() * 3_600_000);
      if (placed > now.getTime()) continue;
      const customer = rand() < 0.2 ? customers[Math.floor(rand() * 60)] : pick(customers);
      const lines = Array.from({ length: 1 + Math.floor(rand() * rand() * 3.5) }, () => {
        const product = pickProduct();
        return { slug: product.slug, name: product.name, color: pick(product.colors).name, size: pick(product.sizes), qty: rand() < 0.85 ? 1 : 2, price: product.price };
      });
      const subtotal = sum(lines, (line) => line.qty * line.price);
      const usePromo = promo && rand() < 0.22;
      const discount = usePromo ? Math.round((subtotal * promo.percent) / 100) : 0;
      const shipping = subtotal - discount >= settings.freeShippingOver ? 0 : settings.shippingFee;
      const age = (now.getTime() - placed) / DAY;
      const cancelled = rand() < 0.06;
      const status: OrderStatus = cancelled ? "Cancelled" : age > 7 ? "Delivered" : age > 3 ? "Shipped" : age > 1 ? "Confirmed" : "Pending";
      const upi = rand() < 0.42;
      orders.push({
        id: `DEMO-${String(orders.length + 1).padStart(5, "0")}`,
        placedAt: new Date(placed).toISOString(),
        status,
        lines,
        subtotal,
        discount,
        shipping,
        total: subtotal - discount + shipping,
        promo: usePromo ? promo.code : undefined,
        payment: upi ? "UPI on delivery" : "Cash on delivery",
        customer: { name: customer.name, email: customer.email, phone: "", address: "", city: customer.city, pincode: "" },
        paymentStatus: cancelled ? (rand() < 0.3 ? "Refunded" : "Unpaid") : status === "Delivered" ? "Paid" : "Unpaid",
      });
    }
  }
  return orders;
}
