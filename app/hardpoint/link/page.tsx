import type { Metadata, Viewport } from "next";
import LinkPage from "@/components/hardpoint/account/LinkPage";
import { hpBody, hpDisplay } from "@/components/hardpoint/fonts";
import { HARDPOINT_TAB_ICON } from "@/lib/hardpoint/version";
import { HARDPOINT_THEME_COLOR } from "@/lib/theme/themeScript";

export const metadata: Metadata = {
  title: "Sign in | Hardpoint",
  description: "Sign in to Hardpoint.",
  robots: { index: false, follow: false },
  // The address holds a one-time code: pass on the site's name alone (which
  // the Firebase key needs to see).
  referrer: "strict-origin",
  icons: {
    icon: [{ url: HARDPOINT_TAB_ICON, type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: HARDPOINT_THEME_COLOR,
};

export default function HardpointLinkPage() {
  return (
    <div className={`${hpDisplay.variable} ${hpBody.variable}`}>
      <LinkPage />
    </div>
  );
}
