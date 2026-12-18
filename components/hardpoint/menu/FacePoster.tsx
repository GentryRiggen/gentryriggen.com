import type { Expression } from "@/lib/hardpoint/commander/chatter";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import FaceFilm, { type FaceFilmProps } from "../cinema/face/FaceFilm";
import Portrait from "../commander/Portrait";

interface FacePosterProps {
  who: CommanderId;
  expression: Expression;
  /** Plays on the picture each time the expression changes. */
  motion?: string;
  /** How it gets to the expression it ends on (0.57.0), over the picture. */
  film?: Omit<FaceFilmProps, "who" | "light"> | null;
  /** The beats it belongs to (`data-beat`): a cut one plays it to its end. */
  beat?: string;
}

/** They are beaten in the dark: bring the face up. */
const BEATEN_LIGHT = 1.8;
const PLACE =
  "pointer-events-none absolute inset-x-0 top-0 bottom-1 block hp-tall:-top-[14%] landscape:bottom-0";

/**
 * A commander's face as the whole screen's picture (0.26.0): across the
 * top held upright, down the right on its side, fading to black where the
 * words go. It holds nothing to tap.
 */
export default function FacePoster({
  who,
  expression,
  motion = "",
  film = null,
  beat,
}: FacePosterProps) {
  return (
    <div
      aria-hidden="true"
      data-beat={beat}
      className="pointer-events-none absolute inset-x-0 top-0 h-[64%] overflow-hidden landscape:left-auto landscape:aspect-[4/5] landscape:h-full landscape:w-auto"
    >
      <span key={expression} className={`${PLACE} ${motion}`}>
        <Portrait
          id={who}
          expression={expression}
          className={`h-full w-full ${expression === "defeated" ? "brightness-[1.8]" : ""}`}
        />
      </span>
      {film && (
        <span className={PLACE}>
          <FaceFilm
            {...film}
            who={who}
            light={film.to === "defeated" ? BEATEN_LIGHT : 1}
          />
        </span>
      )}
      <span className="pointer-events-none absolute inset-x-0 top-0 -bottom-px bg-[linear-gradient(to_top,#000_3%,rgba(0,0,0,.35)_32%,transparent_52%)] landscape:bg-[linear-gradient(to_right,#000,transparent_45%)]" />
    </div>
  );
}

/**
 * The words over a poster: at its foot, or in the dark to its left. They
 * are placed by auto margins, so a screen too short for them scrolls
 * instead of cutting off the top.
 */
export const POSTER_WORDS =
  "relative flex h-full w-full max-w-md flex-col gap-4 overflow-y-auto pt-16 before:mt-auto [@media(max-height:480px)]:gap-2.5 [@media(max-height:480px)]:pt-10 landscape:mr-auto landscape:max-w-none landscape:w-[46%] landscape:after:mb-auto landscape:lg:pl-10 md:gap-6";
