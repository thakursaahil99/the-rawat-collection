import type { Metadata } from "next";
import { Archivo, Inter_Tight } from "next/font/google";

import { RunwayLookbook } from "@/components/runway/runway-lookbook";
import { LOOKS } from "@/lib/runway-looks";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });
const interTight = Inter_Tight({ subsets: ["latin"], variable: "--font-inter-tight" });

export const metadata: Metadata = {
  title: "Runway",
  description: "Spring/Summer 2027 runway: six looks walk out of the haze one by one, each with its pieces beside it.",
};

export default function RunwayPage() {
  return (
    <main className={`olv ${archivo.variable} ${interTight.variable}`}>
      <RunwayLookbook looks={LOOKS} />
    </main>
  );
}
