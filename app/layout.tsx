import { Suspense } from "react";
import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Barlow_Condensed, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { CartDrawer } from "@/components/cart-drawer";
import { QuickAddDrawer } from "@/components/quick-add-drawer";
import { CatalogProvider } from "@/components/catalog-provider";
import { BackToTop, Intro } from "@/components/flourish";
import { HideOnAdmin } from "@/components/hide-on-admin";
import { MotionProvider, ScrollProgress } from "@/components/motion";
import { SearchOverlay } from "@/components/search-overlay";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCatalog } from "@/lib/db";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const display = Barlow_Condensed({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: {
    default: "The Rawat Collection — Everyday clothes, made to last",
    template: "%s · The Rawat Collection",
  },
  description: "Tees, hoodies, knitwear, jackets and coats in natural fibres. Free delivery over ₹2,999.",
  authors: [{ name: "Sahil Thakur" }],
  creator: "Sahil Thakur",
  openGraph: {
    type: "website",
    siteName: "The Rawat Collection",
    title: "The Rawat Collection — Made to move. Built to last.",
    description: "Tees, hoodies, knitwear, jackets and coats in natural fibres.",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const catalog = await getCatalog();
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{if(sessionStorage.getItem("trc-intro"))document.documentElement.dataset.intro="seen"}catch(e){}` }} />
      </head>
      <body className="min-h-full flex flex-col">
        <MotionProvider>
          <CatalogProvider catalog={catalog}>
          <Suspense>
            <HideOnAdmin>
              <Intro />
              <ScrollProgress />
              <SiteHeader />
            </HideOnAdmin>
          </Suspense>
          {children}
          <Suspense>
            <HideOnAdmin>
              <SiteFooter />
              <CartDrawer />
              <QuickAddDrawer />
              <SearchOverlay />
              <BackToTop />
              <Analytics />
            </HideOnAdmin>
          </Suspense>
          </CatalogProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
