"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Pencil, Search, Trash2 } from "lucide-react";

import { deleteProduct, toggleHidden } from "@/app/admin/actions";
import { inputClass } from "@/components/admin/ui";
import type { StoreCategory, StoreProduct } from "@/lib/db";
import { formatPrice } from "@/lib/products";
import { cn } from "@/lib/utils";

function StockCell({ product, lowStockAt }: { product: StoreProduct; lowStockAt: number }) {
  if (!product.stock) return <span className="text-xs text-muted-foreground">Not tracked</span>;
  const units = product.sizes.map((size) => product.stock?.[size] ?? 0);
  const total = units.reduce((sum, n) => sum + n, 0);
  const low = units.filter((n) => n > 0 && n <= lowStockAt).length;
  return (
    <span className="text-xs">
      <span className="font-semibold tabular-nums">{total}</span> units
      {total === 0 ? <span className="ml-2 bg-red-100 px-1.5 py-0.5 font-bold text-red-900 uppercase">Sold out</span> : units.includes(0) || low > 0 ? <span className="ml-2 bg-amber-100 px-1.5 py-0.5 font-bold text-amber-900 uppercase">{units.filter((n) => n === 0).length + low} sizes low</span> : null}
    </span>
  );
}

export function ProductTable({ products, categories, lowStockAt }: { products: StoreProduct[]; categories: StoreCategory[]; lowStockAt: number }) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [busy, setBusy] = React.useState<string | null>(null);
  const titles = new Map(categories.map((item) => [item.slug, item.title]));
  const q = query.trim().toLowerCase();
  const shown = products.filter((product) => (!category || product.category === category) && (!q || `${product.name} ${product.slug}`.toLowerCase().includes(q)));

  const run = async (slug: string, task: () => Promise<unknown>) => {
    setBusy(slug);
    await task();
    setBusy(null);
    router.refresh();
  };

  return (
    <div className="border border-border bg-background">
      <div className="flex flex-wrap gap-2 border-b border-border p-3">
        <label className="relative min-w-56 flex-1">
          <Search className="absolute top-3 left-3 size-4 text-muted-foreground" aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" aria-label="Search products" className={cn(inputClass, "pl-9")} />
        </label>
        <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category" className={cn(inputClass, "w-auto")}>
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item.slug} value={item.slug}>{item.title}</option>
          ))}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs tracking-widest text-muted-foreground uppercase">
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Colours</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((product) => (
              <tr key={product.slug} className={cn("border-b border-border last:border-0", busy === product.slug && "opacity-50")}>
                <td className="px-4 py-2">
                  <Link href={`/admin/products/${product.slug}`} className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={product.image} alt="" className="h-14 w-10 shrink-0 bg-[#eceeef] object-contain object-top" />
                    <span>
                      <span className="block font-semibold hover:underline">{product.name}</span>
                      <span className="block text-xs text-muted-foreground">/{product.slug}{product.badge && ` · ${product.badge}`}</span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-2">{titles.get(product.category) ?? <span className="text-[#b42318]">Missing</span>}</td>
                <td className="px-4 py-2 tabular-nums">
                  {formatPrice(product.price)}
                  {product.compareAt && <span className="ml-2 text-xs text-muted-foreground line-through">{formatPrice(product.compareAt)}</span>}
                </td>
                <td className="px-4 py-2">
                  <div className="flex -space-x-1">
                    {product.colors.map((color) => (
                      <span key={color.name} title={color.name} className="size-4 rounded-full ring-2 ring-background" style={{ backgroundColor: color.swatch }} />
                    ))}
                  </div>
                </td>
                <td className="px-4 py-2"><StockCell product={product} lowStockAt={lowStockAt} /></td>
                <td className="px-4 py-2">
                  <span className={cn("px-2 py-0.5 text-[11px] font-bold tracking-wider uppercase", product.hidden ? "bg-zinc-200 text-zinc-700" : "bg-emerald-100 text-emerald-900")}>
                    {product.hidden ? "Hidden" : "Live"}
                  </span>
                </td>
                <td className="px-4 py-2">
                  <div className="flex justify-end gap-1">
                    <Link href={`/admin/products/${product.slug}`} aria-label={`Edit ${product.name}`} className="grid size-8 place-items-center hover:bg-muted"><Pencil className="size-4" /></Link>
                    <button type="button" aria-label={product.hidden ? `Show ${product.name}` : `Hide ${product.name}`} onClick={() => run(product.slug, () => toggleHidden(product.slug))} className="grid size-8 place-items-center hover:bg-muted">
                      {product.hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${product.name}`}
                      onClick={() => window.confirm(`Delete "${product.name}"? This can't be undone.`) && run(product.slug, () => deleteProduct(product.slug))}
                      className="grid size-8 place-items-center text-[#b42318] hover:bg-red-50"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted-foreground">No products match.</p>}
      </div>
    </div>
  );
}
