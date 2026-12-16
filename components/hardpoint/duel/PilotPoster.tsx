import { stageArt } from "../art/art";
import Picture from "../art/Picture";
import type { Pilot } from "./pilot";

interface PilotPosterProps {
  pilot: Pilot;
  /** You won: its lights are out. */
  isDown: boolean;
}

/** Their Walker behind the end of a duel, where a commander's face goes. */
export default function PilotPoster({ pilot, isDown }: PilotPosterProps) {
  return (
    <div
      aria-hidden="true"
      className="hp-fade pointer-events-none absolute inset-x-0 top-0 h-[64%] overflow-hidden landscape:left-auto landscape:h-full landscape:w-1/2"
    >
      <Picture
        src={stageArt(pilot.who, !isDown, pilot.stage)}
        width={1040}
        height={1120}
        className="h-full w-full object-cover object-top"
      />
      {/* safe-area-ok: the picture fading into black, nothing touchable */}
      <span className="pointer-events-none absolute inset-x-0 top-0 -bottom-px bg-[linear-gradient(to_top,#000_3%,rgba(0,0,0,.35)_32%,transparent_52%)] landscape:bg-[linear-gradient(to_right,#000,transparent_45%)]" />
    </div>
  );
}
