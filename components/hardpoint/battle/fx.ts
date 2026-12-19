import type {
  Card,
  FactionId,
  Side,
  UnitId,
} from "@/lib/hardpoint/battle/types";
import { RULES } from "@/lib/hardpoint/battle/cards";
import type { Weight } from "./impact/looks";
import type { WreckId } from "./impact/wrecks";
import type { PlaceKey } from "./targeting";

/** A short-lived visual effect on one board place. */
export type Fx =
  | { id: number; kind: "hit"; place: PlaceKey; amount: number; weight: Weight }
  | { id: number; kind: "reveal"; place: PlaceKey }
  /** Fade (the Quiet, 0.14.0): a face-up card turned face-down again. */
  | { id: number; kind: "fade"; place: PlaceKey }
  /** Wrecked: how it comes apart, and which way the shot went (0.56.0). */
  | {
      id: number;
      kind: "destroy";
      place: PlaceKey;
      unit: UnitId;
      how: WreckId;
      angle: number;
    }
  | { id: number; kind: "deploy"; place: PlaceKey }
  | { id: number; kind: "fire"; place: PlaceKey }
  /** A Spotter (or a Scout's ping) looking over this slot. */
  | { id: number; kind: "scan"; place: PlaceKey }
  /** A mech with Legs arrived here, sliding in from the slot beside it. */
  | { id: number; kind: "move"; place: PlaceKey; from: SlideFrom }
  /** Orders (0.9.0): a Barrage shell landing, an EMP's burst, an Overcharge. */
  | { id: number; kind: "shell"; place: PlaceKey }
  | { id: number; kind: "emp"; place: PlaceKey }
  | { id: number; kind: "charge"; place: PlaceKey }
  /** A Field Repair's mended hull, floating up in green. */
  | { id: number; kind: "heal"; place: PlaceKey; amount: number };

/** An order just played, shown face-up for a moment for both sides to read. */
export interface PlayedCard {
  id: number;
  card: Card;
  side: Side;
}

/** How long a played order stays up. */
export const PLAYED_MS = 1300;

/** Where, on screen, a moved card slides in from. */
export type SlideFrom = "left" | "right" | "above" | "below";

/**
 * What drew a line: a mech's shot, a return shot, a Walker gun, a Drone
 * Bay's swarm or a look down a lane.
 */
export type FxLineKind = "attack" | "returnFire" | "gun" | "drones" | "scan";

/** An attack line across the board, in frame pixels. */
export interface FxLine {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isEnemy: boolean;
  kind: FxLineKind;
  /** A word or two at the line's middle ("Walker gun", "ANY LANE"). */
  label: string | null;
}

export interface Banner {
  id: number;
  text: string;
  tone: "player" | "enemy" | "warn";
  /** An Overdrive became ready: longer words, said at any speed (0.30.0). */
  isOverdrive?: boolean;
  /** A smaller second line: where to tap (your Overdrive, 0.65.4). */
  sub?: string;
  /** Said once a battle, so it shows at any speed (0.80.1). */
  isOnce?: boolean;
}

/**
 * A turn starting. Their first turn, when they got the second side's
 * catch-up (`RULES.secondSidePower`, and a card more to open with), says so
 * (0.80.1): an edge is always shown, never hidden, and it is a rule, not
 * the computer cheating.
 */
export function turnBanner(
  id: number,
  side: Side,
  round: number,
  power: number
): Banner {
  if (side === "player") return { id, text: "Your turn", tone: side };
  const isCatchUp = round === 1 && power > RULES.startPower;
  return isCatchUp
    ? {
        id,
        text: "Enemy turn",
        sub: `Going second: +${RULES.secondSideExtra} card, +${RULES.secondSidePower} power`,
        tone: side,
        isOnce: true,
      }
    : { id, text: "Enemy turn", tone: side };
}

/**
 * An Overdrive just became ready (said once a battle per side). Yours says
 * where its button is; theirs names the move.
 */
export function overdriveReadyBanner(
  id: number,
  side: Side,
  name: string
): Banner {
  return side === "player"
    ? {
        id,
        text: "Your Overdrive is ready",
        sub: "Tap Overdrive by End turn",
        tone: side,
        isOverdrive: true,
      }
    : { id, text: `Their ${name} is ready`, tone: side, isOverdrive: true };
}

/** An Overdrive going off (0.30.0). */
export interface Moment {
  id: number;
  side: Side;
  faction: FactionId;
}

/** A chain's link, named where it paid off (0.26.0). */
export interface LinkBurst {
  id: number;
  x: number;
  y: number;
  name: string;
  count: number;
  /** The board's width then, to keep the words on it. */
  width: number;
}

export const LINK_MS = 1150;

/** How long effects stay mounted. */
export const FX_MS = 950;

/** Lines stay a little longer so a shot can be followed to its shooter. */
export const LINE_MS = 1250;
