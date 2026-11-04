"use client";

import { Printer } from "lucide-react";

import { buttonClass } from "@/components/admin/ui";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={`${buttonClass} print:hidden`}>
      <Printer className="size-4" aria-hidden="true" /> Print or save as PDF
    </button>
  );
}
