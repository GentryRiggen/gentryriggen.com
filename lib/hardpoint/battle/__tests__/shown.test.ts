/**
 * The commanders remember the field kit cards you have shown them this
 * battle (0.97.0), and only those: `SideState.shown`.
 */

import { leaderOf } from "../../commander/commanders";
import { LEADER_DECKS, STARTER_BY_FACTION } from "../../deck/presets";
import { commanderMove, startMatch } from "../../match";
import { withBattle } from "../../retry";
import { parseBattle } from "../../save";
import { sameBattle } from "../../telemetry/replay";
import { guessWeight, guessWeights, predictAttack } from "../ai";
import { FIELD_KIT } from "../cards";
import { type NewBattleOptions, apply, newBattle } from "../engine";
import { FACTION_IDS } from "../factions";
import { chooseSharpAction, guessState } from "../lookahead";
import { mulberry32 } from "../rng";
import { type Bot, aiBot, commanderBot } from "../testing/bots";
import type {
  Action,
  BattleState,
  CardId,
  FactionId,
  Side,
  UnitId,
} from "../types";
import { publicView } from "../view";

const MILITIA = Array<CardId>(20).fill("militia");

/** Your board and theirs, a few turns in, `active` to move. */
function setUp(
  you: FactionId,
  foe: FactionId,
  boards: NewBattleOptions["boards"],
  active: Side
): BattleState {
  const s = newBattle(5, {
    decks: { player: MILITIA, enemy: MILITIA },
    factions: { player: you, enemy: foe },
    noOverdrive: true,
    boards,
  });
  s.active = active;
  for (const side of [s.sides.player, s.sides.enemy]) {
    side.turnsTaken = 3;
    side.hand = [];
    side.power = 0;
  }
  return s;
}

const greedy: Bot = aiBot;
const sharp: Bot = (s) =>
  chooseSharpAction(publicView(s, s.active), { seed: 1 });

/** The side to move plays out its turn. */
function playTurn(state: BattleState, bot: Bot): BattleState {
  const side = state.active;
  let s = state;
  while (s.active === side && !s.winner) s = apply(s, bot(s)).state;
  return s;
}

const shooting = (from: 0 | 1, slot: 0 | 1): Action => ({
  type: "attack",
  from,
  target: { kind: "mech", slot },
});

const handOver = (s: BattleState) => apply(s, { type: "end" }).state;

/** What a guess in `s` weighs `id` at, for the player's hidden cards. */
const weightOf = (s: BattleState, id: CardId) =>
  guessWeights(publicView(s, "enemy").sides.player)(id);

describe("what a side has shown", () => {
  it("is nothing while a field kit card is face-down", () => {
    const s = setUp(
      "quiet",
      "brass",
      { player: [{ slot: 0, unit: "ambusher" }] },
      "player"
    );
    expect(s.sides.player.shown).toBeUndefined();
    expect(publicView(s, "enemy").sides.player.shown).toEqual([]);
    expect(weightOf(s, "ambusher")).toBe(0);
  });

  it("outlasts Fade, a reshuffle and a reload, and stays public", () => {
    let s = setUp(
      "quiet",
      "brass",
      {
        player: [{ slot: 0, unit: "ambusher" }],
        enemy: [{ slot: 0, unit: "bulwark", revealed: true }],
      },
      "player"
    );
    s = apply(s, shooting(0, 0)).state;
    expect(s.sides.player.shown).toEqual(["ambusher"]);
    // One in plain sight: only the other copy could be hidden.
    expect(weightOf(s, "ambusher")).toBe(0.5);

    s = handOver(s);
    expect(s.sides.player.board[0]?.revealed).toBe(false);
    expect(publicView(s, "enemy").sides.player.shown).toEqual(["ambusher"]);
    // Face-down again: it could be this one, or the other.
    expect(weightOf(s, "ambusher")).toBe(1);

    const stored = parseBattle(JSON.parse(JSON.stringify(s)));
    expect(stored).toEqual(s);

    // Both lost, then shuffled back in.
    const me = s.sides.player;
    me.board[0] = null;
    me.discard = [
      { uid: 900, unit: "ambusher" },
      { uid: 901, unit: "ambusher" },
    ];
    me.deck = [];
    expect(weightOf(s, "ambusher")).toBe(0);
    s = handOver(s);
    expect(s.sides.player.discard).toEqual([]);
    expect(s.sides.player.shown).toEqual(["ambusher"]);
    expect(weightOf(s, "ambusher")).toBe(1);
  });

  it("counts an order played, and nothing else of the kit", () => {
    const s = setUp("rattlers", "brass", {}, "player");
    s.sides.player.hand = [
      { uid: 900, unit: "nitro" },
      { uid: 901, unit: "hotrod" },
    ];
    const after = apply(s, {
      type: "order",
      card: 900,
      target: { kind: "walker" },
    }).state;
    expect(after.sides.player.shown).toEqual(["nitro"]);
    for (const id of FIELD_KIT) {
      expect(weightOf(after, id)).toBe(id === "nitro" ? 0.5 : 0);
    }
  });

  it("is no list at all for any other card", () => {
    const s = setUp(
      "brass",
      "rattlers",
      {
        player: [{ slot: 0, unit: "brawler" }],
        enemy: [{ slot: 0, unit: "lancer" }],
      },
      "player"
    );
    const after = apply(s, shooting(0, 0)).state;
    expect("shown" in after.sides.player).toBe(false);
    expect("shown" in after.sides.enemy).toBe(false);
  });

  it("goes back with Try that turn again: a turn undone was never seen", () => {
    const base = startMatch(3, "rook", "quiet", MILITIA, "quiet", "practice");
    const s = setUp(
      "quiet",
      "brass",
      {
        player: [
          { slot: 0, unit: "ambusher" },
          { slot: 1, unit: "ambusher" },
        ],
        enemy: [{ slot: 0, unit: "bulwark", revealed: true }],
      },
      "player"
    );
    const start = { ...base, battle: s };
    delete start.turns;
    const atStart = withBattle(start, s);
    const shot = withBattle(atStart, apply(s, shooting(0, 0)).state);
    expect(shot.battle.sides.player.shown).toEqual(["ambusher"]);
    expect(shot.turns?.start.sides.player.shown).toBeUndefined();
    // The next turn's memory keeps what was shown before it.
    const next = withBattle(shot, handOver(handOver(shot.battle)));
    expect(next.turns?.start.sides.player.shown).toEqual(["ambusher"]);
  });

  it("loads an old battle, and drops anything that isn't a kit card", () => {
    const s = setUp("quiet", "brass", {}, "player");
    const stored = JSON.parse(JSON.stringify(s));
    expect(parseBattle(stored)).toEqual(s);
    stored.sides.player.shown = ["brawler", "smoke", 7, "ambusher", "smoke"];
    expect(parseBattle(stored)?.sides.player.shown).toEqual([
      "ambusher",
      "smoke",
    ]);
    stored.sides.player.shown = "ambusher";
    expect(parseBattle(stored)).toEqual(s);
  });

  it("doesn't fail the replay of a battle begun before it was kept", () => {
    const s = setUp("quiet", "brass", {}, "player");
    const replayed: BattleState = JSON.parse(JSON.stringify(s));
    replayed.sides.player.shown = ["ambusher"];
    expect(sameBattle(s, replayed)).toBe(true);
  });
});

describe("a battle without the field kit", () => {
  // No list means the very same weights as before 0.97.0, so the same
  // moves: the matrix and the lessons can't have shifted.
  it("is guessed at exactly as before, greedy and sharp", () => {
    let steps = 0;
    FACTION_IDS.forEach((you, i) => {
      const foe = FACTION_IDS[(i + 1) % FACTION_IDS.length];
      const commander = commanderBot({ ...leaderOf(foe), isSharp: true });
      let s = newBattle(40 + i, {
        decks: {
          player: STARTER_BY_FACTION[you].cards,
          enemy: LEADER_DECKS[foe],
        },
        factions: { player: you, enemy: foe },
      });
      while (!s.winner && s.round < 40) {
        const view = publicView(s, s.active);
        for (const side of ["player", "enemy"] as const) {
          expect("shown" in s.sides[side]).toBe(false);
          expect(guessWeights(view.sides[side])).toBe(guessWeight);
        }
        s = apply(s, s.active === "player" ? aiBot(s) : commander(s)).state;
        steps += 1;
      }
    });
    expect(steps).toBeGreaterThan(100);
  });
});

describe("a commander who has seen one", () => {
  /** The same position, with and without the player having shown `id`. */
  function both(state: BattleState, id: CardId) {
    const seen: BattleState = JSON.parse(JSON.stringify(state));
    seen.sides.player.shown = [id];
    return { unseen: state, seen };
  }

  it.each([
    ["greedy", greedy],
    ["sharp", sharp],
  ])("%s: doesn't throw a mech at the next Bastion", (_, bot) => {
    const { unseen, seen } = both(
      setUp(
        "brass",
        "rattlers",
        {
          player: [{ slot: 0, unit: "bastion" }],
          enemy: [{ slot: 0, unit: "chainGun", revealed: true }],
        },
        "enemy"
      ),
      "bastion"
    );
    // Before: it fires at the card back and is destroyed by the answer.
    expect(bot(unseen)).toEqual(shooting(0, 0));
    expect(playTurn(unseen, bot).sides.enemy.board[0]).toBeNull();
    // After: it stays out of it, and lives.
    expect(playTurn(seen, bot).sides.enemy.board[0]?.unit).toBe("chainGun");
  });

  it.each([
    ["greedy", greedy],
    ["sharp", sharp],
  ])("%s: shoots the next Ambusher before it can strike", (_, bot) => {
    const { unseen, seen } = both(
      setUp(
        "quiet",
        "brass",
        {
          player: [{ slot: 0, unit: "ambusher" }],
          enemy: [
            { slot: 0, unit: "brawler", revealed: true },
            { slot: 1, unit: "breacher", revealed: true },
          ],
        },
        "enemy"
      ),
      "ambusher"
    );
    expect(bot(unseen)).not.toEqual(shooting(0, 0));
    expect(bot(seen)).toEqual(shooting(0, 0));
    expect(playTurn(seen, bot).sides.player.board[0]).toBeNull();
  });

  it("still leaves your own preview as it was", () => {
    const { unseen, seen } = both(
      setUp(
        "quiet",
        "brass",
        {
          player: [{ slot: 0, unit: "ambusher" }],
          enemy: [{ slot: 0, unit: "brawler", revealed: true }],
        },
        "enemy"
      ),
      "ambusher"
    );
    const preview = (s: BattleState) =>
      predictAttack(publicView(s, "enemy"), 0, { kind: "mech", slot: 0 }, true);
    expect(preview(seen)).toEqual(preview(unseen));
  });

  it("never learns from a hidden card: only what was shown moves it", () => {
    // A face-down Ambusher or a Brawler: the same view, the same move.
    const at = (unit: UnitId, shown: CardId[]) => {
      const s = setUp(
        "quiet",
        "brass",
        {
          player: [{ slot: 0, unit }],
          enemy: [
            { slot: 0, unit: "brawler", revealed: true },
            { slot: 1, unit: "breacher", revealed: true },
          ],
        },
        "enemy"
      );
      s.sides.player.hand = [{ uid: 900, unit }];
      s.sides.player.deck = s.sides.player.deck.map((c) => ({ ...c, unit }));
      if (shown.length > 0) s.sides.player.shown = shown;
      return s;
    };
    for (const shown of [[], ["ambusher"]] as CardId[][]) {
      const real = at("ambusher", shown);
      const fake = at("brawler", shown);
      expect(publicView(fake, "enemy")).toEqual(publicView(real, "enemy"));
      for (const isSharp of [false, true]) {
        const commander = { ...leaderOf("brass"), isSharp };
        expect(commanderMove(real, commander)).toEqual(
          commanderMove(fake, commander)
        );
      }
    }
  });

  it("carries it into the guessed worlds, which look like the real one", () => {
    const s = setUp(
      "quiet",
      "brass",
      { player: [{ slot: 0, unit: "ambusher" }] },
      "enemy"
    );
    s.sides.player.shown = ["ambusher"];
    const view = publicView(s, "enemy");
    let guessed = 0;
    for (let seed = 1; seed <= 40; seed += 1) {
      const world = guessState(view, 1, mulberry32(seed));
      expect(publicView(world, "enemy")).toEqual(view);
      if (world.sides.player.board[0]?.unit === "ambusher") guessed += 1;
    }
    expect(guessed).toBeGreaterThan(8);
    expect(guessed).toBeLessThan(32);
  });
});
