import { DRILL_COUNT, drillMatch } from "../../drills/drills";
import { parseBattle } from "../../save";
import { chooseAction, predictAttack } from "../ai";
import { UNITS } from "../cards";
import { apply, isLegal, legalActions, newBattle } from "../engine";
import { FACTION_IDS } from "../factions";
import { hitLine, hitsTaken } from "../hitLog";
import { chooseSharpAction, guessState } from "../lookahead";
import { OVERDRIVES, OVERDRIVE_RULES, overdriveStatus } from "../overdrive";
import { mulberry32 } from "../rng";
import { battle, mech } from "../testing/fixtures";
import type {
  Action,
  BattleEvent,
  BattleState,
  FactionId,
  Mech,
  SlotIndex,
  UnitId,
} from "../types";
import { isUnseen, publicView } from "../view";

type Layout = Parameters<typeof battle>[0];

/** The player's `faction` with its Walker at half, their Overdrive ready. */
function ready(
  faction: FactionId,
  player: Layout = {},
  enemy: Layout = {},
  foe: FactionId | null = null
): BattleState {
  const s = battle(player, enemy, "player", { player: faction, enemy: foe });
  s.sides.player.walker = s.sides.player.walkerMax / 2;
  return s;
}

const USE: Action = { type: "overdrive" };
const hammer = (lane: 0 | 1 | 2): Action => ({ type: "overdrive", lane });
const end = (s: BattleState) => apply(s, { type: "end" });
const fire = (from: SlotIndex, slot: SlotIndex): Action => ({
  type: "attack",
  from,
  target: { kind: "mech", slot },
});
const overdrives = (s: BattleState) =>
  legalActions(s).filter((a) => a.type === "overdrive");
const types = (events: BattleEvent[]) => events.map((e) => e.type);

describe("when an Overdrive may be used", () => {
  it("needs the Walker at half hull or less, on its own turn, once", () => {
    const s = battle({ 0: mech("scout") }, {}, "player", {
      player: "overwatch",
      enemy: "brass",
    });
    const half = s.sides.player.walkerMax * OVERDRIVE_RULES.readyShare;
    s.sides.player.walker = half + 1;
    expect(overdrives(s)).toEqual([]);
    expect(publicView(s, "enemy").sides.player.overdrive).toBe("waiting");
    s.sides.player.walker = half;
    s.sides.player.power = 0;
    expect(overdrives(s)).toEqual([USE]);
    // Public: the opponent sees it is ready, and later that it's spent.
    expect(publicView(s, "enemy").sides.player.overdrive).toBe("ready");
    const { state } = apply(s, USE);
    expect(overdrives(state)).toEqual([]);
    expect(isLegal(state, USE)).toBe(false);
    expect(publicView(state, "enemy").sides.player.overdrive).toBe("used");
    // Their turn: ours can't be used, whatever its state.
    expect(end(s).state.active).toBe("enemy");
    expect(overdrives(end(s).state)).toEqual([]);
  });

  it("gives none to a side with no faction, or to either side in training", () => {
    const s = battle({ 0: mech("scout") });
    s.sides.player.walker = 1;
    expect(overdriveStatus(s.sides.player)).toBe("off");
    expect(overdrives(s)).toEqual([]);
    for (let i = 0; i < DRILL_COUNT; i += 1) {
      const drill = drillMatch(1, i, "brass").battle;
      for (const side of ["player", "enemy"] as const) {
        drill.sides[side].walker = 1;
        expect(overdriveStatus(drill.sides[side])).toBe("off");
      }
      expect(overdrives(drill)).toEqual([]);
    }
  });

  it("says it is ready once, as the Walker first falls to half", () => {
    const s = battle(
      { 0: mech("brawler"), 1: mech("brawler"), 2: mech("brawler") },
      {},
      "player",
      { player: "brass", enemy: "quiet" }
    );
    const half = s.sides.enemy.walkerMax / 2;
    s.sides.enemy.walker = half + 4;
    const shoot = (from: SlotIndex): Action => ({
      type: "attack",
      from,
      target: { kind: "walker" },
    });
    const first = apply(s, shoot(0));
    expect(types(first.events)).not.toContain("overdriveReady");
    const second = apply(first.state, shoot(1));
    expect(second.events).toContainEqual({
      type: "overdriveReady",
      side: "enemy",
      faction: "quiet",
    });
    // Mended above half and hit down again: no second telling.
    second.state.sides.enemy.walker = half + 1;
    const third = apply(second.state, shoot(2));
    expect(third.state.sides.enemy.walker).toBeLessThanOrEqual(half);
    expect(types(third.events)).not.toContain("overdriveReady");
  });

  it("survives a save, and an old save has it waiting", () => {
    const s = apply(ready("quiet", { 0: mech("brawler") }), USE).state;
    const back = parseBattle(JSON.parse(JSON.stringify(s)));
    expect(back).toEqual(s);
    const old = newBattle(3);
    expect(Object.keys(old.sides.player)).not.toContain("overdriveUsed");
    expect(parseBattle(JSON.parse(JSON.stringify(old)))).toEqual(old);
  });
});

describe("Hammerfall (Brass)", () => {
  const { hammerDamage, hammerWalker } = OVERDRIVE_RULES;

  it("hits every mech in the lane, unseen ones too, and spares the Walker while one stands", () => {
    const s = ready(
      "brass",
      {},
      {
        0: mech("artillery"),
        3: mech("stalker", { maxHull: 9, hull: 9 }),
        1: mech("scout"),
      }
    );
    expect(overdrives(s)).toEqual([hammer(0), hammer(1), hammer(2)]);
    const { state, events } = apply(s, hammer(0));
    const { board, walker, walkerMax } = state.sides.enemy;
    expect(board[0]?.hull).toBe(UNITS.artillery.hull - hammerDamage);
    expect(board[3]).toMatchObject({ revealed: true, hull: 9 - hammerDamage });
    expect(board[1]?.hull).toBe(UNITS.scout.hull);
    expect(walker).toBe(walkerMax);
    expect(events[0]).toEqual({
      type: "overdrive",
      side: "player",
      faction: "brass",
      lane: 0,
    });
  });

  it("breaks through to the Walker when the lane ends up empty", () => {
    const s = ready(
      "brass",
      {},
      {
        0: mech("scout", { hull: hammerDamage }),
        3: mech("decoy"),
      }
    );
    const { state } = apply(s, hammer(0));
    expect(state.sides.enemy.board[0]).toBeNull();
    expect(state.sides.enemy.walker).toBe(
      state.sides.enemy.walkerMax - hammerWalker
    );
    // A lane with nothing in it, the same; and it can win the battle.
    s.sides.enemy.walker = hammerWalker;
    expect(apply(s, hammer(2)).state.winner).toBe("player");
  });

  it("is named on the loss card", () => {
    const s = ready("brass", {}, { 0: mech("brawler") });
    const { events } = apply(s, hammer(0));
    const [hit] = hitsTaken(s, events, "enemy");
    expect(hit).toEqual({
      source: { kind: "overdrive", faction: "brass" },
      victim: "brawler",
      damage: hammerDamage,
      round: s.round,
      lane: 0,
    });
    expect(hitLine({ ...hit, count: 1 })).toBe(
      `Their Hammerfall hit your Brawler for ${hammerDamage}.`
    );
  });
});

describe("Redline (Rattlers)", () => {
  it("lets each mech fire again, and a just-deployed one fire", () => {
    const s = ready(
      "rattlers",
      {
        0: mech("scout"),
        1: mech("strider", { deployedThisTurn: true }),
        2: mech("militia", { hasAttacked: true, jammed: true }),
      },
      { 0: mech("artillery", { hull: 30, maxHull: 30, atk: 0 }) }
    );
    const fired = apply(s, fire(0, 0)).state;
    expect(isLegal(fired, fire(0, 0))).toBe(false);
    const { state, events } = apply(fired, USE);
    expect(events.filter((e) => e.type === "rearm")).toEqual([
      { type: "rearm", side: "player", slot: 0 },
      { type: "rearm", side: "player", slot: 1 },
    ]);
    const again = apply(state, fire(0, 0)).state;
    expect(again.sides.enemy.board[0]?.hull).toBe(30 - 2 * UNITS.scout.atk);
    expect(
      isLegal(state, { type: "attack", from: 1, target: { kind: "walker" } })
    ).toBe(true);
    // Fire only: the fresh Strider still can't step.
    expect(legalActions(state).some((a) => a.type === "move")).toBe(false);
  });

  it("can't be wasted before anything has fired", () => {
    const s = ready("rattlers", { 0: mech("scout") }, {});
    expect(overdrives(s)).toEqual([]);
    expect(overdrives(ready("rattlers"))).toEqual([]);
  });
});

describe("Lights Out (the Quiet)", () => {
  const dark = (player: Layout, enemy: Layout = {}) =>
    apply(ready("quiet", player, enemy), USE);

  it("empties every slot for the opponent until the next turn starts", () => {
    const { state, events } = dark({
      0: mech("brawler", { revealed: true, hull: 2 }),
      1: mech("decoy"),
      4: mech("stalker"),
      5: mech("shade", { revealed: true }),
    });
    const seen = (s: BattleState) => publicView(s, "enemy").sides.player.board;
    expect(seen(state).every((m) => m === null)).toBe(true);
    // The Stalker was unseen already: naming its slot would give it away.
    expect(
      events.flatMap((e) => (e.type === "vanish" ? [e.slot] : []))
    ).toEqual([0, 1, 5]);
    const theirs = end(state).state;
    expect(seen(theirs).every((m) => m === null)).toBe(true);
    // Back on our turn a plain mech is a face-down card, a Stalker unseen.
    const ours = end(theirs).state;
    expect(seen(ours)[0]).toMatchObject({ hidden: true, cost: 3 });
    expect(seen(ours)[1]).toMatchObject({ hidden: true, cost: 1 });
    expect(seen(ours)[4]).toBeNull();
    expect(seen(ours)[5]).toBeNull();
  });

  it("shows one that fires or is hit, a Stalker by its own rule", () => {
    const wall = () => mech("bulwark", { hull: 20, maxHull: 20 });
    const { state } = dark(
      { 0: mech("brawler"), 1: mech("stalker") },
      { 0: wall(), 1: wall() }
    );
    const shot = apply(state, fire(0, 0)).state;
    expect(isUnseen(shot.sides.player.board[0] as Mech)).toBe(false);
    const quiet = apply(shot, fire(1, 1)).state;
    expect(isUnseen(quiet.sides.player.board[1] as Mech)).toBe(true);
    // Fade turns the one that fired face-down again, not unseen.
    const after = publicView(end(quiet).state, "enemy").sides.player.board;
    expect(after[0]).toMatchObject({ hidden: true });
    expect(after[1]).toBeNull();
  });

  it("spends the shot that bumps into a vanished mech", () => {
    const { state } = dark({ 0: mech("brawler") }, { 0: mech("lancer") });
    const theirs = end(state).state;
    const shot: Action = {
      type: "attack",
      from: 0,
      target: { kind: "walker" },
    };
    expect(isLegal(theirs, shot)).toBe(true);
    const { state: after, events } = apply(theirs, shot);
    expect(types(events)).toEqual(["blocked", "reveal"]);
    expect(after.sides.player.walker).toBe(theirs.sides.player.walker);
    expect(after.sides.enemy.board[0]?.hasAttacked).toBe(true);
  });

  it("never gives the AI a peek: where a vanished mech stands changes nothing", () => {
    const enemy = {
      0: mech("lancer", { revealed: true }),
      1: mech("scout"),
      4: mech("spotter", { revealed: true }),
    };
    const s = ready(
      "quiet",
      { 0: mech("brawler"), 3: mech("spotter" as UnitId), 1: mech("decoy") },
      enemy,
      "rattlers"
    );
    const real = end(apply(s, USE).state).state;
    const copy = () => JSON.parse(JSON.stringify(real)) as BattleState;
    const moved = copy();
    moved.sides.player.board[5] = moved.sides.player.board[0];
    moved.sides.player.board[0] = null;
    const gone = copy();
    gone.sides.player.board = gone.sides.player.board.map(() => null);
    const view = publicView(real, "enemy");
    const sharp = { seed: 9, samples: 2, width: 6 };
    const choice = chooseAction(view);
    const sharpChoice = chooseSharpAction(view, sharp);
    for (const fake of [moved, gone]) {
      const other = publicView(fake, "enemy");
      expect(other).toEqual(view);
      expect(legalActions(fake)).toEqual(legalActions(real));
      expect(chooseAction(other)).toEqual(choice);
      expect(chooseSharpAction(other, sharp)).toEqual(sharpChoice);
    }
    // The look-ahead's guessed world agrees with what it sees.
    expect(publicView(guessState(view, 1, mulberry32(5)), "enemy")).toEqual(
      view
    );
  });

  it("is legal or not from your own board only, and needs someone to hide", () => {
    expect(overdrives(ready("quiet"))).toEqual([]);
    expect(overdrives(ready("quiet", { 0: mech("stalker") }))).toEqual([]);
    expect(overdrives(ready("quiet", { 0: mech("decoy") }))).toEqual([USE]);
  });
});

describe("All Eyes (Overwatch)", () => {
  it("reveals every enemy mech, and none hits back till the turn ends", () => {
    const s = ready(
      "overwatch",
      { 0: mech("brawler"), 1: mech("picket") },
      {
        0: mech("artillery"),
        1: mech("stalker", { hull: 9, maxHull: 9 }),
        5: mech("decoy"),
      }
    );
    const { state } = apply(s, USE);
    const board = state.sides.enemy.board;
    expect([0, 1, 5].every((i) => board[i]?.revealed)).toBe(true);
    expect(publicView(state, "enemy").sides.player.allEyes).toBe(true);
    // The preview and the AI know there is no reply.
    const view = publicView(state, "player");
    const at = { kind: "mech", slot: 0 } as const;
    expect(predictAttack(view, 0, at)[0].back).toBe(0);
    const { events } = apply(state, fire(0, 0));
    expect(types(events)).not.toContain("returnFire");
    expect(end(state).state.sides.player.allEyes).toBeUndefined();
    // Without it, the same shot is answered.
    expect(types(apply(s, fire(0, 0)).events)).toContain("returnFire");
  });

  it("may be used on a board that looks empty, and gives nothing away before", () => {
    const empty = ready("overwatch");
    const stalker = ready("overwatch", {}, { 2: mech("stalker") });
    expect(overdrives(empty)).toEqual([USE]);
    expect(overdrives(stalker)).toEqual([USE]);
  });
});

describe("the commanders' Overdrive", () => {
  it("falls to Hammerfall for the win", () => {
    const s = ready("brass", {}, {});
    s.sides.enemy.walker = OVERDRIVE_RULES.hammerWalker;
    s.sides.player.hand = [];
    expect(chooseAction(publicView(s, "player")).type).toBe("overdrive");
  });

  it("fires before it Redlines", () => {
    const s = ready(
      "rattlers",
      { 0: mech("scout"), 1: mech("lancer"), 2: mech("scout") },
      {}
    );
    s.sides.player.hand = [];
    s.sides.player.walker = 6;
    // The second volley finishes their Walker: no turn to end.
    const played: string[] = [];
    let state = s;
    while (state.active === "player" && !state.winner) {
      const action = chooseAction(publicView(state, "player"));
      played.push(action.type);
      state = apply(state, action).state;
    }
    expect(played).toEqual([
      "attack",
      "attack",
      "attack",
      "overdrive",
      "attack",
      "attack",
      "attack",
    ]);
  });

  it("looks first, then fires, and vanishes last", () => {
    const eyes = ready(
      "overwatch",
      { 0: mech("brawler"), 1: mech("picket"), 4: mech("dronebay") },
      { 0: mech("artillery"), 1: mech("brawler"), 2: mech("lancer") }
    );
    eyes.sides.player.hand = [];
    eyes.sides.player.walker = 5;
    expect(chooseAction(publicView(eyes, "player")).type).toBe("overdrive");
    const quiet = ready(
      "quiet",
      { 0: mech("brawler", { revealed: true }), 1: mech("brawler") },
      {
        0: mech("artillery", { revealed: true }),
        1: mech("lancer", { revealed: true }),
      },
      "brass"
    );
    quiet.sides.player.hand = [];
    quiet.sides.player.walker = 4;
    const played: string[] = [];
    let state = quiet;
    while (state.active === "player") {
      const action = chooseAction(publicView(state, "player"));
      played.push(action.type);
      state = apply(state, action).state;
    }
    const at = played.indexOf("overdrive");
    expect(at).toBeGreaterThan(-1);
    expect(played.lastIndexOf("attack")).toBeLessThan(at);
  });
});

describe("the words", () => {
  it("are one name and one rule for each faction", () => {
    expect(FACTION_IDS.map((f) => OVERDRIVES[f].name)).toEqual([
      "Hammerfall",
      "Redline",
      "Lights Out",
      "All Eyes",
    ]);
  });
});
