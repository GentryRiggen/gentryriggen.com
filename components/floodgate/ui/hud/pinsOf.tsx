import type {
  Ask,
  Dare,
  Goal,
  Session,
  Spot,
  Thing,
  ThingId,
  ThingPut,
  ToyId,
  Valley,
  Wish,
} from "@/lib/floodgate/types";
import { FindIcon, GoalIcon, LineIcon, ToyIcon } from "./kit";
import type { Wet } from "./Mark";
import { goalName } from "./names";
import WantIcon from "./WantIcon";
import { needOf, WANTS, whoOf } from "./yearWords";
import type { WantView, YearsView } from "../views";
import { KINDS } from "@/lib/floodgate/things";
import type { Pin } from "./Pins";

/** How tall what stands there is, so the pin's foot is on top of it. */
const TALL: Record<Goal["drawn"], number> = {
  wheel: 6,
  fountain: 4,
  pond: 0.5,
  field: 1,
  oasis: 4,
  moat: 5,
  lamp: 10,
  steps: 1,
  rockpool: 0.5,
};

const pinOf = (goal: Goal): Pin => ({
  id: goal.id,
  x: goal.x,
  z: goal.z,
  up: TALL[goal.drawn],
  label: `${goalName(goal)}, thirsty`,
  look: "wake",
  of: goal.kind === "land" ? "lava" : "water",
  icon: <GoalIcon drawn={goal.drawn} />,
  part: (s) => {
    const now = s.goals.find((g) => g.goal.id === goal.id);
    // Short of full until it is really awake.
    return !now ? null : now.isDone ? 1 : Math.min(0.97, now.part);
  },
});

/** The thirsty places; or in a dare, only what it is about. */
export function pinsOf(s: Session): readonly Pin[] {
  if (s.dare) return darePins(s.valley, s.dare.dare);
  return s.mode === "play" ? s.valley.goals.map(pinOf) : [];
}

/** What an ask looks like: the same on its pin and in the sheet. */
export function WishIcon({
  wants,
  className,
}: {
  wants: Ask;
  className?: string;
}) {
  if (wants.kind === "toy")
    return <ToyIcon id={wants.toy} className={className} />;
  const is = {
    fill: "drop",
    ring: "ring",
    hill: "hill",
    dry: "house",
  } as const;
  return <LineIcon is={is[wants.kind]} className={className} />;
}

/** The one thing the town asks for now. */
export const wishPin = (wish: Wish): Pin => ({
  id: "wish",
  x: wish.wants.at.x,
  z: wish.wants.at.z,
  up: wish.wants.kind === "dry" ? 5 : 1,
  label: wish.ask,
  look: "wish",
  of: "water",
  icon: <WishIcon wants={wish.wants} />,
  part: (s) => {
    const now = s.town?.wish;
    return now?.wish.id === wish.id ? now.part : 1;
  },
});

/** What is wanted of the river. Met, its sign goes. */
const wantPin = ({ id, x, z }: WantView): Pin => ({
  id: `want-${id}`,
  x,
  z,
  up: id === "bridge" ? 1.6 : TALL[id],
  look: id === "bridge" ? "wish" : "wake",
  of: "water",
  label: WANTS[id].ask,
  icon: <WantIcon id={id} />,
  part: ({ years }) => {
    const now = years?.wants.find((want) => want.id === id);
    if (!years || !now) return null;
    // As it was the last time counts for nothing.
    if (years.stage === "build") return id === "bridge" ? null : 0;
    if (now.isMet) return 1;
    // Nothing fills for a bridge: it only has to stay.
    return id === "bridge" ? null : Math.min(0.97, now.part);
  },
  ...(id === "bridge" && {
    where: ({ years }: Session) =>
      years?.wants.find((want) => want.id === id) ?? null,
  }),
});

/**
 * The flood years: what has to stay dry and who wants water; or the places to
 * choose from, the chosen one in cream.
 */
export function yearPins(
  years: YearsView,
  chosen: number | null
): readonly Pin[] {
  const { stage, offers, homes, wants } = years;
  if (stage === "end") return [];
  if (stage === "grow")
    return (
      (offers ?? [])
        .map((offer, n): Pin => ({
          id: `place-${n}-${chosen === n}`,
          x: offer.x,
          z: offer.z,
          up: offer.want ? 1 : KINDS[offer.thing ?? "house"].h * 0.3,
          look: chosen === n ? "this" : "wish",
          of: "water",
          label: `${whoOf(offer)}. ${needOf(offer)}`,
          icon: <WantIcon id={offer.want} />,
          part: () => null,
        }))
        // Where they crowd, the first one shows: the chosen.
        .sort((a, b) => Number(b.look === "this") - Number(a.look === "this"))
    );
  const wet = homes.flatMap((home, n): Pin[] =>
    home.isWet || (stage === "build" && home.isNew)
      ? [
          {
            id: `home-${n}-${home.isWet}`,
            x: home.x,
            z: home.z,
            up: 3.4,
            look: "dry",
            of: "water",
            label: home.isWet ? "This one got wet" : "Keep this dry",
            icon: <LineIcon is="drop" />,
            part: () => null,
          },
        ]
      : []
  );
  return [...wet, ...wants.map(wantPin)];
}

/** What a dare is about, on the board and on its picture. */
export function darePins(valley: Valley, dare: Dare): readonly Pin[] {
  return [
    ...dare.wants.flatMap((_, i) => wanted(valley, dare, i)),
    ...spoiled(dare),
  ];
}

const isToy = (kind: ThingId): kind is ToyId =>
  ["duck", "bathtub", "rowboat", "piano"].includes(kind);

/** It drifts about, so its pin asks where it is. */
function follow(put: ThingPut): (s: Session) => Thing | null {
  let n = -1;
  return (s) => {
    let it = s.things.find((t) => t.n === n);
    if (!it) {
      // As the dare begins, or begins again, it is where it was put.
      const off = (t: Thing) => Math.hypot(t.x - put.x, t.z - put.z);
      it = s.things.find((t) => t.kind === put.kind && off(t) < 3);
      if (it) n = it.n;
    }
    return it && it.state !== "gone" ? it : null;
  };
}

/** Of a wide place, the side it will come to: the sea begins at the beach. */
function ashore(to: Spot, from: ThingPut): Pick<Spot, "x" | "z"> {
  const far = Math.hypot(from.x - to.x, from.z - to.z);
  const k = to.r < 10 ? 0 : (to.r * 0.7) / far;
  return { x: to.x + (from.x - to.x) * k, z: to.z + (from.z - to.z) * k };
}

function wanted(valley: Valley, dare: Dare, i: number): Pin[] {
  const want = dare.wants[i];
  const part = (now: Session) => now.dare?.parts[i] ?? 0;
  const at = (spot: Pick<Spot, "x" | "z">, up: number) => ({
    id: `want-${i}`,
    x: spot.x,
    z: spot.z,
    up,
    of: "water" as Wet,
    part,
  });
  const { mark } = dare;
  switch (want.kind) {
    case "goal": {
      const goal = valley.goals.find((g) => g.id === want.id);
      return goal ? [{ ...pinOf(goal), part }] : [];
    }
    case "fill": {
      const of = want.of ?? "water";
      return [
        {
          ...at(want.at, 1),
          of,
          look: "wake",
          label: "Fill this",
          icon: <LineIcon is={of === "lava" ? "flame" : "drop"} />,
          isWater: true,
        },
      ];
    }
    case "carry": {
      const put = dare.things?.find((t) => t.tag === want.tag);
      if (!put || !isToy(put.kind)) return [];
      const icon = <ToyIcon id={put.kind} />;
      const to = want.to === "edge" ? mark : ashore(want.to, put);
      return [
        {
          ...at(put, 3),
          id: `this-${i}`,
          look: "this",
          label: "This one",
          icon,
          where: follow(put),
          part: () => null,
        },
        ...(to
          ? [
              {
                ...at(to, 1),
                look: "here" as const,
                label: "Bring it here",
                icon: want.to === "edge" ? <LineIcon is="out" /> : icon,
              },
            ]
          : []),
      ];
    }
    case "burst":
      return mark
        ? [
            {
              ...at(mark, 1),
              look: "wake",
              label: "Break this",
              icon: <LineIcon is="dam" />,
            },
          ]
        : [];
    case "afloat":
      return mark
        ? [
            {
              ...at(mark, 5),
              look: "wake",
              label: "Wash these away",
              icon: <LineIcon is="outhouse" />,
            },
          ]
        : [];
    case "find":
      // Where it lies is the riddle: it hangs over the board, not on it.
      return [
        {
          ...at({ x: 0, z: 0 }, 0),
          isLoose: true,
          look: "wake",
          label: "Somebody sleeps here",
          icon: <FindIcon id={want.id} />,
        },
      ];
    case "waves":
      return [];
  }
}

/** What has to stay dry. If it is about waves, they are counted on its ring. */
function spoiled(dare: Dare): Pin[] {
  const waves = dare.wants.findIndex((w) => w.kind === "waves");
  return (dare.mustnt ?? []).flatMap((m, i): Pin[] =>
    m.kind === "wet"
      ? [
          {
            id: `dry-${i}`,
            x: m.at.x,
            z: m.at.z,
            up: 4,
            look: "dry",
            of: m.of ?? "water",
            label:
              m.of === "lava"
                ? `Keep the lava off the ${m.name}`
                : `Keep the ${m.name} dry`,
            icon: <LineIcon is={m.of === "lava" ? "flame" : "drop"} />,
            part: (s) => (waves < 0 ? null : (s.dare?.parts[waves] ?? 0)),
          },
        ]
      : []
  );
}
