import Wingworks from "@/components/wingworks/Wingworks";
import { gameMetadata } from "@/lib/game-kit/metadata";
import { WINGWORKS_THEME_COLOR } from "@/lib/theme/themeScript";

export const { metadata, viewport } = gameMetadata({
  slug: "wingworks",
  title: "Wingworks",
  description:
    "Build a plane from parts, see why it flies and fly it around an island.",
  themeColor: WINGWORKS_THEME_COLOR,
  statusBar: "black",
  iconVersion: 1,
  allowZoom: false,
});

export default function WingworksPage() {
  return <Wingworks />;
}
