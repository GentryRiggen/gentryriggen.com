import type { Metadata, Viewport } from "next";
import { BUG_SAFARI_THEME_COLOR } from "@/lib/theme/themeScript";
import VersionHistory from "@/components/bug-safari/VersionHistory";

const description = "What changed in each release of Bug Safari.";

export const metadata: Metadata = {
  title: "What's new | Bug Safari",
  description,
  alternates: { canonical: "https://gentryriggen.com/bug-safari/versions" },
};

export const viewport: Viewport = {
  themeColor: BUG_SAFARI_THEME_COLOR,
};

export default function BugSafariVersionsPage() {
  return <VersionHistory />;
}
