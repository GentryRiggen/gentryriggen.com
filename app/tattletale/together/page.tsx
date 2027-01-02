import type { Metadata, Viewport } from "next";
import Together from "@/components/tattletale/net/Together";
import { TATTLETALE_THEME_COLOR } from "@/lib/theme/themeScript";

/** The title leads here; the game itself is the page to find. */
export const metadata: Metadata = {
  title: "Tattletale, together",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: TATTLETALE_THEME_COLOR,
};

export default function TogetherPage() {
  return <Together />;
}
