import type { Metadata, Viewport } from "next";
import { WINGWORKS_THEME_COLOR } from "@/lib/theme/themeScript";
import VersionHistory from "@/components/wingworks/VersionHistory";

const description = "What changed in each release of Wingworks.";

export const metadata: Metadata = {
  title: "What's new | Wingworks",
  description,
  alternates: { canonical: "https://gentryriggen.com/wingworks/versions" },
};

export const viewport: Viewport = {
  themeColor: WINGWORKS_THEME_COLOR,
};

export default function WingworksVersionsPage() {
  return <VersionHistory />;
}
