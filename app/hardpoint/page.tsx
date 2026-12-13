import Hardpoint from "@/components/hardpoint/Hardpoint";
import type { Metadata } from "next";
import { gameIconPaths, gameMetadata } from "@/lib/game-kit/metadata";
import { HARDPOINT_THEME_COLOR } from "@/lib/theme/themeScript";

const game = gameMetadata({
  slug: "hardpoint",
  title: "Hardpoint",
  description:
    "A card battler at sea: three lanes, a hidden fleet and a flagship to sink. Short runs against computer captains.",
  themeColor: HARDPOINT_THEME_COLOR,
  statusBar: "black",
  iconVersion: 1,
});

export const viewport = game.viewport;
export const metadata: Metadata = {
  ...game.metadata,
  icons: {
    icon: [{ url: "/hardpoint-icons/icon-v1.svg", type: "image/svg+xml" }],
    apple: [
      {
        url: gameIconPaths("hardpoint", 1).apple,
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export default function HardpointPage() {
  return <Hardpoint />;
}
