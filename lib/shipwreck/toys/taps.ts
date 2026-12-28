/**
 * Tapping a toy in the sea (1.90): what it does and what it sounds like.
 * Pure rules here; `scene/toys/toyPlay.ts` moves it, `audio/toyVoices.ts`
 * is the sounds. Outside the playback store: a tap is no part of a run.
 */
export type TapKind =
  | "brick"
  | "square"
  | "octopus"
  | "dragon"
  | "flower"
  | "flipper"
  | "raft"
  | "duck"
  | "giant";

/** A tap: a press this short that moved no further; else it is a drag. */
export const TAP_MOVE_PX = 10;
const TAP_MS = 350;
export function isTap(movedPx: number, ms: number): boolean {
  return movedPx <= TAP_MOVE_PX && ms <= TAP_MS;
}

/** Each kind has this many turns, dealt round so none comes twice running. */
export const TURNS = 3;
export type Turn = 0 | 1 | 2;

/** How long each kind's turn lasts, s (wall clock: a paused storm too). */
export const TAP_S: Record<TapKind, number> = {
  brick: 1.3,
  square: 1.3,
  octopus: 2.1,
  dragon: 2,
  flower: 1.8,
  flipper: 1.5,
  raft: 1.7,
  duck: 1.6,
  giant: 3.2,
};

/** A dealer: every turn of a kind once, in a new order each round, and
 *  never the last one again first. */
export function createTurns(random: () => number = Math.random) {
  const left = new Map<TapKind, Turn[]>();
  const last = new Map<TapKind, Turn>();
  return (kind: TapKind): Turn => {
    let bag = left.get(kind);
    if (!bag || bag.length === 0) {
      bag = [0, 1, 2];
      for (let i = bag.length - 1; i > 0; i -= 1) {
        const j = Math.min(i, Math.floor(random() * (i + 1)));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      // (Dealt from the end.)
      if (bag[bag.length - 1] === last.get(kind)) bag.reverse();
      left.set(kind, bag);
    }
    const turn = bag.pop()!;
    last.set(kind, turn);
    return turn;
  };
}

type Listener = (kind: TapKind, turn: Turn) => void;
const listeners = new Set<Listener>();

export function onToyTap(l: Listener): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function toyTapped(kind: TapKind, turn: Turn): void {
  for (const l of listeners) l(kind, turn);
}

/**
 * The giant rubber duck (pretend, and the note says so): out with "Ducks
 * too!", drifting past her port side from ahead to astern, then round
 * again. A pure function of the shown time.
 */
export const GIANT = {
  /** Against the little ducks' own shape: about 28 m long, a house high. */
  scale: 4.8,
  /** Port of her middle, m (three z is minus this). */
  offM: 100,
  fromX: 215,
  toX: -235,
  lapS: 100,
  /** It pops up out of the sea at the start and ducks under at the end. */
  popS: 3,
} as const;

/** Where it is `u` s after the toys came out, or null (not out yet). */
export function giantAt(u: number): { x: number; sinkM: number } | null {
  if (u < 0) return null;
  // Already on its way when the player lets the ducks out.
  const s = (u + 4) % GIANT.lapS;
  const k = s / GIANT.lapS;
  const near = Math.min(s, GIANT.lapS - s) / GIANT.popS;
  const up = Math.min(1, near);
  return {
    x: GIANT.fromX + (GIANT.toX - GIANT.fromX) * k,
    sinkM: 34 * (1 - up * up * (3 - 2 * up)),
  };
}
