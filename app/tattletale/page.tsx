import Tattletale from "@/components/tattletale/Tattletale";
import { gameMetadata } from "@/lib/game-kit/metadata";
import { TATTLETALE_THEME_COLOR } from "@/lib/theme/themeScript";

export const { metadata, viewport } = gameMetadata({
  slug: "tattletale",
  title: "Tattletale",
  description:
    "Gran counts, you turn into a lamp. Hide and seek in a house that tells on you, unless you make it lie.",
  themeColor: TATTLETALE_THEME_COLOR,
  statusBar: "black",
  iconVersion: 1,
});

export default function TattletalePage() {
  return <Tattletale />;
}
