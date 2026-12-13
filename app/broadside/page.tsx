import Broadside from "@/components/broadside/Broadside";
import type { Metadata } from "next";
import { gameIconPaths, gameMetadata } from "@/lib/game-kit/metadata";
import { BROADSIDE_THEME_COLOR } from "@/lib/theme/themeScript";

const game = gameMetadata({
  slug: "broadside",
  title: "Broadside",
  description:
    "A card battler at sea: three lanes, a hidden fleet and a flagship to sink. Short runs against computer captains.",
  themeColor: BROADSIDE_THEME_COLOR,
  statusBar: "black",
  iconVersion: 1,
});

export const viewport = game.viewport;
export const metadata: Metadata = {
  ...game.metadata,
  icons: {
    icon: [{ url: "/broadside-icons/icon-v1.svg", type: "image/svg+xml" }],
    apple: [
      {
        url: gameIconPaths("broadside", 1).apple,
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export default function BroadsidePage() {
  return <Broadside />;
}
