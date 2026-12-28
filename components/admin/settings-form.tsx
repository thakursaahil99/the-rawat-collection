"use client";

import { useActionState } from "react";
import { Download, Save } from "lucide-react";

import { saveSettings, type FormState } from "@/app/admin/actions";
import { buttonClass, ghostButtonClass, inputClass, labelClass, Notice } from "@/components/admin/ui";
import type { Settings } from "@/lib/db";
import { cn } from "@/lib/utils";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className={labelClass}>{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

const area = cn(inputClass, "h-auto py-2");

export function SettingsForm({ settings, products }: { settings: Settings; products: { slug: string; name: string; image: string }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSettings, {});
  return (
    <form action={action} className="grid gap-6 xl:grid-cols-2">
      <fieldset className="space-y-4 border border-border bg-background p-5">
        <legend className="-ml-1 px-1 font-display text-lg font-extrabold uppercase italic">Header &amp; checkout</legend>
        <Field label="Promo bar messages" hint="One per line; they rotate in the black bar at the top.">
          <textarea name="promos" rows={4} defaultValue={settings.promos.join("\n")} className={area} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Free delivery over (₹)">
            <input name="freeShippingOver" type="number" min={0} defaultValue={settings.freeShippingOver} className={inputClass} />
          </Field>
          <Field label="Delivery charge (₹)">
            <input name="shippingFee" type="number" min={0} defaultValue={settings.shippingFee} className={inputClass} />
          </Field>
        </div>
        <Field label="Promo codes" hint="One per line as CODE=percent, for example RAWAT10=10. Add a minimum bag value with “min”, for example RAWAT15=15 min 4999; the mini cart shows these as milestones.">
          <textarea name="promoCodes" rows={4} defaultValue={settings.promoCodes.map((item) => `${item.code}=${item.percent}${item.minSubtotal ? ` min ${item.minSubtotal}` : ""}`).join("\n")} className={area} />
        </Field>
      </fieldset>

      <fieldset className="space-y-4 border border-border bg-background p-5">
        <legend className="-ml-1 px-1 font-display text-lg font-extrabold uppercase italic">Business &amp; tax</legend>
        <p className="text-xs text-muted-foreground">Printed on invoices and shown on the Contact page.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Store name">
            <input name="businessName" defaultValue={settings.business.name} className={inputClass} />
          </Field>
          <Field label="Registered business name">
            <input name="legalName" defaultValue={settings.business.legalName} className={inputClass} />
          </Field>
          <Field label="GSTIN" hint="15 characters. Leave empty if you aren't registered.">
            <input name="gstin" defaultValue={settings.business.gstin} maxLength={15} className={cn(inputClass, "uppercase")} />
          </Field>
          <Field label="GST in prices (%)">
            <input name="gstRate" type="number" min={0} max={28} step={0.5} defaultValue={settings.gstRate} className={inputClass} />
          </Field>
          <Field label="Support email">
            <input name="businessEmail" type="email" defaultValue={settings.business.email} className={inputClass} />
          </Field>
          <Field label="Support phone">
            <input name="businessPhone" defaultValue={settings.business.phone} className={inputClass} />
          </Field>
        </div>
        <Field label="Business address">
          <textarea name="businessAddress" rows={2} defaultValue={settings.business.address} className={area} />
        </Field>
        <Field label="Low stock alert at" hint="A size with this many units or fewer shows as low stock.">
          <input name="lowStockAt" type="number" min={0} max={100} defaultValue={settings.lowStockAt} className={cn(inputClass, "max-w-32")} />
        </Field>
      </fieldset>

      <fieldset className="space-y-4 border border-border bg-background p-5">
        <legend className="-ml-1 px-1 font-display text-lg font-extrabold uppercase italic">Home page</legend>
        <Field label="Hero label">
          <input name="heroEyebrow" defaultValue={settings.heroEyebrow} className={inputClass} />
        </Field>
        <Field label="Hero heading">
          <input name="heroTitle" defaultValue={settings.heroTitle} className={inputClass} />
        </Field>
        <Field label="Hero text">
          <textarea name="heroText" rows={2} defaultValue={settings.heroText} className={area} />
        </Field>
        <Field label="Sale banner heading">
          <input name="saleTitle" defaultValue={settings.saleTitle} className={inputClass} />
        </Field>
        <Field label="Sale banner text">
          <textarea name="saleText" rows={2} defaultValue={settings.saleText} className={area} />
        </Field>
      </fieldset>

      <fieldset className="space-y-3 border border-border bg-background p-5 xl:col-span-2">
        <legend className="-ml-1 px-1 font-display text-lg font-extrabold uppercase italic">Hero rail</legend>
        <p className="text-xs text-muted-foreground">Pieces that hang on the rail at the top of the home page. Six to eight looks best.</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-10">
          {products.map((product) => (
            <label key={product.slug} className="group relative cursor-pointer bg-[#eceeef] p-1 has-checked:outline-2 has-checked:outline-foreground">
              <input type="checkbox" name="featured" value={product.slug} defaultChecked={settings.featured.includes(product.slug)} className="absolute top-1 left-1 accent-foreground" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.image} alt="" className="aspect-[200/310] w-full object-contain object-top" loading="lazy" />
              <span className="block truncate px-0.5 text-[10px] font-semibold">{product.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3 border border-border bg-background p-5 xl:col-span-2">
        <legend className="-ml-1 px-1 font-display text-lg font-extrabold uppercase italic">Data</legend>
        <p className="text-xs text-muted-foreground">Spreadsheets open in Excel or Google Sheets. Keep a backup somewhere safe; it holds every product, order and setting.</p>
        <div className="flex flex-wrap gap-2">
          <a href="/api/admin/export?type=orders" className={ghostButtonClass}><Download className="size-4" aria-hidden="true" /> Orders CSV</a>
          <a href="/api/admin/export?type=products" className={ghostButtonClass}><Download className="size-4" aria-hidden="true" /> Products CSV</a>
          <a href="/api/admin/export?type=backup" className={ghostButtonClass}><Download className="size-4" aria-hidden="true" /> Full backup</a>
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3 xl:col-span-2">
        <button type="submit" disabled={pending} className={cn(buttonClass, "h-12 px-6")}>
          <Save className="size-4" aria-hidden="true" /> {pending ? "Saving…" : "Save settings"}
        </button>
        {state.error && <Notice>{state.error}</Notice>}
        {state.ok && <Notice tone="ok">{state.ok}</Notice>}
      </div>
    </form>
  );
}
