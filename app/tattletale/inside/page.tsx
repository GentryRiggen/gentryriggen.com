import type { Metadata, Viewport } from "next";
import Inside from "@/components/tattletale/inside/Inside";
import { TATTLETALE_THEME_COLOR } from "@/lib/theme/themeScript";

/** Being tried out: nothing links here yet. */
export const metadata: Metadata = {
  title: "Tattletale, from the inside",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: TATTLETALE_THEME_COLOR,
};

export default function InsidePage() {
  return <Inside />;
}
