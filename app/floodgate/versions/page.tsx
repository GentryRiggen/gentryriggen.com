import type { Metadata, Viewport } from "next";
import VersionHistory from "@/components/floodgate/VersionHistory";
import { gameSubpageMetadata } from "@/lib/game-kit/metadata";
import { FLOODGATE_THEME_COLOR } from "@/lib/theme/themeScript";

export const metadata: Metadata = gameSubpageMetadata(
  "floodgate",
  "Floodgate",
  "What's new",
  "What changed in each release of Floodgate."
);

export const viewport: Viewport = {
  themeColor: FLOODGATE_THEME_COLOR,
};

export default function FloodgateVersionsPage() {
  return <VersionHistory />;
}
