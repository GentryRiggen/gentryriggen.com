import Floodgate from "@/components/floodgate/Floodgate";
import { gameMetadata } from "@/lib/game-kit/metadata";
import { FLOODGATE_THEME_COLOR } from "@/lib/theme/themeScript";

export const { metadata, viewport } = gameMetadata({
  slug: "floodgate",
  title: "Floodgate",
  description:
    "Build walls and ditches with your finger, pull the lever, and keep a little town dry through six floods.",
  themeColor: FLOODGATE_THEME_COLOR,
  statusBar: "black",
  iconVersion: 1,
});

export default function FloodgatePage() {
  return <Floodgate />;
}
