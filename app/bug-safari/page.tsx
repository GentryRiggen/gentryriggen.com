import BugSafari from "@/components/bug-safari/BugSafari";
import { gameMetadata } from "@/lib/game-kit/metadata";
import { BUG_SAFARI_THEME_COLOR } from "@/lib/theme/themeScript";

export const { metadata, viewport } = gameMetadata({
  slug: "bug-safari",
  title: "Bug Safari",
  description:
    "Find real bugs, look at them up close, learn their secrets and let them go.",
  themeColor: BUG_SAFARI_THEME_COLOR,
  statusBar: "black",
  iconVersion: 1,
  allowZoom: false,
});

export default function BugSafariPage() {
  return <BugSafari />;
}
