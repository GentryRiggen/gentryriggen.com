import { GAMES } from "../games";
import type { ShippedSummary } from "../releases";
import Career from "./Career";
import Footer from "./Footer";
import GameGallery from "./GameGallery";
import Intro from "./Intro";
import LiveStats from "./LiveStats";
import Now from "./Now";
import Section from "./Section";
import Toolbox from "./Toolbox";

interface PortfolioProps {
  shipped: ShippedSummary;
}

/** The visual half of the homepage, below the terminal. */
export default function Portfolio({ shipped }: PortfolioProps) {
  return (
    <div className="relative z-10 font-sans">
      <Intro />
      <Section
        id="stats"
        label="shipping"
        title="Numbers that update themselves"
      >
        <LiveStats
          releases={shipped.total}
          games={GAMES.length}
          latest={shipped.latest[0]}
        />
      </Section>
      <Section id="games" label="play" title="Play something I made">
        <GameGallery latest={shipped.latest} />
      </Section>
      <Section id="now" label="now" title="What I'm into right now">
        <Now />
      </Section>
      <Section id="toolbox" label="toolbox" title="What I build with">
        <Toolbox />
      </Section>
      <Section id="career" label="career" title="Where I've been">
        <Career />
      </Section>
      <Footer />
    </div>
  );
}
