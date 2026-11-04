"use client";

import * as React from "react";
import { useActionState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ImagePlus, Plus, Save, Trash2, Upload } from "lucide-react";

import { deleteProduct, saveProduct, type FormState } from "@/app/admin/actions";
import { buttonClass, ghostButtonClass, inputClass, labelClass, Notice } from "@/components/admin/ui";
import { ProductImage } from "@/components/product-image";
import type { Badge, Colorway, StoreCategory, StoreProduct } from "@/lib/db";
import type { Product } from "@/lib/products";
import { cn } from "@/lib/utils";

const SIZE_PRESETS: Record<string, string[]> = {
  "Tops XS–XXL": ["XS", "S", "M", "L", "XL", "XXL"],
  "Tailoring 36–44": ["36", "38", "40", "42", "44"],
  "Waist 28–38": ["28", "30", "32", "34", "36", "38"],
  "Shoes UK 6–11": ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11"],
  "One size": ["One size"],
};

type Draft = {
  name: string;
  slug: string;
  category: string;
  price: string;
  compareAt: string;
  image: string;
  tintFrom: number;
  colors: Colorway[];
  sizes: string;
  description: string;
  details: string;
  badge: Badge | "";
  rating: string;
  reviews: string;
  hidden: boolean;
  trackStock: boolean;
  stock: Record<string, string>;
};

function toDraft(product: StoreProduct | undefined, categories: StoreCategory[]): Draft {
  return {
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    category: product?.category ?? categories[0]?.slug ?? "",
    price: product ? String(product.price) : "",
    compareAt: product?.compareAt ? String(product.compareAt) : "",
    image: product?.image ?? "",
    tintFrom: product?.tintFrom ?? 10,
    colors: product?.colors.map((color) => ({ ...color })) ?? [{ name: "Natural", swatch: "#f2f0eb" }],
    sizes: (product?.sizes ?? SIZE_PRESETS["Tops XS–XXL"]!).join(", "),
    description: product?.description ?? "",
    details: product?.details.join("\n") ?? "",
    badge: product?.badge ?? "",
    rating: String(product?.rating ?? 4.5),
    reviews: String(product?.reviews ?? 0),
    hidden: product?.hidden ?? false,
    trackStock: Boolean(product?.stock),
    stock: Object.fromEntries(Object.entries(product?.stock ?? {}).map(([size, units]) => [size, String(units)])),
  };
}

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className={labelClass}>{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4 border border-border bg-background p-5">
      <legend className="-ml-1 px-1 font-display text-lg font-extrabold uppercase italic">{title}</legend>
      {children}
    </fieldset>
  );
}

export function ProductForm({ product, categories, images }: { product?: StoreProduct; categories: StoreCategory[]; images: string[] }) {
  const router = useRouter();
  const [draft, setDraft] = React.useState(() => toDraft(product, categories));
  const [slugEdited, setSlugEdited] = React.useState(Boolean(product));
  const [previewColor, setPreviewColor] = React.useState(0);
  const [gallery, setGallery] = React.useState(images);
  const [upload, setUpload] = React.useState<{ busy: boolean; error?: string }>({ busy: false });
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, {});
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const sizes = draft.sizes.split(",").map((size) => size.trim()).filter(Boolean);
  const payload = JSON.stringify({
    ...draft,
    price: Number(draft.price),
    compareAt: draft.compareAt === "" ? "" : Number(draft.compareAt),
    sizes,
    details: draft.details.split("\n"),
    rating: Number(draft.rating),
    reviews: Number(draft.reviews),
    badge: draft.badge || undefined,
    stock: Object.fromEntries(sizes.map((size) => [size, Number(draft.stock[size] ?? 0)])),
  });
  const preview = { ...draft, price: Number(draft.price) || 0, sizes, details: [], rating: 0, reviews: 0, addedAt: 0 } as unknown as Product;
  const shownColor = draft.colors[previewColor] ?? draft.colors[0];

  const setColor = (index: number, patch: Partial<Colorway>) =>
    set("colors", draft.colors.map((color, i) => (i === index ? { ...color, ...patch } : color)));

  const onUpload = async (file: File | undefined) => {
    if (!file) return;
    setUpload({ busy: true });
    const body = new FormData();
    body.append("file", file);
    const response = await fetch("/api/admin/upload", { method: "POST", body });
    const result = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
    if (!response.ok || !result.url) {
      setUpload({ busy: false, error: result.error ?? "Upload failed." });
      return;
    }
    setGallery((list) => [result.url!, ...list]);
    set("image", result.url);
    setUpload({ busy: false });
  };

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <input type="hidden" name="payload" value={payload} />
      <input type="hidden" name="original" value={product?.slug ?? ""} />

      <div className="space-y-6">
        <Section title="Basics">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name">
              <input required value={draft.name} onChange={(event) => { set("name", event.target.value); if (!slugEdited) set("slug", slugify(event.target.value)); }} className={inputClass} />
            </Field>
            <Field label="URL" hint={`/product/${draft.slug || "…"}`}>
              <input value={draft.slug} onChange={(event) => { setSlugEdited(true); set("slug", slugify(event.target.value)); }} className={inputClass} />
            </Field>
            <Field label="Category">
              <select value={draft.category} onChange={(event) => set("category", event.target.value)} className={inputClass}>
                {categories.map((category) => (
                  <option key={category.slug} value={category.slug}>{category.title}</option>
                ))}
              </select>
            </Field>
            <Field label="Badge">
              <select value={draft.badge} onChange={(event) => set("badge", event.target.value as Badge | "")} className={inputClass}>
                <option value="">None</option>
                <option>New</option>
                <option>Bestseller</option>
                <option>Sale</option>
              </select>
            </Field>
            <Field label="Price (₹)">
              <input required type="number" min={1} value={draft.price} onChange={(event) => set("price", event.target.value)} className={inputClass} />
            </Field>
            <Field label="Original price (₹)" hint="Fill in to show it as a sale, crossed out.">
              <input type="number" min={0} value={draft.compareAt} onChange={(event) => set("compareAt", event.target.value)} className={inputClass} />
            </Field>
            <Field label="Rating (0–5)">
              <input type="number" min={0} max={5} step={0.1} value={draft.rating} onChange={(event) => set("rating", event.target.value)} className={inputClass} />
            </Field>
            <Field label="Review count">
              <input type="number" min={0} value={draft.reviews} onChange={(event) => set("reviews", event.target.value)} className={inputClass} />
            </Field>
          </div>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={draft.hidden} onChange={(event) => set("hidden", event.target.checked)} className="size-4 accent-foreground" />
            Hide from the shop (keep as a draft)
          </label>
        </Section>

        <Section title="Description">
          <Field label="Description">
            <textarea rows={3} value={draft.description} onChange={(event) => set("description", event.target.value)} className={cn(inputClass, "h-auto py-2")} />
          </Field>
          <Field label="Details" hint="One fact per line, shown as bullet points.">
            <textarea rows={4} value={draft.details} onChange={(event) => set("details", event.target.value)} className={cn(inputClass, "h-auto py-2")} />
          </Field>
        </Section>

        <Section title="Sizes">
          <Field label="Sizes" hint="Separate with commas.">
            <input value={draft.sizes} onChange={(event) => set("sizes", event.target.value)} className={inputClass} />
          </Field>
          <div className="flex flex-wrap gap-2">
            {Object.entries(SIZE_PRESETS).map(([label, list]) => (
              <button key={label} type="button" onClick={() => set("sizes", list.join(", "))} className="border border-border px-3 py-1.5 text-xs font-semibold hover:border-foreground">
                {label}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Stock">
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={draft.trackStock} onChange={(event) => set("trackStock", event.target.checked)} className="size-4 accent-foreground" />
            Track stock for each size
          </label>
          {draft.trackStock ? (
            <>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {sizes.map((size) => {
                  const units = Number(draft.stock[size] ?? 0);
                  return (
                    <label key={size} className="space-y-1">
                      <span className={labelClass}>{size}</span>
                      <input type="number" min={0} value={draft.stock[size] ?? "0"} onChange={(event) => set("stock", { ...draft.stock, [size]: event.target.value })} className={cn(inputClass, units <= 0 && "border-[#b42318] text-[#b42318]")} />
                    </label>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">{sizes.reduce((sum, size) => sum + (Number(draft.stock[size]) || 0), 0)} units in total. Sizes at 0 show as sold out; checkout takes units off and cancelling an order puts them back.</p>
            </>
          ) : (
            <p className="text-xs text-muted-foreground">Without stock tracking every size can always be ordered.</p>
          )}
        </Section>

        <Section title="Colours">
          <p className="text-xs text-muted-foreground">
            The first colour is the photo as it is. For other colours, turn on dye to tint a white or light photo in that colour.
          </p>
          <ul className="space-y-2">
            {draft.colors.map((color, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 border border-border p-2">
                <input aria-label="Colour name" value={color.name} onChange={(event) => setColor(i, { name: event.target.value })} placeholder="Colour name" className={cn(inputClass, "min-w-40 flex-1")} />
                <label className="flex items-center gap-1.5 text-xs font-semibold">
                  Swatch
                  <input type="color" value={color.swatch} onChange={(event) => setColor(i, { swatch: event.target.value })} className="h-9 w-10 cursor-pointer border border-border" />
                </label>
                <label className="flex items-center gap-1.5 text-xs font-semibold">
                  <input type="checkbox" checked={Boolean(color.tint)} onChange={(event) => setColor(i, { tint: event.target.checked ? color.swatch : undefined })} className="accent-foreground" />
                  Dye
                </label>
                {color.tint && <input type="color" aria-label="Dye colour" value={color.tint} onChange={(event) => setColor(i, { tint: event.target.value })} className="h-9 w-10 cursor-pointer border border-border" />}
                <button type="button" onClick={() => setPreviewColor(i)} className={cn("h-9 border px-3 text-xs font-semibold", i === previewColor ? "border-foreground bg-foreground text-background" : "border-border")}>
                  Preview
                </button>
                <button type="button" aria-label="Remove colour" disabled={draft.colors.length === 1} onClick={() => { set("colors", draft.colors.filter((_, j) => j !== i)); setPreviewColor(0); }} className="grid size-9 place-items-center text-[#b42318] hover:bg-red-50 disabled:opacity-30">
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => set("colors", [...draft.colors, { name: "", swatch: "#888888", tint: "#888888" }])} className={ghostButtonClass}>
            <Plus className="size-4" aria-hidden="true" /> Add colour
          </button>
          <Field label={`Dye starts ${draft.tintFrom}% from the top`} hint="Raise it until the hanger at the top keeps its own colour.">
            <input type="range" min={0} max={40} value={draft.tintFrom} onChange={(event) => set("tintFrom", Number(event.target.value))} className="w-full accent-foreground" />
          </Field>
        </Section>

        <Section title="Image">
          <p className="text-xs text-muted-foreground">Best as a transparent PNG cut-out on a tall 200 × 310 canvas, with the hanger hook at the top centre.</p>
          <div className="flex flex-wrap items-center gap-3">
            <label className={cn(ghostButtonClass, "cursor-pointer")}>
              <Upload className="size-4" aria-hidden="true" />
              {upload.busy ? "Uploading…" : "Upload image"}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => onUpload(event.target.files?.[0])} />
            </label>
            {upload.error && <Notice>{upload.error}</Notice>}
          </div>
          <div className="grid max-h-80 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6 lg:grid-cols-8">
            {gallery.map((src) => (
              <button
                key={src}
                type="button"
                aria-label={`Use ${src.split("/").pop()}`}
                aria-pressed={draft.image === src}
                onClick={() => set("image", src)}
                className={cn("bg-[#eceeef] p-1 outline-2 outline-offset-1", draft.image === src ? "outline outline-foreground" : "outline-transparent hover:outline hover:outline-border")}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="aspect-[200/310] w-full object-contain object-top" loading="lazy" />
              </button>
            ))}
          </div>
        </Section>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-8 xl:self-start">
        <div className="border border-border bg-background p-5">
          <p className={labelClass}>Preview</p>
          <div className="mt-3 bg-[#eceeef] px-8 pt-8 pb-4">
            {draft.image ? (
              <ProductImage key={`${draft.image}-${shownColor?.tint}`} product={preview} color={shownColor} sizes="300px" />
            ) : (
              <div className="grid aspect-[200/310] place-items-center text-muted-foreground"><ImagePlus className="size-8" aria-hidden="true" /></div>
            )}
          </div>
          <p className="mt-3 font-semibold">{draft.name || "Untitled"}</p>
          <p className="text-sm text-muted-foreground">{shownColor?.name}{draft.price && ` · ₹${Number(draft.price).toLocaleString("en-IN")}`}</p>
        </div>
        {state.error && <Notice>{state.error}</Notice>}
        <button type="submit" disabled={pending} className={cn(buttonClass, "h-12 w-full")}>
          <Save className="size-4" aria-hidden="true" /> {pending ? "Saving…" : "Save product"}
        </button>
        <div className="flex gap-2">
          <Link href="/admin/products" className={cn(ghostButtonClass, "flex-1")}>Cancel</Link>
          {product && (
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm(`Delete "${product.name}"? This can't be undone.`)) return;
                await deleteProduct(product.slug);
                router.push("/admin/products");
              }}
              className={cn(ghostButtonClass, "flex-1 text-[#b42318] hover:border-[#b42318]")}
            >
              <Trash2 className="size-4" aria-hidden="true" /> Delete
            </button>
          )}
        </div>
      </aside>
    </form>
  );
}
