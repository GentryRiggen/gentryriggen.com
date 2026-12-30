import type { Metadata, Viewport } from "next";
import ParentApp from "@/components/quiz/parent/ParentApp";
import { gameMetadata } from "@/lib/game-kit/metadata";
import { QUIZ_NAME } from "@/lib/quiz/name";
import { DUNNO_PARENT_THEME_COLORS } from "@/lib/theme/themeScript";

const { light, dark } = DUNNO_PARENT_THEME_COLORS;
const ICONS = "/dunno-parent-icons";
const TITLE = `${QUIZ_NAME} for grown-ups`;

const page = gameMetadata({
  slug: "dunno-parent",
  // Under its icon, where there is room for about twelve letters.
  title: `${QUIZ_NAME} parent`,
  description: "A spoken learning game for one family.",
  themeColor: light,
  // Not the games' "black": that is a black band over a pale page. This one
  // takes the page's own colour, light or dark, with letters that show on it.
  statusBar: "default",
  iconVersion: 2,
  // For reading, so it may be made bigger.
  allowZoom: true,
});

export const viewport: Viewport = {
  ...page.viewport,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: light },
    { media: "(prefers-color-scheme: dark)", color: dark },
  ],
};

export const metadata: Metadata = {
  ...page.metadata,
  title: TITLE,
  // Its address isn't the slug's, and it is found only by being told it.
  alternates: { canonical: null },
  openGraph: { title: TITLE, siteName: "Gentry Riggen", type: "website" },
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: `${ICONS}/favicon-32-v2.png`, sizes: "32x32", type: "image/png" },
      { url: `${ICONS}/favicon-48-v2.png`, sizes: "48x48", type: "image/png" },
      { url: `${ICONS}/favicon-v2.svg`, sizes: "any", type: "image/svg+xml" },
    ],
    apple: {
      url: `${ICONS}/apple-touch-icon-v2.png`,
      sizes: "180x180",
      type: "image/png",
    },
  },
  other: {
    ...page.metadata.other,
    // The root layout asks for a see-through one here, which Next keeps beside
    // the page's own: then there would be two, and iOS would choose.
    "apple-mobile-web-app-status-bar-style": "default",
  },
  // The six digits that pair an iPad are not a phone number to ring.
  formatDetection: { telephone: false, date: false, address: false },
};

export default function DunnoParentPage() {
  return <ParentApp />;
}
