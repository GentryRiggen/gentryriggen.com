import type { Metadata, Viewport } from "next";
import VersionHistory from "@/components/tides-out/VersionHistory";
import { gameSubpageMetadata } from "@/lib/game-kit/metadata";
import { TIDES_OUT_THEME_COLOR } from "@/lib/theme/themeScript";

export const metadata: Metadata = gameSubpageMetadata(
  "tides-out",
  "Tide's Out",
  "What's new",
  "What changed in each release of Tide's Out."
);

export const viewport: Viewport = {
  themeColor: TIDES_OUT_THEME_COLOR,
};

export default function TidesOutVersionsPage() {
  return <VersionHistory />;
}
