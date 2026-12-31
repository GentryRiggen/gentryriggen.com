import type { ReactNode } from "react";
import type { KidBoat } from "@/lib/quiz/boat/view";
import type { SkillId } from "@/lib/quiz/types";
import Dunno, { type Pose } from "../Dunno";
import { Box, DASHES, Deck, Funnel, Mast, NextTag, Press, Room } from "./parts";
import { FELT } from "../ink/Drawing";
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

/** Everything they have taught Dunno, as the boat they built out of it. */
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

function WideHull({ isNew, best, mast }: HullProps) {
  return (
    <>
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
      <Funnel x={592} y={208} w={64} h={104} isNew={isNew} />
      <Deck x={198} y={166} w={328} h={150} felt="world" isNew={isNew} />
      <Deck x={112} y={320} w={860} h={156} felt="story" isNew={isNew} />
      <Hull
        d="M44 478 H1092 C1080 546 1040 624 978 676 H142 C88 640 54 560 44 478 Z"
        isNew={isNew}
      />
      {!isNew && (
        <Box x={36} y={472} w={1064} h={13} corner={7} fill={FELT.number} />
      )}
    </>
  );
}

function TallHull({ isNew, best, mast }: HullProps) {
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
      <Deck x={18} y={102} w={243} h={116} felt="world" isNew={isNew} />
      <Deck x={16} y={218} w={358} h={218} felt="story" isNew={isNew} />
      <Hull
        d="M3 436 H387 C388 516 378 602 350 674 H44 C16 616 3 530 3 436 Z"
        isNew={isNew}
      />
      {!isNew && (
        <Box x={0} y={430} w={390} h={13} corner={7} fill={FELT.number} />
      )}
    </>
  );
}

function Hull({ d, isNew }: { d: string; isNew: boolean }) {
  return isNew ? (
    <path {...DASHES} d={d} />
  ) : (
    <path d={d} className="fill-dunno-body" />
  );
}
