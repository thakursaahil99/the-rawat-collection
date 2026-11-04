import { Suspense } from "react";
import { requireAdmin } from "@/app/admin/actions";
import { SettingsForm } from "@/components/admin/settings-form";
import { PageHeader } from "@/components/admin/ui";
import { readStore } from "@/lib/db";
import { AdminLoading } from "@/components/admin/admin-loading";

async function SettingsPageContent() {
  await requireAdmin();
  const store = await readStore();
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" text="Shop-wide text, delivery charges, promo codes and the home page hero." />
      <SettingsForm settings={store.settings} products={store.products.map((product) => ({ slug: product.slug, name: product.name, image: product.image }))} />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <SettingsPageContent />
    </Suspense>
  );
}
