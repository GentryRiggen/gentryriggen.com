import GamesConsole from "@/components/games-console/GamesConsole";
import { gameMetadata } from "@/lib/game-kit/metadata";
import { buildShelf } from "@/lib/games-console/shelf";
import { GAMES_THEME_COLOR } from "@/lib/theme/themeScript";

const { metadata: base, viewport } = gameMetadata({
  slug: "games",
  title: "Games",
  description:
    "Every game I've made, on one console: pick one and play it in your browser.",
  themeColor: GAMES_THEME_COLOR,
  statusBar: "black",
  iconVersion: 1,
  allowZoom: true,
});

const PREVIEW = "/games-icons/preview-v2.jpg";

export const metadata = {
  ...base,
  openGraph: {
    ...base.openGraph,
    images: [{ url: PREVIEW, width: 1200, height: 630 }],
  },
  twitter: { ...base.twitter, card: "summary_large_image", images: [PREVIEW] },
};
export { viewport };

export default function GamesPage() {
  return <GamesConsole shelf={buildShelf()} />;
}
