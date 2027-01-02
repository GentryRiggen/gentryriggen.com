import Tattletale from "@/components/tattletale/Tattletale";
import { gameMetadata } from "@/lib/game-kit/metadata";
import { TATTLETALE_THEME_COLOR } from "@/lib/theme/themeScript";

export const { metadata, viewport } = gameMetadata({
  slug: "tattletale",
  title: "Tattletale",
  description:
    "Turn into a lamp and hide from Gran, or go and look for whoever is hiding. Play on your own or with a friend.",
  themeColor: TATTLETALE_THEME_COLOR,
  statusBar: "black",
  iconVersion: 1,
});

export default function TattletalePage() {
  return <Tattletale />;
}
