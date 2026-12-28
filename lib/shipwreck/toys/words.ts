import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import type { WaveVariant } from "@/lib/shipwreck/sim/wave";
import { BOXES_LOST, TOYS_PER_BOX } from "./cargo";
import { rollPeaks, spillOf } from "./spill";

/**
 * The toy spill's words (the Tokio Express's afternoon, or another ship in
 * it): what is said as it happens, her end card and what really happened.
 * Facts and their sources are in `ships/tokio.ts`. Short, silly and true;
 * nobody is hurt.
 */

type Ship = Partial<Pick<ShipSpec, "id" | "name" | "story" | "cause">>;

/** Is this the toy spill's storm (hers, or another ship in it)? */
export function isToyStorm(ship: Ship): boolean {
  return ship.cause === "wave" && (ship.story ?? ship.id) === "tokio";
}

export const TOY_MOMENT_KINDS = [
  "toys-loose",
  "toys-burst",
  "toys-other-way",
  "toys-upright",
  "toys-count",
  "toys-kinds",
] as const;
export type ToyMomentKind = (typeof TOY_MOMENT_KINDS)[number];

export function isToyMoment(kind: string): kind is ToyMomentKind {
  return (TOY_MOMENT_KINDS as readonly string[]).includes(kind);
}

export interface ToyMoment {
  kind: ToyMomentKind;
  t: number;
  realT: number;
  /** Degrees of lean, for the rolls. */
  index?: number;
}

/** 4756940 → "4,756,940". */
export function toyNumber(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

const COUNT_AT_S = 40;
const KINDS_AT_S = 62;
const UPRIGHT_DEG = 12;

/**
 * Her toys' moments, from the run: the boxes breaking loose, one bursting
 * open, her roll back the other way, coming upright, how many, and what
 * kinds. Empty for a ship with no containers to spill, or when they held.
 */
export function toyMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "id"> & Partial<Pick<ShipSpec, "lashed">>
): ToyMoment[] {
  const spill = spillOf(track, ship);
  if (!track || !spill) return [];
  const out: ToyMoment[] = [];
  const at = (kind: ToyMomentKind, t: number, index?: number) => {
    const f = track.frames.find((x) => x.t >= t);
    if (f)
      out.push({
        kind,
        t: f.t,
        realT: f.realT,
        ...(index !== undefined ? { index } : {}),
      });
  };
  const peaks = rollPeaks(track, spill.t + 60);
  at("toys-loose", spill.t, Math.round(Math.abs(peaks?.first.listDeg ?? 0)));
  at("toys-burst", spill.burstT + 0.6);
  const back = peaks?.back;
  if (back && Math.abs(back.listDeg) >= 15 && back.t > spill.burstT + 3)
    at("toys-other-way", back.t - 1.5, Math.round(Math.abs(back.listDeg)));
  const sunk = track.events.some(
    (e) => e.kind === "bow-under" || e.kind === "capsized"
  );
  if (!sunk) {
    let last = spill.t;
    for (const f of track.frames)
      if (f.t < spill.t + 90 && Math.abs(f.listDeg) > UPRIGHT_DEG) last = f.t;
    at("toys-upright", Math.max(last, spill.t + 20));
    at("toys-count", spill.t + COUNT_AT_S);
    at("toys-kinds", spill.t + KINDS_AT_S);
  }
  return out;
}

/** The line for one of her toys' moments. */
export function toyMomentCaption(
  kind: ToyMomentKind,
  index: number | undefined
): string {
  switch (kind) {
    case "toys-loose":
      return `She leans ${index ?? 60}° over! SNAP go the chains. Look out below!`;
    case "toys-burst":
      return "One container bursts open. It's full of TOYS!";
    case "toys-other-way":
      return `Whoa! Now she rolls ${index ?? 40}° back the other way!`;
    case "toys-upright":
      return "Slowly, slowly, she rocks herself upright.";
    case "toys-count":
      return `${toyNumber(TOYS_PER_BOX)} toy pieces are out there now. That really happened!`;
    case "toys-kinds":
      return "Octopuses, dragons, flippers and flowers. All swimming to the beach!";
  }
}

/** The run-in: the storm, then the wave. */
export function toyRunIn(ship: Ship, share: number, wave: WaveVariant): string {
  const own = ship.id === "tokio";
  if (share < 1 / 3)
    return own
      ? "February 1997. The Tokio Express is sailing to New York. One of her containers is full of toys. Which one?"
      : `February 1997. The ${ship.name ?? "ship"} is out in the Atlantic, in the Tokio Express's place.`;
  if (share < 2 / 3)
    return "A winter storm is blowing off Land's End, the tip of England. The waves are as big as houses.";
  if (wave === "smaller") return "A big wave is coming at her right side!";
  if (wave === "ahead") return "A giant wave is coming straight at her bow!";
  if (wave === "lashed")
    return "A giant wave is coming! But this time the chains are extra strong.";
  return "A giant wave is coming at her right side. It's a once in 100 years wave!";
}

/** Her own words for a giant wave's caption, or null for the usual ones. */
export function toyWaveCaption(
  kind: string,
  ship: Ship & Partial<Pick<ShipSpec, "lashed">>,
  spilled: boolean
): string | null {
  if (kind === "steams-on")
    return spilled
      ? "The worst is over. She sails on, through a sea full of toys."
      : "The worst is over. She sails on through the storm.";
  if (kind === "sheltered")
    return ship.id === "tokio"
      ? spilled
        ? "She made it, and everybody aboard is fine. Bye-bye, toys!"
        : "She made it, with every container still aboard."
      : "She made it through the giant wave!";
  return null;
}

/** Her end card, however the wave went (she always sails on). */
export function toyEnd(
  track: SimTrack,
  ship: Pick<ShipSpec, "id"> & Partial<Pick<ShipSpec, "lashed">>,
  wave: WaveVariant
): { title: string; lines: string[] } {
  const peaks = rollPeaks(track);
  const lean = Math.round(Math.abs(peaks?.first.listDeg ?? 0));
  const back = Math.round(Math.abs(peaks?.back?.listDeg ?? 0));
  const real = `On the real day ${BOXES_LOST} containers fell off, and one held ${toyNumber(TOYS_PER_BOX)} toy pieces.`;
  if (spillOf(track, ship))
    return {
      title: "The toys got away!",
      lines: [
        `She rolled ${lean}° one way and ${back}° back. ${BOXES_LOST} containers went overboard, and one was full of toys: ${toyNumber(TOYS_PER_BOX)} pieces!`,
        "Her crew said 60° and 40°. Nobody measured the wave, so the game uses one that fits.",
        "Nobody was hurt, and she sailed on. People still find the toys on the beach today.",
      ],
    };
  if (ship.lashed)
    return {
      title: "Every container held!",
      lines: [
        `The same giant wave rolled her ${lean}° over, but the extra-strong chains held. Not one toy got out.`,
        real,
      ],
    };
  return {
    title: "The toys stayed aboard!",
    lines: [
      wave === "ahead"
        ? `The wave came at her bow, so she climbed up and over it, leaning only ${lean}°.`
        : `The smaller wave leaned her only ${lean}°, and every container stayed put.`,
      real,
    ],
  };
}

export const TOY_HISTORY =
  "What really happened: on 13 February 1997, about 20 miles off Land's End, a giant wave tipped the Tokio Express 60° one way, then 40° back. 62 containers fell off. One held 4,756,940 pieces of Lego, lots of them sea toys. They still wash up on beaches in Cornwall. Plastic doesn't belong in the sea, so beachcombers pick it up. You can too!";
