"use client";

import * as React from "react";

import type { Catalog } from "@/lib/catalog";

const CatalogContext = React.createContext<Catalog | null>(null);

/** Hands the live catalogue (from the admin store) to every client component. */
export function CatalogProvider({ catalog, children }: { catalog: Catalog; children: React.ReactNode }) {
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const catalog = React.useContext(CatalogContext);
  if (!catalog) throw new Error("useCatalog must be used inside <CatalogProvider>");
  return catalog;
}
