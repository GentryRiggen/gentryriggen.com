import { GAMES } from "../games";
import type { ShippedSummary } from "../releases";
import Career from "./Career";
import Footer from "./Footer";
import GamesLink from "./GamesLink";
import Now from "./Now";
import Section from "./Section";
import YearOfWork from "./YearOfWork";

interface PortfolioProps {
  shipped: ShippedSummary;
}

/** The homepage below the intro. */
export default function Portfolio({ shipped }: PortfolioProps) {
  return (
    <>
      <GamesLink latest={shipped.latest[0]} />
      <Section id="now" title="What I'm into right now">
        <Now />
      </Section>
      <Section id="year" title="A year of building">
        <YearOfWork releases={shipped.total} games={GAMES.length} />
      </Section>
      <Section id="career" title="Where I've been">
        <Career />
      </Section>
      <Footer />
    </>
  );
}
