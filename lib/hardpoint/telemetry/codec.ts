/**
 * Battle telemetry's action codec (0.81.0): every move of a battle, both
 * sides, as one short string. A battle is its seed, its options and these
 * moves (the engine is pure), so the string is enough to play it again.
 *
 * One token a move, no separators; the first character says which:
 *
 *   E            end the turn
 *   D uu s       deploy card uid `uu` (two base-36 digits) to slot s (0-5)
 *   A f t        attack from slot f at t: a slot (0-5) or `w` the Walker
 *   G s          the Walker's gun at slot s
 *   M f t        step from slot f to slot t
 *   O uu t       order card `uu` at t: a slot, `w`, a lane `a`-`c`, `*` all
 *   V l          Overdrive, lane 0-2 or `-` for none
 *
 * ACTIONS_PATTERN is the whole grammar: firestore.rules checks a record's
 * `actions` against the same expression (rulesSync.test.ts keeps them
 * equal), so nothing else can ride in it. Pure.
 */

import type {
  Action,
  Lane,
  OrderTarget,
  SlotIndex,
  Target,
} from "../battle/types";

/** The longest `actions` a record may carry (about 4,000 moves). */
export const MAX_ACTIONS_CHARS = 12_000;

/** The whole grammar, anchored; firestore.rules has the same text. */
export const ACTIONS_PATTERN =
  "^(E|D[0-9a-z]{2}[0-5]|A[0-5][0-5w]|G[0-5]|M[0-5][0-5]|O[0-9a-z]{2}[0-5wabc*]|V[0-2-])*$";

const ACTIONS_RE = new RegExp(ACTIONS_PATTERN);

/** The biggest uid two base-36 digits hold. */
const MAX_UID = 36 * 36 - 1;

const LANE_CHARS = ["a", "b", "c"] as const;

function uid(n: number): string | null {
  if (!Number.isInteger(n) || n < 0 || n > MAX_UID) return null;
  return n.toString(36).padStart(2, "0");
}

function slot(n: number): string | null {
  return Number.isInteger(n) && n >= 0 && n <= 5 ? String(n) : null;
}

function target(t: Target): string | null {
  return t.kind === "walker" ? "w" : slot(t.slot);
}

function orderTarget(t: OrderTarget): string | null {
  switch (t.kind) {
    case "lane":
      return LANE_CHARS[t.lane] ?? null;
    case "all":
      return "*";
    default:
      return target(t);
  }
}

/** One move as its token, or null if it can't be written (never, in play). */
export function encodeAction(action: Action): string | null {
  const join = (...parts: (string | null)[]) =>
    parts.every((p) => p !== null) ? parts.join("") : null;
  switch (action.type) {
    case "end":
      return "E";
    case "deploy":
      return join("D", uid(action.card), slot(action.slot));
    case "attack":
      return join("A", slot(action.from), target(action.target));
    case "gun":
      return join("G", slot(action.slot));
    case "move":
      return join("M", slot(action.from), slot(action.to));
    case "order":
      return join("O", uid(action.card), orderTarget(action.target));
    case "overdrive":
      return action.lane === undefined
        ? "V-"
        : join("V", action.lane <= 2 ? slot(action.lane) : null);
  }
}

/** Every move, or null if any can't be written. */
export function encodeActions(actions: readonly Action[]): string | null {
  let out = "";
  for (const action of actions) {
    const token = encodeAction(action);
    if (token === null) return null;
    out += token;
  }
  return out;
}

/**
 * `acts` with one more move, or undefined when it can no longer be kept
 * whole (a move that can't be written, or past MAX_ACTIONS_CHARS): a
 * battle with a gap can't be played again, so it stops being recorded.
 */
export function withAction(
  acts: string | undefined,
  action: Action
): string | undefined {
  if (acts === undefined) return undefined;
  const token = encodeAction(action);
  if (token === null) return undefined;
  const next = acts + token;
  return next.length <= MAX_ACTIONS_CHARS ? next : undefined;
}

const asSlot = (c: string) => Number(c) as SlotIndex;

function decodeTarget(c: string): Target {
  return c === "w" ? { kind: "walker" } : { kind: "mech", slot: asSlot(c) };
}

function decodeOrderTarget(c: string): OrderTarget {
  if (c === "*") return { kind: "all" };
  const lane = (LANE_CHARS as readonly string[]).indexOf(c);
  return lane >= 0 ? { kind: "lane", lane: lane as Lane } : decodeTarget(c);
}

/**
 * The moves `text` holds, or null when it isn't one of ours (anything
 * outside the grammar, or too long). Untrusted input: the grammar is
 * checked whole before anything is read.
 */
export function decodeActions(text: unknown): Action[] | null {
  if (typeof text !== "string" || text.length > MAX_ACTIONS_CHARS) return null;
  if (!ACTIONS_RE.test(text)) return null;
  const out: Action[] = [];
  let i = 0;
  const take = (n: number) => {
    const part = text.slice(i, i + n);
    i += n;
    return part;
  };
  while (i < text.length) {
    switch (take(1)) {
      case "E":
        out.push({ type: "end" });
        break;
      case "D": {
        const card = parseInt(take(2), 36);
        out.push({ type: "deploy", card, slot: asSlot(take(1)) });
        break;
      }
      case "A": {
        const from = asSlot(take(1));
        out.push({ type: "attack", from, target: decodeTarget(take(1)) });
        break;
      }
      case "G":
        out.push({ type: "gun", slot: asSlot(take(1)) });
        break;
      case "M": {
        const from = asSlot(take(1));
        out.push({ type: "move", from, to: asSlot(take(1)) });
        break;
      }
      case "O": {
        const card = parseInt(take(2), 36);
        out.push({
          type: "order",
          card,
          target: decodeOrderTarget(take(1)),
        });
        break;
      }
      case "V": {
        const lane = take(1);
        out.push(
          lane === "-"
            ? { type: "overdrive" }
            : { type: "overdrive", lane: Number(lane) as Lane }
        );
        break;
      }
      default:
        // The grammar was checked: unreachable.
        return null;
    }
  }
  return out;
}

/**
 * `acts` cut back to the start of your turn in `round` (Try that turn
 * again, 0.49.0): the player opens every round, and a turn ends only on
 * `E`, so the turn begins after 2 × (round − 1) of them. Undefined in,
 * undefined out; undefined too when there aren't that many.
 */
export function actsBefore(
  acts: string | undefined,
  round: number
): string | undefined {
  if (acts === undefined) return undefined;
  const actions = decodeActions(acts);
  if (!actions) return undefined;
  let ends = 2 * (round - 1);
  if (ends <= 0) return "";
  for (let i = 0; i < actions.length; i += 1) {
    if (actions[i].type === "end") ends -= 1;
    if (ends === 0) return encodeActions(actions.slice(0, i + 1)) ?? undefined;
  }
  return undefined;
}
