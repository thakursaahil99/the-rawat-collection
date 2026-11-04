"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ExternalLink, Save } from "lucide-react";

import { savePage, type FormState } from "@/app/admin/actions";
import { buttonClass, ghostButtonClass, inputClass, labelClass, Notice } from "@/components/admin/ui";
import type { ContentPage } from "@/lib/db";
import { cn } from "@/lib/utils";

export function PageForm({ page }: { page: ContentPage }) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePage, {});
  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_300px]">
      <input type="hidden" name="slug" value={page.slug} />
      <div className="space-y-4 border border-border bg-background p-5">
        <label className="block space-y-1.5">
          <span className={labelClass}>Title</span>
          <input name="title" required defaultValue={page.title} className={inputClass} />
        </label>
        <label className="block space-y-1.5">
          <span className={labelClass}>Text</span>
          <textarea name="body" rows={22} defaultValue={page.body} className={cn(inputClass, "h-auto py-2 font-mono text-[13px] leading-relaxed")} />
        </label>
      </div>
      <aside className="space-y-4 xl:sticky xl:top-8 xl:self-start">
        <div className="space-y-2 border border-border bg-background p-5 text-sm">
          <p className={labelClass}>Formatting</p>
          <p><code className="bg-muted px-1">## Heading</code> starts a section.</p>
          <p><code className="bg-muted px-1">- item</code> lines become a bullet list.</p>
          <p>Leave an empty line between paragraphs.</p>
        </div>
        {(state.error || state.ok) && <Notice tone={state.error ? "error" : "ok"}>{state.error ?? state.ok}</Notice>}
        <button type="submit" disabled={pending} className={cn(buttonClass, "h-12 w-full")}>
          <Save className="size-4" aria-hidden="true" /> {pending ? "Saving…" : "Save page"}
        </button>
        <div className="flex gap-2">
          <Link href="/admin/pages" className={cn(ghostButtonClass, "flex-1")}>Back</Link>
          <Link href={`/info/${page.slug}`} target="_blank" className={cn(ghostButtonClass, "flex-1")}>
            <ExternalLink className="size-4" aria-hidden="true" /> View
          </Link>
        </div>
      </aside>
    </form>
  );
}
