import type { Expression } from "@/lib/hardpoint/commander/chatter";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import Portrait from "../commander/Portrait";

interface FacePosterProps {
  who: CommanderId;
  expression: Expression;
  /** Plays on the picture each time the expression changes. */
  motion?: string;
  /** The beats it belongs to (`data-beat`). */
  beat?: string;
}

/**
 * A commander's face at the end of a battle (0.66.0, the Reset): a pane of
 * smoked glass over the land, like a call coming in, with a thin line of
 * their light at its foot. Across the top held upright, to the right on
 * its side. It holds nothing to tap.
 */
export default function FacePoster({
  who,
  expression,
  motion = "",
  beat,
}: FacePosterProps) {
  return (
    <div
      aria-hidden="true"
      data-beat={beat}
      className="pointer-events-none absolute inset-x-0 top-0 flex h-[52%] items-end justify-center px-6 pt-[max(3.5rem,calc(env(safe-area-inset-top)+3rem))] pb-2 landscape:inset-y-0 landscape:right-0 landscape:left-auto landscape:h-full landscape:w-[48%] landscape:items-center landscape:pt-0"
    >
      <span className="hp-rise relative block aspect-[4/5] h-full max-h-[28rem] overflow-hidden rounded-[6px] border border-white/20 bg-[#0b1118]/80 shadow-[0_24px_60px_-24px_rgba(0,0,0,.85)] backdrop-blur-md landscape:h-auto landscape:max-h-[78vh] landscape:w-full landscape:max-w-[26rem]">
        <span key={expression} className={`absolute inset-0 block ${motion}`}>
          <Portrait
            id={who}
            expression={expression}
            className={`h-full w-full ${expression === "defeated" ? "brightness-[1.5] saturate-[.7]" : ""}`}
          />
        </span>
        {/* safe-area-ok: a line inside the picture, nothing touchable */}
        <span className="absolute inset-x-0 bottom-0 h-px bg-[var(--hp-neon,#f2c14e)] shadow-[0_0_12px_var(--hp-neon,#f2c14e)]" />
      </span>
    </div>
  );
}

/**
 * The words under the face: at its foot, or to its left on a screen on its
 * side. Placed by auto margins, so a screen too short for them scrolls
 * instead of cutting off the top. Nothing in it shrinks: a squashed block
 * would draw over the next. It never scrolls sideways (0.80.2): the pinned
 * buttons' glass is a screen wide (`PINNED_GLASS`) and is clipped here.
 */
export const POSTER_WORDS =
  "relative flex h-full w-full max-w-md flex-col gap-4 overflow-x-hidden overflow-y-auto *:shrink-0 pt-16 before:mt-auto [@media(max-height:480px)]:gap-2.5 [@media(max-height:480px)]:pt-10 landscape:mr-auto landscape:max-w-none landscape:w-[48%] landscape:after:mb-auto landscape:lg:pl-10 md:gap-6";
