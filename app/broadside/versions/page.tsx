import type { Metadata, Viewport } from "next";
import { BROADSIDE_THEME_COLOR } from "@/lib/theme/themeScript";
import { bsDisplay } from "@/components/broadside/fonts";
import VersionHistory from "@/components/broadside/VersionHistory";

export const metadata: Metadata = {
  title: "What's new | Broadside",
  description: "What changed in each release of Broadside.",
  alternates: { canonical: "https://gentryriggen.com/broadside/versions" },
  icons: {
    icon: [{ url: "/broadside-icons/icon-v1.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: BROADSIDE_THEME_COLOR,
};

export default function BroadsideVersionsPage() {
  return (
    <div className={bsDisplay.variable}>
      <VersionHistory />
    </div>
  );
}
