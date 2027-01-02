import type { Metadata, Viewport } from "next";
import Together from "@/components/tattletale/net/Together";
import { TATTLETALE_THEME_COLOR } from "@/lib/theme/themeScript";

/** Two iPads, one house. Not linked from anywhere yet, and not to be found. */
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
