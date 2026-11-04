"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";

import { deleteCategory, moveCategory, saveCategory, type FormState } from "@/app/admin/actions";
import { buttonClass, inputClass, labelClass, Notice } from "@/components/admin/ui";
import type { StoreCategory } from "@/lib/db";
import { cn } from "@/lib/utils";

function CategoryRow({ category, count, images, index, total }: { category?: StoreCategory; count: number; images: string[]; index: number; total: number }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<FormState, FormData>(saveCategory, {});
  const [image, setImage] = React.useState(category?.image ?? images[0] ?? "");
  const [message, setMessage] = React.useState<FormState>({});
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    if (state.ok) {
      router.refresh();
      if (!category) formRef.current?.reset();
    }
  }, [state, category, router]);

  const shown = message.error || message.ok ? message : state;
  return (
    <form ref={formRef} action={action} className="grid gap-3 border border-border bg-background p-4 md:grid-cols-[88px_1fr_auto]">
      <input type="hidden" name="original" value={category?.slug ?? ""} />
      <input type="hidden" name="image" value={image} />
      <div className="bg-[#eceeef] p-1" style={{ backgroundColor: category?.tone }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {image && <img src={image} alt="" className="aspect-[200/310] w-full object-contain object-top" />}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className={labelClass}>Title</span>
          <input name="title" required defaultValue={category?.title} className={inputClass} />
        </label>
        <label className="space-y-1">
          <span className={labelClass}>URL</span>
          <input name="slug" defaultValue={category?.slug} placeholder="from title" className={inputClass} />
        </label>
        <label className="space-y-1 sm:col-span-2">
          <span className={labelClass}>Blurb</span>
          <input name="blurb" defaultValue={category?.blurb} className={inputClass} />
        </label>
        <label className="space-y-1">
          <span className={labelClass}>Tile image</span>
          <select value={image} onChange={(event) => setImage(event.target.value)} className={inputClass}>
            {images.map((src) => (
              <option key={src} value={src}>{src.split("/").pop()}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className={labelClass}>Tile colour</span>
          <input name="tone" type="color" defaultValue={category?.tone ?? "#eceeef"} className="h-10 w-full cursor-pointer border border-border" />
        </label>
        {(shown.error || shown.ok) && <div className="sm:col-span-2"><Notice tone={shown.error ? "error" : "ok"}>{shown.error ?? shown.ok}</Notice></div>}
      </div>
      <div className="flex items-start gap-1 md:flex-col">
        <button type="submit" disabled={pending} className={cn(buttonClass, "w-full")}>
          {category ? <Save className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
          {category ? "Save" : "Add"}
        </button>
        {category && (
          <>
            <p className="px-1 py-2 text-xs text-muted-foreground">{count} product{count === 1 ? "" : "s"}</p>
            <div className="flex gap-1">
              <button type="button" aria-label="Move up" disabled={index === 0} onClick={async () => { await moveCategory(category.slug, -1); router.refresh(); }} className="grid size-9 place-items-center border border-border disabled:opacity-30"><ArrowUp className="size-4" /></button>
              <button type="button" aria-label="Move down" disabled={index === total - 1} onClick={async () => { await moveCategory(category.slug, 1); router.refresh(); }} className="grid size-9 place-items-center border border-border disabled:opacity-30"><ArrowDown className="size-4" /></button>
              <button
                type="button"
                aria-label={`Delete ${category.title}`}
                onClick={async () => {
                  if (!window.confirm(`Delete the "${category.title}" category?`)) return;
                  const result = await deleteCategory(category.slug);
                  setMessage(result);
                  if (result.ok) router.refresh();
                }}
                className="grid size-9 place-items-center border border-border text-[#b42318] hover:bg-red-50"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </form>
  );
}

export function CategoryManager({ categories, counts, images }: { categories: StoreCategory[]; counts: Record<string, number>; images: string[] }) {
  return (
    <div className="space-y-3">
      {categories.map((category, i) => (
        <CategoryRow key={category.slug} category={category} count={counts[category.slug] ?? 0} images={images} index={i} total={categories.length} />
      ))}
      <h2 className="pt-4 font-display text-xl font-extrabold uppercase italic">Add a category</h2>
      <CategoryRow count={0} images={images} index={categories.length} total={categories.length + 1} />
    </div>
  );
}
