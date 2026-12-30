import Quiz from "@/components/quiz/Quiz";
import { gameMetadata } from "@/lib/game-kit/metadata";
import { QUIZ_NAME } from "@/lib/quiz/name";
import { DUNNO_THEME_COLOR } from "@/lib/theme/themeScript";

const page = gameMetadata({
  slug: "dunno",
  title: QUIZ_NAME,
  description: "A spoken learning game for one family.",
  themeColor: DUNNO_THEME_COLOR,
  statusBar: "black",
  iconVersion: 2,
});

export const { viewport } = page;
// Unlisted: found only by being told the address.
export const metadata = {
  ...page.metadata,
  robots: { index: false, follow: false },
};

export default function DunnoPage() {
  return <Quiz />;
}
