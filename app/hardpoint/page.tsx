import Hardpoint from "@/components/hardpoint/Hardpoint";
import type { Metadata } from "next";
import { gameIconPaths, gameMetadata } from "@/lib/game-kit/metadata";
import {
  HARDPOINT_ICON_VERSION,
  HARDPOINT_TAB_ICON,
} from "@/lib/hardpoint/version";
import { HARDPOINT_THEME_COLOR } from "@/lib/theme/themeScript";

const game = gameMetadata({
  slug: "hardpoint",
  title: "Hardpoint",
  description:
    "A card battler with mechs: three lanes, cloaked mechs and a Command Walker to topple. Short battles against computer commanders.",
  themeColor: HARDPOINT_THEME_COLOR,
  statusBar: "black",
  iconVersion: HARDPOINT_ICON_VERSION,
});

export const viewport = game.viewport;
export const metadata: Metadata = {
  ...game.metadata,
  icons: {
    icon: [{ url: HARDPOINT_TAB_ICON, type: "image/svg+xml" }],
    apple: [
      {
        url: gameIconPaths("hardpoint", HARDPOINT_ICON_VERSION).apple,
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export default function HardpointPage() {
  return <Hardpoint />;
}
