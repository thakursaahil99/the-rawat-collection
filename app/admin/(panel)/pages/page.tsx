import { Suspense } from "react";
import Link from "next/link";
import { ExternalLink, Pencil } from "lucide-react";

import { requireAdmin } from "@/app/admin/actions";
import { AdminLoading } from "@/components/admin/admin-loading";
import { PageHeader } from "@/components/admin/ui";
import { readStore } from "@/lib/db";

async function PagesContent() {
  await requireAdmin();
  const { pages } = await readStore();
  return (
    <div className="space-y-6">
      <PageHeader title="Pages" text="Policy and info pages linked from the shop footer. Payment providers ask for these before approving a store." />
      <ul className="grid gap-3 md:grid-cols-2">
        {pages.map((page) => (
          <li key={page.slug} className="flex items-start justify-between gap-4 border border-border bg-background p-5">
            <div className="min-w-0">
              <p className="font-display text-xl font-extrabold uppercase italic">{page.title}</p>
              <p className="text-xs text-muted-foreground">/info/{page.slug} · {new Date(page.updatedAt).getTime() > 0 ? `edited ${new Date(page.updatedAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}` : "starter text, not edited yet"}</p>
              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{page.body.replace(/^## |^- /gm, "")}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              <Link href={`/admin/pages/${page.slug}`} aria-label={`Edit ${page.title}`} className="grid size-9 place-items-center border border-border hover:border-foreground"><Pencil className="size-4" /></Link>
              <Link href={`/info/${page.slug}`} target="_blank" aria-label={`View ${page.title}`} className="grid size-9 place-items-center border border-border hover:border-foreground"><ExternalLink className="size-4" /></Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function PagesPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <PagesContent />
    </Suspense>
  );
}
