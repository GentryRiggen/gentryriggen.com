import type { ReactNode } from "react";
import type { KidBoat } from "@/lib/quiz/boat/view";
import type { SkillId } from "@/lib/quiz/types";
import Dunno, { type Pose } from "../Dunno";
import {
  DeckEdge,
  DOTS,
  Funnel,
  LINE,
  Mast,
  NextTag,
  Press,
  Room,
} from "./parts";
import {
  ALL_ROOMS,
  NUMBER_DECK,
  STORY_DECK,
  WORLD_DECK,
  type RoomInfo,
} from "./rooms";
import { isNewBoat, lookOf } from "./words";

interface Place {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Side by side along each deck, or three to a row. */
const WIDE: Record<string, (place: number) => Place> = {
  world: (i) => ({ x: 214 + i * 154, y: 186, w: 142, h: 124 }),
  story: (i) => ({ x: 126 + i * 141, y: 338, w: 131, h: 128 }),
  number: (i) => ({ x: 114 + i * 146, y: 496, w: 136, h: 130 }),
};
const TALL: Record<string, (place: number) => Place> = {
  world: (i) => ({ x: 26 + i * 116, y: 112, w: 106, h: 94 }),
  story: (i) => ({
    x: 26 + (i % 3) * 116,
    y: 229 + Math.floor(i / 3) * 104,
    w: 106,
    h: 94,
  }),
  number: (i) => ({
    x: 26 + (i % 3) * 116,
    y: 451 + Math.floor(i / 3) * 104,
    w: 106,
    h: 94,
  }),
};

function placesOf(isWide: boolean): Map<SkillId, Place> {
  const at = isWide ? WIDE : TALL;
  return new Map(
    [WORLD_DECK, STORY_DECK, NUMBER_DECK].flatMap((deck) =>
      deck.map(({ id, felt }, i): [SkillId, Place] => [id, at[felt](i)])
    )
  );
}

interface BoatProps {
  boat: KidBoat;
  /** Every deck in one row: on its side. Else three rooms to a row. */
  isWide: boolean;
  /** Their highest climb. 0: none that this iPad knows of. */
  best?: number;
  pose?: Pose;
  onRoom?: (id: SkillId) => void;
  onMast?: () => void;
  /** For the grown-up: the level of each room. */
  chips?: Partial<Record<SkillId, string>>;
  label?: string;
  className?: string;
}

/** Everything he has been taught, as the boat they built out of it. */
export default function Boat({
  boat,
  isWide,
  best = 0,
  pose = "idle",
  onRoom,
  onMast,
  chips,
  label = "My boat",
  className = "",
}: BoatProps) {
  const isNew = isNewBoat(boat);
  const places = placesOf(isWide);
  const draw = (info: RoomInfo): ReactNode => {
    const room = boat.rooms[info.id];
    const at = places.get(info.id)!;
    const isNext = !chips && boat.next === info.id;
    return (
      <Press
        key={info.id}
        label={`${info.name}. ${lookOf(room, isNext)}${
          chips?.[info.id] ? `, level ${chips[info.id]}` : ""
        }`}
        ring={{ x: at.x - 6, y: at.y - 6, w: at.w + 12, h: at.h + 12 }}
        onPress={onRoom && (() => onRoom(info.id))}
      >
        <Room
          info={info}
          room={room}
          {...at}
          name={isWide ? 17 : 15}
          isNext={isNext}
          chip={chips?.[info.id]}
        />
        {isNext && <NextTag x={at.x - 12} y={at.y - 21} />}
      </Press>
    );
  };
  // The next one last, so that its frame is on top of the others.
  const rooms = ALL_ROOMS.slice().sort(
    (a, b) => Number(a.id === boat.next) - Number(b.id === boat.next)
  );
  const shared = {
    isNew,
    best,
    mast: (mast: ReactNode, ring: Place) =>
      best > 0 ? (
        <Press
          label={`Your highest climb: ${best}`}
          ring={ring}
          onPress={onMast}
        >
          {mast}
        </Press>
      ) : (
        mast
      ),
  };
  return (
    <svg
      viewBox={isWide ? "0 44 1133 636" : "0 20 390 658"}
      // A group of things to press, and not one picture.
      role="group"
      aria-label={label}
      className={`block overflow-visible ${className}`}
    >
      {isWide ? <WideHull {...shared} /> : <TallHull {...shared} />}
      <svg
        {...(isWide
          ? { x: 712, y: 178, width: 126, height: 140 }
          : { x: 270, y: 124, width: 78, height: 87 })}
        className="pointer-events-none overflow-visible"
      >
        <Dunno pose={pose} />
      </svg>
      {rooms.map(draw)}
    </svg>
  );
}

interface HullProps {
  isNew: boolean;
  best: number;
  mast: (mast: ReactNode, ring: Place) => ReactNode;
}

const wall = (isNew: boolean, fill: string) =>
  ({
    className: `${isNew ? "fill-none" : fill} stroke-dunno-line`,
    strokeWidth: 5,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeDasharray: isNew ? DOTS : undefined,
  }) as const;

function WideHull({ isNew, best, mast }: HullProps) {
  const deck = wall(isNew, "fill-dunno-page");
  const hull = wall(isNew, "fill-dunno-body");
  return (
    <>
      {!isNew && (
        <path
          {...LINE}
          strokeWidth="2.6"
          d="M905 78 C960 170 1010 270 1050 440 M900 78 C880 120 860 160 842 200"
        />
      )}
      {mast(
        <Mast
          x={905}
          top={62}
          bottom={318}
          side={1}
          best={best}
          isNew={isNew}
        />,
        { x: 872, y: 52, w: 106, h: 262 }
      )}
      <Funnel x={592} y={208} w={64} h={110} isNew={isNew} />
      <path
        {...deck}
        d="M196 318 L200 172 C300 166 420 168 524 172 L528 318 Z"
      />
      <DeckEdge
        felt="world"
        isNew={isNew}
        d="M182 178 C300 166 430 166 542 176 L542 160 C430 150 300 150 184 160 Z"
      />
      <path {...deck} d="M112 476 L116 322 L960 322 L972 476 Z" />
      <DeckEdge
        felt="story"
        isNew={isNew}
        d="M96 330 C400 320 700 322 984 330 L982 312 C700 304 400 304 98 312 Z"
      />
      <path
        {...hull}
        d="M44 478 C300 470 760 476 1092 464 C1078 530 1040 606 978 676 C700 684 400 684 142 676 C82 640 54 560 44 478 Z"
      />
      <DeckEdge
        felt="number"
        isNew={isNew}
        d="M44 478 C300 470 760 476 1092 464 L1088 482 C760 494 300 488 47 496 Z"
      />
      {!isNew && (
        <circle
          cx="1032"
          cy="528"
          r="14"
          className="fill-dunno-page stroke-dunno-line"
          strokeWidth="4"
        />
      )}
    </>
  );
}

function TallHull({ isNew, best, mast }: HullProps) {
  const deck = wall(isNew, "fill-dunno-page");
  const hull = wall(isNew, "fill-dunno-body");
  return (
    <>
      {mast(
        <Mast
          x={366}
          top={26}
          bottom={218}
          side={-1}
          best={best}
          isNew={isNew}
        />,
        { x: 298, y: 20, w: 88, h: 196 }
      )}
      <path {...deck} d="M17 218 L18 102 L260 102 L262 218 Z" />
      <DeckEdge
        felt="world"
        isNew={isNew}
        d="M9 107 C90 100 190 100 270 107 L270 94 C190 88 90 88 9 94 Z"
      />
      <path {...deck} d="M15 440 L16 218 L374 218 L375 440 Z" />
      <DeckEdge
        felt="story"
        isNew={isNew}
        d="M7 224 C120 217 270 217 383 224 L383 210 C270 204 120 204 7 210 Z"
      />
      <path
        {...hull}
        d="M3 434 C130 428 260 432 387 426 C388 510 378 600 350 672 C250 680 140 680 44 672 C16 616 3 530 3 434 Z"
      />
      <DeckEdge
        felt="number"
        isNew={isNew}
        d="M3 434 C130 428 260 432 387 426 L387 440 C260 446 130 442 4 448 Z"
      />
    </>
  );
}
