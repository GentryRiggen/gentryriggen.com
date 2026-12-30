import TidesOut from "@/components/tides-out/TidesOut";
import { gameMetadata } from "@/lib/game-kit/metadata";
import { TIDES_OUT_THEME_COLOR } from "@/lib/theme/themeScript";

export const { metadata, viewport } = gameMetadata({
  slug: "tides-out",
  title: "Tide's Out",
  description:
    "Pull the plug, drain the sea and drive a beach buggy across the bottom of it.",
  themeColor: TIDES_OUT_THEME_COLOR,
  statusBar: "black",
  iconVersion: 1,
});

export default function TidesOutPage() {
  return <TidesOut />;
}
