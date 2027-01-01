import type { Metadata, Viewport } from "next";
import VersionHistory from "@/components/tattletale/VersionHistory";
import { gameSubpageMetadata } from "@/lib/game-kit/metadata";
import { TATTLETALE_THEME_COLOR } from "@/lib/theme/themeScript";

export const metadata: Metadata = gameSubpageMetadata(
  "tattletale",
  "Tattletale",
  "What's new",
  "What changed in each release of Tattletale."
);

export const viewport: Viewport = {
  themeColor: TATTLETALE_THEME_COLOR,
};

export default function TattletaleVersionsPage() {
  return <VersionHistory />;
}
