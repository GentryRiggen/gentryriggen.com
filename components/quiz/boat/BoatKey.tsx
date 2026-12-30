import type { KidBoat, KidRoom } from "@/lib/quiz/boat/view";
import { DISPLAY, READING, SLAB } from "../look";
import BoatCard from "./BoatCard";
import { Room } from "./parts";
import { roomInfo } from "./rooms";
import { LOOKS, type Look } from "./words";

const EMPTY: KidRoom = { ink: "none", isTold: false, more: 0 };
const SHOWN: Record<Look, KidRoom> = {
  none: EMPTY,
  line: { ...EMPTY, ink: "line" },
  full: { ...EMPTY, ink: "full" },
  told: { ...EMPTY, ink: "full", isTold: true },
  more: { ...EMPTY, ink: "full", more: 1 },
  nap: { ...EMPTY, ink: "full", isResting: true },
};
const MEANING: Record<Look, string> = {
  none: "I haven’t asked you about it.",
  line: "You’ve made a start.",
  full: "You were right on two different days.",
  told: "I got in a muddle, and you put me right.",
  more: "You got some that are for bigger kids.",
  nap: "It sleeps while the others catch up. You can wake it up.",
};

/** What there is to explain. Harder ones and naps only once there are some. */
export function looksOf({ rooms }: KidBoat): Look[] {
  const all = Object.values(rooms);
  return [
    "none",
    "line",
    "full",
    "told",
    ...(all.some(({ more }) => more > 0) ? ["more" as const] : []),
    ...(all.some(({ isResting }) => isResting) ? ["nap" as const] : []),
  ];
}

export const keyAloud = (boat: KidBoat) =>
  looksOf(boat)
    .map((look) => `${LOOKS[look]}. ${MEANING[look]}`)
    .join(" ");

function Sample({ look, className }: { look: Look; className: string }) {
  return (
    <svg
      viewBox="-3 -18 66 82"
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${className}`}
    >
      <Room
        info={roomInfo("time-money")}
        room={SHOWN[look]}
        w={60}
        h={62}
        name={0}
      />
    </svg>
  );
}

/** There isn't room for more of them there. */
const STRIP: Look[] = ["none", "line", "full", "told"];

/** On an iPad on its side it lies along the water, and opens when pressed. */
export function KeyStrip({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="What do the rooms mean?"
      className={`${SLAB} mr-auto flex min-h-18 items-center gap-4 text-left text-dunno-line`}
    >
      {STRIP.map((look) => (
        <span key={look} className="flex items-center gap-2">
          <Sample look={look} className="w-10" />
          <span
            className={`${READING} max-w-24 text-[1.05rem] leading-tight font-bold`}
          >
            {LOOKS[look]}
          </span>
        </span>
      ))}
    </button>
  );
}

export default function BoatKey({
  boat,
  onHear,
  onClose,
}: {
  boat: KidBoat;
  onHear: () => void;
  onClose: () => void;
}) {
  return (
    <BoatCard title="The rooms" onHear={onHear} onClose={onClose}>
      <ul className="mt-5 grid gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-7">
        {looksOf(boat).map((look) => (
          <li key={look} className="flex items-center gap-4 sm:gap-5">
            <Sample look={look} className="w-15 sm:w-20" />
            <span>
              <span
                className={`${DISPLAY} block text-xl leading-tight font-extrabold sm:text-2xl`}
              >
                {LOOKS[look]}
              </span>
              <span
                className={`${READING} block text-base leading-snug sm:text-xl`}
              >
                {MEANING[look]}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </BoatCard>
  );
}
