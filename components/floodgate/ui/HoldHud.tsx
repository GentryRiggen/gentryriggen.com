import type { Hold } from "@/lib/floodgate/types";
import { DISPLAY, enamel, FOCUS, Plate, Rim } from "./kit";
import { DamIcon } from "./placeIcons";

/** What the beat sees of a game of Hold it!, rounded for the picture. */
export interface HoldView {
  readonly stage: Hold["stage"];
  /** What is left of the first bucketful, in twentieths; over 1 if gathered. */
  readonly earth: number;
  readonly flood: number;
  readonly held: number;
  /** How much of this flood is still to come, in twentieths. */
  readonly left: number;
  /** Seconds until the next one comes by itself; 0 before the first. */
  readonly soon: number;
}

/** Marks before they become a number. */
const MOST_MARKS = 8;

/** Floods held, one mark each, and a brass one where the best is. */
export function HeldMarks({ held, best }: { held: number; best: number }) {
  const n = Math.max(3, held + 1, best);
  return (
    <Plate className="flex h-13 items-center gap-2 !rounded-full px-4 sm:h-14">
      <span
        role="img"
        aria-label={`${held} held. Your best is ${best}.`}
        data-testid="held"
        data-held={held}
        className="flex items-center gap-1.5"
      >
        {n <= MOST_MARKS ? (
          Array.from({ length: n }, (_, i) => (
            <span
              key={i}
              className={`block h-7 w-3 rounded-[3px] border-2 sm:w-3.5 ${i < held ? "bg-[#4fb4ea]" : "bg-[#071a3d]"} ${i + 1 === best ? "border-[#ffd36b] shadow-[0_0_0_2px_#ffd36b]" : "border-[#f8f4e7]/60"}`}
            />
          ))
        ) : (
          <span className={`${DISPLAY} text-3xl leading-none`}>
            {held}
            <span className="ml-3 text-[#ffd36b]">best {best}</span>
          </span>
        )}
      </span>
    </Plate>
  );
}

/** The bucket of earth: what is in it is what you may build with. */
export function EarthGauge({ earth }: { earth: number }) {
  const top = 44 - Math.min(1, earth) * 32;
  return (
    <Plate className="px-2.5 pt-2.5 pb-2 text-center">
      <span
        role="meter"
        aria-label="Earth left"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(Math.min(1, earth) * 100)}
        data-testid="earth"
        className="block"
      >
        <svg
          viewBox="0 0 48 50"
          className="size-16 sm:size-22 short:size-16"
          aria-hidden="true"
        >
          <defs>
            <clipPath id="fg-bucket">
              <path d="M5 12h38l-5 33H10z" />
            </clipPath>
          </defs>
          <path
            d="M7 12C9-1 39-1 41 12"
            fill="none"
            stroke="#ffd36b"
            strokeWidth="3"
          />
          <g clipPath="url(#fg-bucket)">
            <path d="M0 8h48v42H0z" fill="#071a3d" />
            {earth > 0 && (
              <path
                d={`M0 ${top + 2}q8-6 16-2t16-1 16 1V50H0z`}
                fill={earth < 0.2 ? "#d9583a" : "#b7793f"}
              />
            )}
          </g>
          <path
            d="M5 12h38l-5 33H10z"
            fill="none"
            stroke="#f8f4e7"
            strokeWidth="3.500"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </Plate>
  );
}

interface NextFloodProps {
  hold: HoldView;
  onCome: () => void;
}

/** Where the lever stands in the other mode: ask for the next one, or watch. */
export function NextFlood({ hold, onCome }: NextFloodProps) {
  if (hold.stage === "flood") {
    return (
      <div
        role="status"
        data-testid="flood-now"
        className={`relative w-44 overflow-hidden rounded-[10px] sm:w-56 short:w-36 ${enamel("blue")}`}
      >
        <svg
          viewBox="0 0 100 60"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
          aria-hidden="true"
        >
          <path
            d={`M0 ${60 - hold.left * 58}q12-7 25 0t25 0 25 0 25 0V60H0z`}
            fill="#4fb4ea"
          />
        </svg>
        <Rim />
        <span
          className={`${DISPLAY} relative block py-4 text-center text-4xl leading-none [text-shadow:0_2px_3px_rgba(7,26,61,.7)] sm:py-6 sm:text-5xl short:py-3 short:text-3xl`}
        >
          Flood {hold.flood}
        </span>
      </div>
    );
  }
  return (
    <button
      type="button"
      data-testid="let-it-come"
      onClick={onCome}
      className={`pointer-events-auto relative flex touch-manipulation items-center gap-3 rounded-[10px] px-4 py-3 text-left transition-transform duration-75 active:translate-y-0.5 active:brightness-90 sm:px-6 sm:py-5 short:py-2.5 ${enamel("red")} ${FOCUS}`}
    >
      <Rim />
      <DamIcon className="size-12 sm:size-16 short:hidden" />
      <span className={DISPLAY}>
        <span className="block text-3xl leading-[0.95] sm:text-5xl short:text-[1.7rem]">
          Let it come!
        </span>
        <span className="block pt-1 text-xl leading-none text-[#ffe2a0] sm:text-2xl short:text-lg">
          {hold.soon > 0
            ? `Next one in ${hold.soon}`
            : `Flood ${hold.held + 1}`}
        </span>
      </span>
    </button>
  );
}
