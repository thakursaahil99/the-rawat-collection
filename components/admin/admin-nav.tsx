"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ExternalLink, FileText, FolderTree, LayoutDashboard, LogOut, Package, Settings, ShoppingCart, Users } from "lucide-react";

import { logout } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/pages", label: "Pages", icon: FileText },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn("flex shrink-0 items-center gap-3 px-3 py-2.5 text-sm font-semibold transition-colors", active ? "bg-background text-foreground" : "text-background/70 hover:bg-background/10 hover:text-background")}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
      <div className="hidden md:mt-6 md:block md:border-t md:border-background/15 md:pt-6" />
      <Link href="/" target="_blank" className="flex shrink-0 items-center gap-3 px-3 py-2.5 text-sm font-semibold text-background/70 hover:bg-background/10 hover:text-background">
        <ExternalLink className="size-4" aria-hidden="true" />
        View store
      </Link>
      <form action={logout}>
        <button type="submit" className="flex w-full shrink-0 items-center gap-3 px-3 py-2.5 text-left text-sm font-semibold text-background/70 hover:bg-background/10 hover:text-background">
          <LogOut className="size-4" aria-hidden="true" />
          Log out
        </button>
      </form>
    </nav>
  );
}
