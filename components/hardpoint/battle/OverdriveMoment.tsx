import { OVERDRIVES } from "@/lib/hardpoint/battle/overdrive";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { stageArt, type WalkerWho } from "../art/art";
import Picture from "../art/Picture";
import { NEON_TEXT, SIDE_NEON } from "../faction/factionStyle";
import { DISPLAY } from "../styles";

/** How long it stays mounted: the name's beat, and its way out. */
export const MOMENT_MS = 1080;
/** When the name hits, into it: the board takes the knock then. */
export const MOMENT_SLAM_MS = 250;

/** As big as each name can be and still fit across the screen. */
const NAME_SIZE: Readonly<Record<FactionId, string>> = {
  brass: "text-[min(24vw,24vh)] leading-none",
  rattlers: "text-[min(35vw,46vh)] leading-none",
  quiet: "text-[min(42vw,36vh)] leading-none",
  overwatch: "text-[min(48vw,34vh)] leading-[.8] pb-[.12em]",
};

/** Hammerfall: a bolt of light comes down, and the name hangs where it hit. */
function Hammer() {
  return (
    <>
      <span className="hp-od-drop absolute inset-x-[8%] top-0 h-[42%] bg-gradient-to-r from-transparent via-[#f2c14e]/45 to-transparent" />
      <span className="hp-od-drop absolute inset-x-[38%] top-0 h-[42%] bg-gradient-to-r from-transparent via-[#ffe873] to-transparent" />
      <span className="hp-od-drop absolute inset-x-[48.5%] top-0 h-[42%] bg-white shadow-[0_0_24px_8px_#fff3b0]" />
      <span className="hp-od-blade absolute inset-x-0 top-[42%] h-[3px] bg-gradient-to-r from-transparent via-white to-transparent shadow-[0_0_34px_7px_rgba(242,193,78,.7)]" />
    </>
  );
}

/**
 * Where each streak runs, how long it is and where in its lap it starts
 * (spread out, so there is never a gap; important, or the class below
 * would reset it).
 */
const STREAKS = [
  "top-[6%] w-[70%] h-px [animation-delay:-60ms]!",
  "top-[13%] w-[50%] h-[3px] [animation-delay:-210ms]!",
  "top-[21%] w-[90%] h-0.5 [animation-delay:-300ms]!",
  "top-[28%] w-[60%] h-1 [animation-delay:-130ms]!",
  "top-[35%] w-[80%] h-px [animation-delay:-380ms]!",
  "top-[63%] w-[75%] h-0.5 [animation-delay:-180ms]!",
  "top-[69%] w-[55%] h-1 [animation-delay:-330ms]!",
  "top-[76%] w-[95%] h-px [animation-delay:-90ms]!",
  "top-[83%] w-[60%] h-[3px] [animation-delay:-250ms]!",
  "top-[91%] w-[80%] h-px [animation-delay:-10ms]!",
];

/** Redline: everything goes past at once. */
function Streaks() {
  return (
    <>
      <span className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,77,61,.3),transparent_60%)]" />
      <span className="absolute inset-[-12%] block -skew-y-6">
        {STREAKS.map((streak) => (
          <span
            key={streak}
            className={`hp-od-streak absolute left-0 bg-gradient-to-r from-transparent via-[#ff4d3d] to-white ${streak}`}
          />
        ))}
      </span>
    </>
  );
}

/** Lights Out: the dark closes to a hairline. */
function Shutters() {
  return (
    <>
      {/* safe-area-ok: plain black, nothing touchable */}
      <span className="hp-od-shut-top absolute inset-x-0 top-0 h-1/2 bg-[#0b1118] shadow-[0_1px_0_#9b7bff,0_0_26px_rgba(155,123,255,.45)]" />
      {/* safe-area-ok: the same */}
      <span className="hp-od-shut-bottom absolute inset-x-0 bottom-0 h-1/2 bg-[#0b1118] shadow-[0_-1px_0_#9b7bff,0_0_26px_rgba(155,123,255,.45)]" />
    </>
  );
}

/** All Eyes: rings close on the middle, and hold it. */
function Iris() {
  return (
    <svg
      viewBox="-100 -100 200 200"
      className="absolute top-1/2 left-1/2 h-[150vmin] w-[150vmin] -translate-x-1/2 -translate-y-1/2"
    >
      <g className="hp-od-iris fill-none stroke-[#3fd8ff]">
        <circle r="92" strokeWidth="0.4" />
        <circle r="74" strokeWidth="2.4" strokeDasharray="2 7" />
        <circle r="60" strokeWidth="0.8" />
      </g>
      <g className="hp-od-cross stroke-[#cfe0ff]" strokeWidth="0.5">
        <path d="M-100 0H-64M100 0H64M0-100V-64M0 100V64" />
      </g>
    </svg>
  );
}

const MOTIF: Readonly<Record<FactionId, () => React.ReactNode>> = {
  brass: Hammer,
  rattlers: Streaks,
  quiet: Shutters,
  overwatch: Iris,
};

/** How many of it there are: Redline leaves two behind it. */
const COPIES: Readonly<Record<FactionId, readonly string[]>> = {
  brass: ["hp-od-walker-brass"],
  rattlers: [
    "hp-od-walker-rattlers opacity-30 [animation-delay:110ms]!",
    "hp-od-walker-rattlers opacity-55 [animation-delay:55ms]!",
    "hp-od-walker-rattlers",
  ],
  quiet: ["hp-od-walker-quiet"],
  overwatch: ["hp-od-walker-overwatch"],
};

interface SplashWalkerProps {
  faction: FactionId;
  who: WalkerWho;
  stage?: WalkerStageId;
  isMirrored: boolean;
}

/**
 * Whose move it is, as big as the screen (0.56.0): down like a hammer, past
 * at full tilt, there until the lights go, or looking right at you.
 */
function SplashWalker({ faction, who, stage, isMirrored }: SplashWalkerProps) {
  const picture = (isLit: boolean, className = "") => (
    <Picture
      src={stageArt(who, isLit, stage)}
      width={1040}
      height={1120}
      isPriority
      className={`absolute inset-0 h-full w-full object-cover object-[50%_30%] ${className}`}
    />
  );
  return (
    <span
      data-testid="hp-overdrive-walker"
      className={`hp-od-dim absolute inset-0 block ${isMirrored ? "-scale-x-100" : ""}`}
    >
      {COPIES[faction].map((motion) => (
        <span key={motion} className={`absolute inset-0 block ${motion}`}>
          {faction === "quiet" && picture(false)}
          {picture(true, faction === "quiet" ? "hp-od-lights" : "")}
        </span>
      ))}
    </span>
  );
}

interface OverdriveMomentProps {
  faction: FactionId;
  /** Its Walker, in the splash. */
  who: WalkerWho;
  stage?: WalkerStageId;
  /** Faces the other way: theirs. */
  isMirrored?: boolean;
  /** Whose it is ("Your Walker", "Brix"). */
  owner: string;
  onSkip: () => void;
}

/**
 * An Overdrive going off (0.30.0), the biggest moment in a battle: the
 * board goes black, the move's name slams in, and it clears as the move
 * lands underneath. All light and motion, each faction its own, with the
 * Walker itself between the motif and the name (0.56.0). A tap anywhere skips it. Under
 * reduced motion the name is simply there, then gone.
 */
export default function OverdriveMoment({
  faction,
  who,
  stage,
  isMirrored = false,
  owner,
  onSkip,
}: OverdriveMomentProps) {
  const { name } = OVERDRIVES[faction];
  const Motif = MOTIF[faction];
  return (
    <button
      type="button"
      data-testid="hp-overdrive-moment"
      data-faction={faction}
      aria-label={`${owner}: ${name}. Skip.`}
      onClick={(event) => {
        event.stopPropagation();
        onSkip();
      }}
      // safe-area-ok: the words sit in the middle, and all of it is one tap
      className={`hp-od-curtain fixed inset-0 z-50 block touch-manipulation overflow-hidden bg-[#0a1017]/[.97] ${SIDE_NEON[faction]}`}
    >
      <span aria-hidden="true" className="hp-od-motif absolute inset-0 block">
        {/* Lit from in front: the light it makes goes over it. */}
        {faction === "quiet" && <Motif />}
        <SplashWalker
          faction={faction}
          who={who}
          stage={stage}
          isMirrored={isMirrored}
        />
        {faction !== "quiet" && <Motif />}
      </span>
      <span className="hp-od-flash absolute inset-0 block bg-[var(--hp-neon)]" />
      <span
        className={`hp-od-name absolute inset-0 flex flex-col items-center justify-center ${DISPLAY} ${faction === "brass" ? "pt-[9vh] landscape:pt-[24vh]" : ""}`}
      >
        <span
          className={`block pr-[0.06em] font-extrabold italic [text-shadow:0_0_40px_var(--hp-neon)] ${NAME_SIZE[faction]} ${NEON_TEXT}`}
        >
          {name.split(" ").map((word) => (
            <span key={word} className="block text-center">
              {word}
            </span>
          ))}
        </span>
        <span
          className={`mt-8 block px-2 text-2xl font-semibold text-white sm:text-4xl ${faction === "overwatch" ? "bg-[#0b1118]" : ""}`}
        >
          {owner}
        </span>
      </span>
    </button>
  );
}
