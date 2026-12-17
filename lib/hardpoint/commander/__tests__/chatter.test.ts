import { battle } from "../../battle/testing/fixtures";
import type { BattleEvent, BattleState } from "../../battle/types";
import {
  MIN_ACTIONS_BETWEEN,
  QUIET,
  type ChatterState,
  defeatSpeech,
  defeatSpeeches,
  introLine,
  lineFor,
  nextLine,
  reactionFor,
  restingExpression,
  triggersFor,
  turnKey,
  victoryLine,
} from "../chatter";
import { COMMANDER_VOICES, TRIGGERS } from "../commanderLines";
import { LEADERS, OPPONENTS } from "../commanders";

const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

/**
 * The longest line that fits the speech bubble in two lines on a 375px
 * phone (the longest, 57 characters, measured in the browser in 0.13.2;
 * the bubble clamps to two lines past it).
 */
const MAX_CHARS = 60;

/** Lines that would tell the player what to do. */
const NUDGE =
  /\b(lane|slot|row)\s*\d|\byou should\b|\btry (to|attacking|hitting)\b|\b(attack|aim at|hit|target) (the|my|lane)\b|\bend (your )?turn\b|\bdeploy\b/i;

function state(patch: (s: BattleState) => void = () => {}): BattleState {
  const s = battle();
  patch(s);
  return s;
}

describe("commander lines", () => {
  it("has a voice for every commander and every faction leader", () => {
    expect(Object.keys(COMMANDER_VOICES).sort()).toEqual(
      OPPONENTS.map((c) => c.id).sort()
    );
    for (const leader of LEADERS) {
      expect(COMMANDER_VOICES[leader.id]).toBeDefined();
    }
  });

  it.each(OPPONENTS.map((c) => [c.id]))(
    "%s has 3+ distinct short lines for every trigger",
    (id) => {
      const voice = COMMANDER_VOICES[id];
      for (const trigger of TRIGGERS) {
        const lines = voice.lines[trigger];
        expect(lines.length).toBeGreaterThanOrEqual(3);
        expect(new Set(lines).size).toBe(lines.length);
        const offLength = lines.filter(
          (l) => words(l) < 4 || words(l) > 12 || l.length > MAX_CHARS
        );
        expect(offLength).toEqual([]);
      }
      for (const speech of defeatSpeeches(id)) {
        expect(speech.length).toBeGreaterThanOrEqual(2);
        expect(speech.length).toBeLessThanOrEqual(3);
      }
      expect(voice.victory.length).toBeGreaterThanOrEqual(3);
    }
  );

  it("enters with one of their intro lines", () => {
    for (const commander of OPPONENTS) {
      expect(COMMANDER_VOICES[commander.id].lines.intro).toContain(
        introLine(commander, 7)
      );
    }
  });

  it("never tells the player what to do", () => {
    const all = Object.values(COMMANDER_VOICES).flatMap((v) => [
      ...Object.values(v.lines).flat(),
      ...v.defeat,
      ...(v.moreDefeats ?? []).flat(),
      ...v.victory,
    ]);
    expect(all.filter((line) => NUDGE.test(line))).toEqual([]);
  });
});

describe("picking a line", () => {
  it("is the same for the same battle, round and trigger", () => {
    for (const c of OPPONENTS) {
      for (const trigger of TRIGGERS) {
        expect(lineFor(c.id, trigger, 1234, 3)).toBe(
          lineFor(c.id, trigger, 1234, 3)
        );
        expect(COMMANDER_VOICES[c.id].lines[trigger]).toContain(
          lineFor(c.id, trigger, 1234, 3)
        );
      }
      expect(victoryLine(c.id, 99)).toBe(victoryLine(c.id, 99));
      expect(defeatSpeech(c.id)).toBe(COMMANDER_VOICES[c.id].defeat);
    }
  });

  it("gives a lieutenant four last words before any comes round again", () => {
    for (const id of ["brix", "okoro", "rook", "harrow"] as const) {
      const heard = [0, 1, 2, 3].map((n) => defeatSpeech(id, n).join());
      expect(new Set(heard).size).toBe(4);
      expect(defeatSpeech(id, 4)).toBe(defeatSpeech(id, 0));
    }
  });

  it("varies with the seed and the round", () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 30; seed += 1) {
      seen.add(lineFor("brix", "intro", seed, 0));
      seen.add(lineFor("brix", "playerHitsWalker", 5, seed));
    }
    expect(seen.size).toBeGreaterThanOrEqual(6);
  });
});

describe("what a commander reacts to", () => {
  it("tells a scratch from a big hit, and skips an empty deck's damage", () => {
    const after = state();
    const hit = (damage: number): BattleEvent => ({
      type: "walkerHit",
      side: "enemy",
      damage,
      hull: 15,
    });
    expect(triggersFor([hit(2)], after)).toEqual(["playerHitsWalker"]);
    expect(triggersFor([hit(3)], after)).toEqual(["playerBigHit"]);
    expect(
      triggersFor(
        [{ type: "walkerHit", side: "player", damage: 4, hull: 16 }],
        after
      )
    ).toEqual(["theyHitWalkerHard"]);
    expect(
      triggersFor(
        [{ type: "walkerHit", side: "player", damage: 2, hull: 18 }],
        after
      )
    ).toEqual([]);
  });

  it("puts lost mechs first, and notices their Stalkers", () => {
    const events: BattleEvent[] = [
      { type: "walkerHit", side: "enemy", damage: 1, hull: 19 },
      { type: "reveal", side: "enemy", slot: 1, unit: "stalker" },
      { type: "destroy", side: "player", slot: 0, unit: "scout" },
      { type: "destroy", side: "enemy", slot: 2, unit: "brawler" },
    ];
    expect(triggersFor(events, state())).toEqual([
      "playerDestroysMech",
      "theyDestroyMech",
      "stalkerRevealed",
      "playerHitsWalker",
    ]);
    expect(
      triggersFor(
        [{ type: "reveal", side: "player", slot: 1, unit: "stalker" }],
        state()
      )
    ).toEqual([]);
    // A Shade hides the same way (0.14.0).
    expect(
      triggersFor(
        [{ type: "reveal", side: "enemy", slot: 1, unit: "shade" }],
        state()
      )
    ).toEqual(["stalkerRevealed"]);
  });

  it("raises a low Walker once a battle, ahead of everything", () => {
    const low = state((s) => {
      s.sides.enemy.walker = 4;
      s.sides.player.walker = 3;
    });
    const hit: BattleEvent = {
      type: "walkerHit",
      side: "enemy",
      damage: 2,
      hull: 4,
    };
    expect(triggersFor([hit], low)).toEqual([
      "lowHull",
      "playerLowHull",
      "playerHitsWalker",
    ]);
    expect(triggersFor([hit], low, ["lowHull", "playerLowHull"])).toEqual([
      "playerHitsWalker",
    ]);
  });

  it("notices a big order of yours, and brags about theirs (0.9.0)", () => {
    const played = (
      side: "player" | "enemy",
      unit: "scan" | "barrage"
    ): BattleEvent => ({
      type: "order",
      side,
      card: { uid: 1, unit },
      target: { kind: "lane", lane: 0 },
    });
    expect(triggersFor([played("player", "barrage")], state())).toEqual([
      "playerBigOrder",
    ]);
    // A cheap Scan of yours is no big deal.
    expect(triggersFor([played("player", "scan")], state())).toEqual([]);
    expect(triggersFor([played("enemy", "scan")], state())).toEqual([
      "theyOrder",
    ]);
    expect(reactionFor(["playerBigOrder"])).toBe("rattled");
    expect(reactionFor(["theyOrder"])).toBe("gloat");
  });

  it("always has a word for an Overdrive, rate limit or not (0.30.0)", () => {
    const used = (side: "player" | "enemy"): BattleEvent => ({
      type: "overdrive",
      side,
      faction: "brass",
    });
    expect(triggersFor([used("player")], state())).toEqual(["playerOverdrive"]);
    expect(triggersFor([used("enemy")], state())).toEqual(["theyOverdrive"]);
    const spoke: ChatterState = {
      lastAction: 4,
      lastTurn: "3:enemy",
      said: [],
    };
    expect(nextLine(spoke, ["theyOrder"], 5, "3:enemy").trigger).toBeNull();
    expect(nextLine(spoke, ["theyOverdrive"], 5, "3:enemy").trigger).toBe(
      "theyOverdrive"
    );
  });

  it("says nothing once the battle is won or lost", () => {
    const over = state((s) => {
      s.winner = "player";
    });
    expect(
      triggersFor(
        [{ type: "destroy", side: "enemy", slot: 0, unit: "scout" }],
        over
      )
    ).toEqual([]);
  });

  it("only sometimes fills the start of their turn, and never in round 1", () => {
    const starts = Array.from({ length: 40 }, (_, i) =>
      triggersFor(
        [{ type: "turnStart", side: "enemy", round: i + 1, power: 2 }],
        state()
      )
    );
    expect(starts[0]).toEqual([]);
    const idle = starts.filter((t) => t.includes("idle")).length;
    expect(idle).toBeGreaterThan(0);
    expect(idle).toBeLessThan(20);
  });
});

describe("faces", () => {
  it("rests smug, goes rattled when low, and reacts to blows", () => {
    expect(restingExpression(state())).toBe("smug");
    expect(
      restingExpression(
        state((s) => {
          s.sides.enemy.walker = 3;
        })
      )
    ).toBe("rattled");
    expect(
      restingExpression(
        state((s) => {
          s.winner = "player";
        })
      )
    ).toBe("defeated");
    expect(reactionFor(["playerBigHit"])).toBe("angry");
    expect(reactionFor(["theyDestroyMech"])).toBe("gloat");
    expect(reactionFor(["playerHitsWalker", "stalkerRevealed"])).toBeNull();
  });
});

describe("the rate limit", () => {
  it("allows one line per side's turn, and a gap between lines", () => {
    const turnA = turnKey(state());
    const turnB = turnKey(
      state((s) => {
        s.active = "enemy";
      })
    );
    let chat: ChatterState = QUIET;
    let said = nextLine(chat, ["playerHitsWalker"], 1, turnA);
    expect(said.trigger).toBe("playerHitsWalker");
    chat = said.state;
    // The same turn: quiet, however big the news.
    said = nextLine(chat, ["playerDestroysMech"], 4, turnA);
    expect(said.trigger).toBeNull();
    expect(said.state).toBe(chat);
    // Their turn, but straight after: still too soon.
    said = nextLine(
      chat,
      ["theyDestroyMech"],
      1 + MIN_ACTIONS_BETWEEN - 1,
      turnB
    );
    expect(said.trigger).toBeNull();
    said = nextLine(chat, ["theyDestroyMech"], 1 + MIN_ACTIONS_BETWEEN, turnB);
    expect(said.trigger).toBe("theyDestroyMech");
  });

  it("holds a once-a-battle line until it's said, then never again", () => {
    let chat: ChatterState = QUIET;
    const first = nextLine(
      chat,
      ["lowHull", "playerHitsWalker"],
      1,
      "2:player"
    );
    expect(first.trigger).toBe("lowHull");
    chat = first.state;
    expect(chat.said).toEqual(["lowHull"]);
    const later = nextLine(chat, ["playerHitsWalker"], 5, "3:player");
    expect(later.state.said).toEqual(["lowHull"]);
  });

  it("says nothing when nothing happened", () => {
    expect(nextLine(QUIET, [], 3, "1:player").trigger).toBeNull();
  });
});
