import { aiBot } from "../../battle/testing/bots";
import type { BattleState, FactionId } from "../../battle/types";
import { publicView } from "../../battle/view";
import type { CommanderId } from "../../commander/commanders";
import { STARTER_BY_FACTION } from "../../deck/presets";
import { type Match, startMatch } from "../../match";
import { LIEUTENANTS } from "../../ranked/ranks";
import { commanderOf, playOn } from "../../telemetry/__tests__/fixtures";
import { encodeActions } from "../../telemetry/codec";
import {
  canPlayOn,
  nextTurn,
  placeWords,
  previousTurn,
  type Watch,
  watchOf,
} from "../watch";

function fought(
  seed: number,
  you: FactionId = "brass",
  foe: CommanderId = "brix",
  mode: "practice" | "ranked" | "draft" = "practice"
): Match {
  const start = startMatch(
    seed,
    foe,
    you,
    STARTER_BY_FACTION[you].cards,
    you,
    mode,
    mode === "practice"
      ? undefined
      : { noise: 1, isSharp: false, walkerHull: 14, clearance: 3 }
  );
  return playOn(start, { player: aiBot, enemy: commanderOf(start) });
}

const watched = (match: Match): Watch => {
  const watch = watchOf(match);
  if (!watch) throw new Error("it doesn't play back");
  return watch;
};

const QUIET_LIEUTENANT = LIEUTENANTS.quiet;

const view = (s: BattleState) => JSON.stringify(publicView(s, "player"));

describe("watchOf", () => {
  it.each(["practice", "ranked", "draft"] as const)(
    "rebuilds a %s battle to the end it reached",
    (mode) => {
      const match = fought(11, "rattlers", "rook", mode);
      const { positions, steps } = watched(match);
      expect(positions).toHaveLength(steps.length + 1);
      expect(positions[positions.length - 1].battle).toEqual(match.battle);
      expect(encodeActions(steps.flat())).toBe(match.log?.acts);
    }
  );

  it("works on a battle that went through the save", () => {
    const match = JSON.parse(JSON.stringify(fought(12))) as Match;
    expect(watchOf(match)).not.toBeNull();
  });

  it("refuses what can't be played back", () => {
    const match = fought(13);
    const { log } = match;
    if (!log?.acts) throw new Error("no log");
    expect(watchOf({ ...match, log: undefined })).toBeNull();
    expect(watchOf({ ...match, log: { ...log, acts: undefined } })).toBeNull();
    expect(
      watchOf({ ...match, log: { ...log, acts: log.acts.slice(0, -3) } })
    ).toBeNull();
    expect(
      watchOf({ ...match, log: { ...log, acts: `${log.acts}E` } })
    ).toBeNull();
    // Another end than the one it reached.
    const other = JSON.parse(JSON.stringify(match.battle)) as BattleState;
    other.sides.player.walker += 1;
    expect(watchOf({ ...match, battle: other })).toBeNull();
    // Not over, or training.
    expect(
      watchOf({ ...match, battle: { ...match.battle, winner: null } })
    ).toBeNull();
    expect(watchOf({ ...match, mode: "drill" })).toBeNull();
  });

  it("never makes a step of a move you couldn't see", () => {
    // Unseen mechs on the other side, over a few battles.
    for (let seed = 1; seed <= 4; seed += 1) {
      const { positions, steps } = watched(
        fought(seed, "brass", QUIET_LIEUTENANT)
      );
      positions.slice(1).forEach((p, i) => {
        expect(view(p.battle)).not.toBe(view(positions[i].battle));
      });
      // Your own moves are always steps of their own.
      steps.forEach((s, i) => {
        if (positions[i].battle.active === "player") expect(s).toHaveLength(1);
      });
    }
  });
});

describe("stepping", () => {
  const watch = watched(fought(14));
  const last = watch.positions.length - 1;

  it("goes from turn to turn and back", () => {
    expect(watch.turns[0]).toBe(0);
    let at = 0;
    const visited = [0];
    while (at < last) visited.push((at = nextTurn(watch, at)));
    expect(visited).toEqual([...watch.turns, last]);
    expect(nextTurn(watch, last)).toBe(last);
    while (at > 0)
      expect((at = previousTurn(watch, at))).toBe(
        watch.turns[watch.turns.indexOf(at)]
      );
    expect(previousTurn(watch, 0)).toBe(0);
    // Half way through a turn, back is that turn's start.
    const mid = watch.turns[2] + 1;
    expect(previousTurn(watch, mid)).toBe(watch.turns[2]);
  });

  it("turns alternate, yours first", () => {
    watch.turns.forEach((t, i) => {
      const { battle, step } = watch.positions[t];
      expect(step).toBe(0);
      expect(battle.active).toBe(i % 2 === 0 ? "player" : "enemy");
      expect(battle.round).toBe(Math.floor(i / 2) + 1);
    });
  });

  it("plays on only from your own turns", () => {
    expect(canPlayOn(watch.positions[0])).toBe(true);
    expect(canPlayOn(watch.positions[watch.turns[1]])).toBe(false);
    expect(canPlayOn(watch.positions[last])).toBe(false);
  });

  it("says where it is in plain words", () => {
    expect(placeWords(watch.positions[0])).toEqual({
      turn: "Round 1, your turn",
      move: "Start of the turn",
    });
    expect(placeWords(watch.positions[1]).move).toBe("After move 1");
    expect(placeWords(watch.positions[last]).move).toMatch(/Walker is down/);
  });
});
