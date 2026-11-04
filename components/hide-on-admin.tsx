"use client";

import { usePathname } from "next/navigation";

/** Renders the shop's chrome (header, footer, drawers) everywhere except the admin panel. */
export function HideOnAdmin({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return pathname.startsWith("/admin") ? null : children;
}
