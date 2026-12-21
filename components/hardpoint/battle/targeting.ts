import { type AttackOutcome, predictAttack } from "@/lib/hardpoint/battle/ai";
import {
  COMBO_RULES,
  KIT_RULES,
  ORDERS,
  ORDER_RULES,
  SLOTS,
  UNITS,
  backOf,
  frontOf,
  cardDef,
  isFront,
  isOrder,
  laneOf,
  unitsCosting,
} from "@/lib/hardpoint/battle/cards";
import {
  attackNow,
  dugInCut,
  gunNow,
  landedDamage,
  playCost,
  shotDamage,
} from "@/lib/hardpoint/battle/combo";
import { OVERDRIVE_RULES } from "@/lib/hardpoint/battle/overdrive";
import {
  isLegal,
  isReady,
  lastOrder,
  legalActions,
} from "@/lib/hardpoint/battle/engine";
import type {
  Action,
  BattleState,
  FactionId,
  OrderId,
  OrderTarget,
  Side,
  SlotIndex,
} from "@/lib/hardpoint/battle/types";
import {
  type BattleView,
  isHidden,
  otherSide,
  publicView,
} from "@/lib/hardpoint/battle/view";

/** What the player has picked up. */
export type Selection =
  | { kind: "card"; uid: number }
  /** A ready mech: where it can fire, and (a Strider) where it can step. */
  | { kind: "mech"; slot: SlotIndex }
  | { kind: "gun" }
  | { kind: "inspect"; side: Side; slot: SlotIndex }
  /** A Walker tapped just to read about it. */
  | { kind: "walker"; side: Side }
  /** A Walker's trait badge, opened to read the rule (0.14.0). */
  | { kind: "trait"; side: Side }
  /** A ready Overdrive: yours to use, or theirs to read (0.30.0). */
  | { kind: "overdrive"; side: Side }
  | null;

/** A board place: a slot or a Walker. */
export type PlaceKey = `${Side}-${SlotIndex}` | `${Side}-walker`;

export function placeKey(side: Side, slot: SlotIndex | "walker"): PlaceKey {
  return `${side}-${slot}`;
}

export interface Preview {
  /** "-3", "Destroyed", "-3 ?", "+4", "Jam". */
  main: string;
  /** "takes 2 back", "may hit back", or null. */
  back: string | null;
  /** The attacker would (or might) be destroyed by the reply. */
  isRisky: boolean;
  /** Not damage: a repair ("heal") or another effect ("info"). */
  tone?: "heal" | "info";
  /** The damage that lands on this target, so its hull can show before and after. */
  hit?: number;
  /** The hull a repair puts back on this target. */
  heal?: number;
  /** The hit would wreck it ("yes"), or might (a face-down card). */
  wrecks?: "yes" | "maybe";
  /** Dug In took some of this hit off: the faction whose trait did. */
  dugIn?: FactionId;
}

export interface TargetOption {
  action: Action;
  /** Attacks and orders (a deploy or a step has nothing to preview). */
  preview: Preview | null;
  /** An order aimed at an empty-looking slot: what to write there. */
  label?: string;
}

/** Whether a hit wrecks the target, given how many of its options die. */
function wrecking(kills: number, options: number): Pick<Preview, "wrecks"> {
  if (kills === 0) return {};
  return { wrecks: kills === options ? "yes" : "maybe" };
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
        ? "Destroyed"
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
    hit: damage,
    ...(outcomes[0].unit === null ? {} : wrecking(kills, outcomes.length)),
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
    const { player } = state.sides;
    if (!card || playCost(player, card.unit) > player.power) return out;
    if (isOrder(card.unit)) {
      return orderTargetsFor(view, actions, card.uid, card.unit);
    }
    // Asked of this card: another in hand may fit where this one can't (a
    // Mortar only goes in the back row).
    for (const slot of SLOTS) {
      const action: Action = { type: "deploy", card: card.uid, slot };
      if (!isLegal(state, action)) continue;
      out.set(placeKey("player", slot), { action, preview: null });
    }
    return out;
  }
  if (selection.kind === "overdrive") {
    return selection.side === "player" ? hammerTargets(view, actions) : out;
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
      const preview = summarize(
        predictAttack(view, action.from, action.target, true)
      );
      const shooter = view.sides.player.board[action.from];
      out.set(key, {
        action,
        preview:
          action.target.kind === "walker" || !shooter || isHidden(shooter)
            ? preview
            : markDugIn(
                preview,
                view.sides.enemy,
                action.target.slot,
                shotDamage(
                  view,
                  "player",
                  shooter,
                  view.sides.enemy.board[action.target.slot]
                )
              ),
      });
    }
    if (selection.kind === "gun" && action.type === "gun") {
      const target = { kind: "mech" as const, slot: action.slot };
      out.set(placeKey("enemy", action.slot), {
        action,
        preview: markDugIn(
          summarize(predictAttack(view, "walker", target, true)),
          view.sides.enemy,
          action.slot,
          gunNow(view, "player")
        ),
      });
    }
  }
  return out;
}

/**
 * Where an order played by `by` lands on the board: one place, both slots
 * of a lane, or (a whole-side order) each mech of `by`'s on `board` it
 * touches: Hold the Line the front row, All-In every mech.
 */
export function orderPlaces(
  id: OrderId,
  target: OrderTarget,
  by: Side = "player",
  board: readonly (object | null)[] = []
): PlaceKey[] {
  const aim = ORDERS[id].aim;
  const isAtEnemy =
    aim === "enemyLane" ||
    aim === "enemyMech" ||
    aim === "enemySlot" ||
    aim === "enemyAnySlot";
  const side: Side = isAtEnemy ? otherSide(by) : by;
  switch (target.kind) {
    case "lane":
      return [
        placeKey(side, frontOf(target.lane)),
        placeKey(side, backOf(target.lane)),
      ];
    case "mech":
      return [placeKey(side, target.slot)];
    case "walker":
      return [placeKey(side, "walker")];
    case "all":
      return board
        .map((m, slot) => (m ? (slot as SlotIndex) : null))
        .filter(
          (slot): slot is SlotIndex =>
            slot !== null && (id !== "holdTheLine" || slot < 3)
        )
        .map((slot) => placeKey(side, slot));
  }
}

/** Notes on a damage preview that Dug In cut a hit of `amount` at `slot`. */
function markDugIn(
  preview: Preview | null,
  sideView: BattleView["sides"][Side],
  slot: SlotIndex,
  amount: number
): Preview | null {
  const seen = sideView.board[slot];
  if (!preview || preview.hit === undefined || !seen || !sideView.faction) {
    return preview;
  }
  return dugInCut(sideView.faction, slot, seen, amount) > 0
    ? { ...preview, dugIn: sideView.faction }
    : preview;
}

const SHOW: Preview = {
  main: "Show",
  back: null,
  isRisky: false,
  tone: "info",
};

/**
 * What an order's damage does in one slot, like an attack's
 * preview: "-2 ?" when a face-down card might pop. Dug In takes the edge
 * off a hit on a Brass front row.
 */
function damagePreview(
  sideView: BattleView["sides"][Side],
  slot: SlotIndex,
  amount: number
): Preview | null {
  const seen = sideView.board[slot];
  if (!seen) return null;
  const damage = landedDamage(sideView.faction, slot, seen, amount);
  if (damage === 0) return { main: "-0", back: null, isRisky: false, hit: 0 };
  const cut = dugInCut(sideView.faction, slot, seen, amount) > 0;
  const options = isHidden(seen)
    ? unitsCosting(seen.cost, sideView.faction).map((unit) => ({
        unit,
        hull: UNITS[unit].hull,
      }))
    : [{ unit: seen.unit, hull: seen.hull }];
  const kills = options.filter(
    (o) => !UNITS[o.unit].pattern || o.hull <= damage
  ).length;
  const main =
    kills === options.length
      ? "Destroyed"
      : kills > 0
        ? `-${damage} ?`
        : `-${damage}`;
  return {
    main,
    back: null,
    isRisky: false,
    hit: damage,
    ...wrecking(kills, options.length),
    ...(cut && sideView.faction ? { dugIn: sideView.faction } : {}),
  };
}

/** The lanes Hammerfall can come down on (no other Overdrive is aimed). */
function hammerTargets(
  view: BattleView,
  actions: readonly Action[]
): Map<PlaceKey, TargetOption> {
  const out = new Map<PlaceKey, TargetOption>();
  const foe = otherSide(view.me);
  for (const action of actions) {
    if (action.type !== "overdrive" || action.lane === undefined) continue;
    for (const slot of [frontOf(action.lane), backOf(action.lane)]) {
      out.set(placeKey(foe, slot), {
        action,
        preview: damagePreview(
          view.sides[foe],
          slot,
          OVERDRIVE_RULES.hammerDamage
        ),
        label: "Hammer",
      });
    }
  }
  return out;
}

/** What an order would do to the thing in one place, honest about unknowns. */
function orderPreview(
  view: BattleView,
  id: OrderId,
  place: PlaceKey
): Preview | null {
  const [side, at] = place.split("-") as [Side, string];
  const sideView = view.sides[side];
  if (at === "walker") {
    if (id === "rerun") {
      const last = lastOrder(sideView.discard);
      return last
        ? {
            main: cardDef(last.unit).short,
            back: "back to hand",
            isRisky: false,
            tone: "info",
          }
        : null;
    }
    if (id === "nitro") {
      return {
        main: `+${KIT_RULES.nitroPower} power`,
        back: `-${KIT_RULES.nitroHull} hull`,
        isRisky: true,
        tone: "info",
      };
    }
    if (id === "reload") {
      return {
        main: "Reload",
        back: "gun again",
        isRisky: false,
        tone: "info",
      };
    }
    if (id === "resupply") {
      return {
        main: `Draw ${KIT_RULES.resupplyDraw}`,
        back: null,
        isRisky: false,
        tone: "info",
      };
    }
    const amount = Math.min(
      ORDER_RULES.repairWalker,
      sideView.walkerMax - sideView.walker
    );
    return {
      main: `+${amount}`,
      back: null,
      isRisky: false,
      tone: "heal",
      heal: amount,
    };
  }
  const slot = Number(at) as SlotIndex;
  const seen = sideView.board[slot];
  // A Flare lights a face-down card; an empty-looking slot gets the label.
  if (id === "flare") return seen ? SHOW : null;
  if (!seen) return null;
  switch (id) {
    case "scan":
      return isHidden(seen) ? SHOW : null;
    case "barrage":
      return damagePreview(sideView, slot, ORDER_RULES.barrageDamage);
    case "emp":
      return {
        main: "Jam",
        back: "no hitting back",
        isRisky: false,
        tone: "info",
      };
    case "overcharge":
      return {
        main: `+${ORDER_RULES.overchargeAtk}`,
        back: "next shot",
        isRisky: false,
        tone: "info",
      };
    case "rerun":
      return null;
    case "rangingShot":
      return {
        main: `+${COMBO_RULES.markDamage}`,
        back: "your next hit",
        isRisky: false,
        tone: "info",
      };
    case "rigged":
      return {
        main: "Rig it",
        back: `blows for ${COMBO_RULES.rigDamage}`,
        isRisky: false,
        tone: "info",
      };
    case "tripwire":
      return {
        main: "Wire",
        back: `${COMBO_RULES.wireDamage} if it fires`,
        isRisky: false,
        tone: "info",
      };
    case "turncoat": {
      if (isHidden(seen)) return null;
      const lane = laneOf(slot);
      const mate = isFront(slot) ? backOf(lane) : frontOf(lane);
      const other = sideView.board[mate];
      const shot = attackNow(view, side, seen);
      const damage = other
        ? landedDamage(sideView.faction, mate, other, shot)
        : shot;
      return {
        main: `-${damage}`,
        back: other
          ? isHidden(other)
            ? "to its neighbor"
            : `to ${cardDef(other.unit).short}`
          : "to its Walker",
        isRisky: false,
        tone: "info",
      };
    }
    case "getaway":
      return {
        main: "To hand",
        back: "repaired",
        isRisky: false,
        tone: "heal",
      };
    case "fieldRepair": {
      if (isHidden(seen)) return null;
      const amount = Math.min(ORDER_RULES.repairMech, seen.maxHull - seen.hull);
      return {
        main: `+${amount}`,
        back: null,
        isRisky: false,
        tone: "heal",
        heal: amount,
      };
    }
    case "holdTheLine":
      return {
        main: "Hold",
        back: "next hit does nothing",
        isRisky: false,
        tone: "info",
      };
    case "allIn":
      return {
        main: `+${ORDER_RULES.allInAtk}`,
        back: "next shot",
        isRisky: false,
        tone: "info",
      };
    case "blackout":
      return {
        main: "Jam",
        back: "no hitting back",
        isRisky: false,
        tone: "info",
      };
    case "orbitalLance":
      return damagePreview(sideView, slot, ORDER_RULES.orbitalDamage);
    case "entrench":
      return {
        main: `+${KIT_RULES.entrenchHull}`,
        back: "hull for good",
        isRisky: false,
        tone: "heal",
      };
    case "counterfire":
      return isHidden(seen)
        ? null
        : damagePreview(sideView, slot, attackNow(view, side, seen));
    case "smoke":
      return {
        main: "Unseen",
        back: "till your turn",
        isRisky: false,
        tone: "info",
      };
    case "nitro":
    case "reload":
    case "resupply":
      return null;
  }
}

/**
 * The places an order in hand can go: each legal target's place (both
 * slots of a lane for a lane order), with what it would do there.
 */
function orderTargetsFor(
  view: BattleView,
  actions: readonly Action[],
  uid: number,
  id: OrderId
): Map<PlaceKey, TargetOption> {
  const out = new Map<PlaceKey, TargetOption>();
  const hand = view.sides[view.me].hand ?? [];
  for (const action of actions) {
    if (action.type !== "order") continue;
    // Only one copy of each order is offered: play the one tapped.
    const offered = hand.find((c) => c.uid === action.card);
    if (offered?.unit !== id) continue;
    const mine = view.sides[view.me].board;
    // A whole-side order lights only the mechs it would change.
    const touched =
      id === "allIn"
        ? mine.map((m) => (m && !isHidden(m) && isReady(m) ? m : null))
        : mine;
    for (const place of orderPlaces(id, action.target, view.me, touched)) {
      out.set(place, {
        action: { ...action, card: uid },
        preview: orderPreview(view, id, place),
        label: id === "flare" ? "Show" : ORDERS[id].short,
      });
    }
  }
  return out;
}
