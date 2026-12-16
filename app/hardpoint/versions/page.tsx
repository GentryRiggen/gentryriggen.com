import type { Metadata, Viewport } from "next";
import { HARDPOINT_TAB_ICON } from "@/lib/hardpoint/version";
import { HARDPOINT_THEME_COLOR } from "@/lib/theme/themeScript";
import { hpBody, hpDisplay } from "@/components/hardpoint/fonts";
import VersionHistory from "@/components/hardpoint/VersionHistory";

export const metadata: Metadata = {
  title: "What's new | Hardpoint",
  description: "What changed in each release of Hardpoint.",
  alternates: { canonical: "https://gentryriggen.com/hardpoint/versions" },
  icons: {
    icon: [{ url: HARDPOINT_TAB_ICON, type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: HARDPOINT_THEME_COLOR,
};

export default function HardpointVersionsPage() {
  return (
    <div className={`${hpDisplay.variable} ${hpBody.variable}`}>
      <VersionHistory />
    </div>
  );
}
