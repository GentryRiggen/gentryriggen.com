import Home from "@/components/designs/design1/Home";
import Intro from "@/components/designs/design1/portfolio/Intro";
import Portfolio from "@/components/designs/design1/portfolio/Portfolio";
import { CHANGELOGS } from "@/components/designs/design1/changelogs";
import { summarizeReleases } from "@/components/designs/design1/releases";

/**
 * Server component: reads every changelog at build time and hands the
 * homepage only the latest releases, so the changelogs stay out of its
 * bundle.
 */
export default function Page() {
  const shipped = summarizeReleases(CHANGELOGS);
  return (
    <Home shipped={shipped} intro={<Intro />}>
      <Portfolio shipped={shipped} />
    </Home>
  );
}
