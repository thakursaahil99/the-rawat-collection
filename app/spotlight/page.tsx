import type { Metadata } from "next";

import { Spotlight } from "@/components/spotlight";

export const metadata: Metadata = {
  title: "Spotlight",
  description: "Every colour of our favourite pieces on one turning ring. The page takes the colour of the piece in front.",
};

export default function SpotlightPage() {
  return (
    <main className="flex-1">
      <Spotlight />
    </main>
  );
}
