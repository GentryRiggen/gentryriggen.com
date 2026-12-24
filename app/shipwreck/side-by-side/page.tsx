import type { Metadata, Viewport } from "next";
import SideBySide from "@/components/shipwreck/next/SideBySide";
import { SHIPWRECK_THEME_COLOR } from "@/lib/theme/themeScript";

export const metadata: Metadata = {
  title: "The Titanic, side by side | Shipwreck",
  description: "The same sinking, drawn twice.",
  robots: { index: false },
};

export const viewport: Viewport = {
  themeColor: SHIPWRECK_THEME_COLOR,
  viewportFit: "cover",
};

export default function SideBySidePage() {
  return <SideBySide />;
}
