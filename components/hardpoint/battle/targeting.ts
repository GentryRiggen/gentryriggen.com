import { type AttackOutcome, predictAttack } from "@/lib/hardpoint/battle/ai";
import { UNITS } from "@/lib/hardpoint/battle/cards";
import { legalActions } from "@/lib/hardpoint/battle/engine";
import type {
  Action,
  BattleState,
  Side,
  SlotIndex,
} from "@/lib/hardpoint/battle/types";
import { publicView } from "@/lib/hardpoint/battle/view";

/** What the player has picked up. */
export type Selection =
  | { kind: "card"; uid: number }
  /** A ready mech: where it can fire, and (with Legs) where it can step. */
  | { kind: "mech"; slot: SlotIndex }
  | { kind: "gun" }
  | { kind: "inspect"; side: Side; slot: SlotIndex }
  /** A Walker tapped just to read about it. */
  | { kind: "walker"; side: Side }
  | null;

/** A board place: a slot or a Walker. */
export type PlaceKey = `${Side}-${SlotIndex}` | `${Side}-walker`;

export function placeKey(side: Side, slot: SlotIndex | "walker"): PlaceKey {
  return `${side}-${slot}`;
}

export interface Preview {
  /** "-3", "DESTROYED", "-3 ?". */
  main: string;
  /** "takes 2 back", "may hit back", or null. */
  back: string | null;
  /** The attacker would (or might) be destroyed by the reply. */
  isRisky: boolean;
}

export interface TargetOption {
  action: Action;
  /** Attacks only (a deploy or a step has nothing to preview). */
  preview: Preview | null;
}

/** Sums up the possible outcomes in words, honest about what is unknown. */
export function summarize(outcomes: AttackOutcome[]): Preview | null {
  if (outcomes.length === 0) return null;
  const damage = outcomes[0].damage;
  const kills = outcomes.filter((o) => o.destroyed).length;
  const main =
    outcomes[0].unit === null
      ? `-${damage}`
      : kills === outcomes.length
        ? "DESTROYED"
        : kills === 0
          ? `-${damage}`
          : `-${damage} ?`;
  const backs = outcomes.map((o) => o.back);
  const anyBack = backs.some((b) => b > 0);
  const allSame = backs.every((b) => b === backs[0]);
  const back = !anyBack
    ? null
    : allSame
      ? `takes ${backs[0]} back`
      : "may hit back";
  return {
    main,
    back,
    isRisky: outcomes.some((o) => o.attackerDestroyed),
  };
}

/**
 * Where the current selection can go, keyed by board place, each with the
 * action to play and a damage preview. A selected mech with Legs also gets
 * the empty slots of yours it can step to. Only the player's own information is
 * used, so previews never give a hidden card away.
 */
export function targetsFor(
  state: BattleState,
  selection: Selection
): Map<PlaceKey, TargetOption> {
  const out = new Map<PlaceKey, TargetOption>();
  if (!selection || state.active !== "player" || state.winner) return out;
  const view = publicView(state, "player");
  const actions = legalActions(state);
  if (selection.kind === "card") {
    const card = state.sides.player.hand.find((c) => c.uid === selection.uid);
    if (!card || UNITS[card.unit].cost > state.sides.player.power) return out;
    for (const action of actions) {
      if (action.type !== "deploy") continue;
      out.set(placeKey("player", action.slot), {
        action: { type: "deploy", card: card.uid, slot: action.slot },
        preview: null,
      });
    }
    return out;
  }
  for (const action of actions) {
    if (
      selection.kind === "mech" &&
      action.type === "move" &&
      action.from === selection.slot
    ) {
      out.set(placeKey("player", action.to), { action, preview: null });
    }
    if (
      selection.kind === "mech" &&
      action.type === "attack" &&
      action.from === selection.slot
    ) {
      const key =
        action.target.kind === "walker"
          ? placeKey("enemy", "walker")
          : placeKey("enemy", action.target.slot);
      out.set(key, {
        action,
        preview: summarize(predictAttack(view, action.from, action.target)),
      });
    }
    if (selection.kind === "gun" && action.type === "gun") {
      const target = { kind: "mech" as const, slot: action.slot };
      out.set(placeKey("enemy", action.slot), {
        action,
        preview: summarize(predictAttack(view, "walker", target)),
      });
    }
  }
  return out;
}
