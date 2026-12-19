import type { Metadata, Viewport } from "next";
import LinkPage from "@/components/account/LinkPage";
import { HARDPOINT_TAB_ICON } from "@/lib/hardpoint/version";
import { HARDPOINT_THEME_COLOR } from "@/lib/theme/themeScript";

/**
 * Where Hardpoint's links led before every game shared the account (a link
 * lasts an hour, so only for a little while after the update). The account's
 * own page is /account/link.
 */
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
  return <LinkPage fallbackFrom="hardpoint" />;
}
