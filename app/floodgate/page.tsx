import Floodgate from "@/components/floodgate/Floodgate";
import { gameMetadata } from "@/lib/game-kit/metadata";
import { FLOODGATE_THEME_COLOR } from "@/lib/theme/themeScript";

export const { metadata, viewport } = gameMetadata({
  slug: "floodgate",
  title: "Floodgate",
  description:
    "Dig a valley with your finger, open the gate and lead a real river through it.",
  themeColor: FLOODGATE_THEME_COLOR,
  statusBar: "black",
  iconVersion: 1,
});

export default function FloodgatePage() {
  return <Floodgate />;
}
