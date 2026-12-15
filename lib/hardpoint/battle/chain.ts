import { isFront, laneOf } from "./cards";
import type {
  Action,
  BattleEvent,
  BattleState,
  Lane,
  Side,
  SlotIndex,
} from "./types";

/**
 * Chains (0.26.0): the game noticing a well-ordered turn. A link is an
 * action whose result needed an earlier one of the same side: spot then
 * strike, break the guard then hit what stood behind it, plant a mech and
 * fire it rounds later. Looks and sound only: a link never changes the
 * battle, and it is only ever named after the fact.
 */
export type LinkId =
  | "ambush"
  | "redline"
  | "shutdown"
  | "charged"
  | "breach"
  | "opening"
  | "spotted"
  | "softened";

export const LINK_NAMES: Record<LinkId, string> = {
  ambush: "Ambush",
  redline: "Redline",
  shutdown: "Shutdown",
  charged: "Overcharged",
  breach: "Breach",
  opening: "Opening",
  spotted: "Spotted",
  softened: "Finished off",
};

export interface Link {
  id: LinkId;
  /** How many links this turn has, this one included. */
  count: number;
  /** Where it paid off. */
  at: { side: Side; slot: SlotIndex | "walker" };
}

export interface ChainState {
  side: Side;
  /** Links so far this turn. */
  count: number;
  /** The turn's longest chain of the battle, and the link that made it. */
  best: { count: number; id: LinkId } | null;
  /** Enemy mechs this side's looks turned face-up this turn. */
  spotted: readonly number[];
  /** Enemy mechs this side damaged this turn, and what did it last. */
  damaged: Readonly<Record<number, string>>;
  /** Lanes where this side destroyed a front mech this turn. */
  opened: readonly Lane[];
  /** Lanes where this side destroyed anything this turn. */
  broken: readonly Lane[];
  /** Own mechs waiting face-down, and the turn they were planted. */
  planted: Readonly<Record<number, number>>;
  /** Own mechs that fired this turn before Redline let them fire again. */
  refired: readonly number[];
}

export function newChain(side: Side): ChainState {
  return {
    side,
    count: 0,
    best: null,
    spotted: [],
    damaged: {},
    opened: [],
    broken: [],
    planted: {},
    refired: [],
  };
}

/** What does the damage: one mech, the gun, or one played card. */
function sourceOf(action: Action, before: BattleState, side: Side): string {
  if (action.type === "attack") {
    return `mech-${before.sides[side].board[action.from]?.uid ?? "?"}`;
  }
  return action.type === "order" ? `card-${action.card}` : action.type;
}

/**
 * Reads one action of `chain.side`'s turn. `before` is the battle it was
 * played in. Returns the chain after it and the link it made, if any (the
 * strongest one: an action is one link at most).
 */
export function readAction(
  chain: ChainState,
  before: BattleState,
  action: Action,
  events: readonly BattleEvent[]
): { chain: ChainState; link: Link | null } {
  const { side } = chain;
  if (before.active !== side) return { chain, link: null };
  if (action.type === "end") {
    // The turn is over; only what was planted carries on.
    return {
      chain: {
        ...newChain(side),
        best: chain.best,
        planted: chain.planted,
      },
      link: null,
    };
  }
  const foe: Side = side === "player" ? "enemy" : "player";
  const me = before.sides[side];
  const them = before.sides[foe];
  const turn = me.turnsTaken;
  const source = sourceOf(action, before, side);

  const hits = events.filter(
    (e): e is Extract<BattleEvent, { type: "hit" }> =>
      e.type === "hit" && e.side === foe && e.damage > 0
  );
  const wrecks = events.filter(
    (e): e is Extract<BattleEvent, { type: "destroy" }> =>
      e.type === "destroy" && e.side === foe
  );
  const walkerHit = events.some(
    (e) => e.type === "walkerHit" && e.side === foe
  );
  const uidAt = (slot: SlotIndex) => them.board[slot]?.uid ?? -1;
  const isWrecked = (slot: SlotIndex) => wrecks.some((w) => w.slot === slot);

  const found: Partial<Record<LinkId, Link["at"]>> = {};
  const note = (id: LinkId, slot: SlotIndex | "walker") => {
    found[id] ??= { side: foe, slot };
  };

  for (const hit of hits) {
    const uid = uidAt(hit.slot);
    const lane = laneOf(hit.slot);
    if (chain.spotted.includes(uid)) note("spotted", hit.slot);
    if (!isFront(hit.slot) && chain.opened.includes(lane)) {
      note("opening", hit.slot);
    }
    const hurtBy = chain.damaged[uid];
    if (isWrecked(hit.slot) && hurtBy !== undefined && hurtBy !== source) {
      note("softened", hit.slot);
    }
  }

  if (action.type === "attack") {
    const shooter = me.board[action.from];
    const target = action.target.kind === "mech" ? action.target.slot : null;
    const landed = walkerHit || hits.length > 0;
    if (shooter && landed) {
      const at = target ?? "walker";
      const isKill = target !== null && isWrecked(target);
      if (
        !shooter.revealed &&
        (chain.planted[shooter.uid] ?? turn) < turn &&
        (isKill || walkerHit)
      ) {
        note("ambush", at);
      }
      if (chain.refired.includes(shooter.uid) && (isKill || walkerHit)) {
        note("redline", at);
      }
      if (shooter.boost > 0 && (isKill || walkerHit)) note("charged", at);
      if (target !== null && them.board[target]?.jammed) {
        note("shutdown", target);
      }
      if (walkerHit && chain.broken.includes(laneOf(action.from))) {
        note("breach", "walker");
      }
    }
  }

  // Hammerfall through a lane that was opened for it.
  if (
    action.type === "overdrive" &&
    action.lane !== undefined &&
    walkerHit &&
    chain.broken.includes(action.lane)
  ) {
    note("breach", "walker");
  }

  const order: readonly LinkId[] = [
    "ambush",
    "redline",
    "shutdown",
    "charged",
    "breach",
    "opening",
    "spotted",
    "softened",
  ];
  const id = order.find((o) => found[o]);
  const count = id ? chain.count + 1 : chain.count;

  const spotted = [...chain.spotted];
  if (action.type !== "attack" && action.type !== "gun") {
    for (const e of events) {
      if (e.type === "reveal" && e.side === foe) spotted.push(uidAt(e.slot));
    }
  }
  const damaged = { ...chain.damaged };
  for (const hit of hits) damaged[uidAt(hit.slot)] = source;
  const planted = { ...chain.planted };
  for (const e of events) {
    if (e.type === "deploy" && e.side === side) planted[e.uid] = turn;
    // Lights Out hides a mech as well as a fresh one: it may ambush again.
    if (e.type === "vanish" && e.side === side) planted[e.uid] = turn;
  }
  const refired = [...chain.refired];
  for (const e of events) {
    const mech =
      e.type === "rearm" && e.side === side ? me.board[e.slot] : null;
    if (mech?.hasAttacked) refired.push(mech.uid);
  }
  // Only a first shot is an ambush.
  if (action.type === "attack") {
    const uid = me.board[action.from]?.uid;
    if (uid !== undefined) delete planted[uid];
  }
  return {
    chain: {
      side,
      count,
      best: id && count > (chain.best?.count ?? 0) ? { count, id } : chain.best,
      spotted,
      damaged,
      opened: [
        ...chain.opened,
        ...wrecks.filter((w) => isFront(w.slot)).map((w) => laneOf(w.slot)),
      ],
      broken: [...chain.broken, ...wrecks.map((w) => laneOf(w.slot))],
      planted,
      refired,
    },
    link: id ? { id, count, at: found[id]! } : null,
  };
}
