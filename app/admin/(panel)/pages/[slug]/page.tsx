import { Suspense } from "react";
import { notFound } from "next/navigation";

import { requireAdmin } from "@/app/admin/actions";
import { AdminLoading } from "@/components/admin/admin-loading";
import { PageForm } from "@/components/admin/page-form";
import { PageHeader } from "@/components/admin/ui";
import { readStore } from "@/lib/db";

async function EditPageContent({ params }: PageProps<"/admin/pages/[slug]">) {
  await requireAdmin();
  const { slug } = await params;
  const page = (await readStore()).pages.find((item) => item.slug === slug);
  if (!page) notFound();
  return (
    <div className="space-y-6">
      <PageHeader title={page.title} text={`/info/${page.slug}`} />
      <PageForm page={page} />
    </div>
  );
}

export default function EditPagePage(props: PageProps<"/admin/pages/[slug]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <EditPageContent {...props} />
    </Suspense>
  );
}
