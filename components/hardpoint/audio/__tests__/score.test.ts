import { FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { drillMatch } from "@/lib/hardpoint/drills/drills";
import { lateness } from "../conductor";
import { GROOVES } from "../grooves";
import { majorOf, MOTIFS } from "../motifs";
import {
  type BarContext,
  battleBar,
  fanfarePhrase,
  hz,
  KEY,
  LOOP_BARS,
  MENU_BARS,
  overdrivePhrase,
  type Piece,
  pieceBar,
  RESULT_BARS,
  resultBar,
  type ScoreMood,
  type ScoreNote,
  SECTION_BARS,
  STEPS,
  tempoOf,
  wreckPhrase,
} from "../score";
import { scoreFor } from "../scoreFor";

const MOODS: readonly ScoreMood[] = ["menu", "battle", "burning", "desperate"];
const FIGHTING = ["battle", "burning", "desperate"] as const;
const PIECES: readonly Piece[] = [
  "menu",
  "arrival",
  "battle",
  "victory",
  "defeat",
];
const at = (key: FactionId, own: FactionId = key): BarContext => ({
  key,
  own,
});
const THEME_VOICES = new Set(["horn", "rattle", "glass", "signal"]);

function expectPlayable(notes: readonly ScoreNote[], bars = 2) {
  for (const note of notes) {
    expect(note.at).toBeGreaterThanOrEqual(0);
    expect(note.at + note.length).toBeLessThanOrEqual(STEPS * bars);
    expect(note.level).toBeGreaterThan(0);
    expect(note.level).toBeLessThanOrEqual(1);
    if (note.pan !== undefined) expect(Math.abs(note.pan)).toBeLessThan(1);
    if (note.freq > 0) {
      expect(note.freq).toBeGreaterThan(40);
      expect(note.freq).toBeLessThan(2000);
    }
  }
}

describe("the score", () => {
  it("keeps every note in its bar and in a range speakers can play", () => {
    for (const key of FACTION_IDS)
      for (const own of FACTION_IDS)
        for (const piece of PIECES)
          for (const mood of piece === "battle"
            ? FIGHTING
            : (["menu"] as const))
            for (let bar = 0; bar < LOOP_BARS + 2; bar += 1) {
              const notes = pieceBar(piece, bar, mood, {
                ...at(key, own),
                edge: bar % 3 === 0 ? "you" : "them",
              });
              expectPlayable(notes);
              // A long note may ring on, but none starts a bar late.
              for (const note of notes) expect(note.at).toBeLessThan(STEPS);
            }
  });

  it("gains instruments as a battle gets worse, whoever you fly as", () => {
    for (const own of FACTION_IDS) {
      const sets = FIGHTING.map((mood) => {
        const all = new Set<string>();
        for (let bar = 0; bar < LOOP_BARS; bar += 1)
          for (const note of battleBar(bar, mood, at("brass", own)))
            all.add(note.instrument);
        return all;
      });
      for (let n = 1; n < sets.length; n += 1) {
        expect(sets[n].size).toBeGreaterThan(sets[n - 1].size);
        for (const instrument of sets[n - 1])
          expect(sets[n].has(instrument)).toBe(true);
      }
    }
  });

  it("gets busier as it burns: more hits in every bar", () => {
    for (const own of FACTION_IDS) {
      const hits = FIGHTING.map((mood) => {
        let count = 0;
        for (let bar = 0; bar < LOOP_BARS; bar += 1)
          count += battleBar(bar, mood, at("quiet", own)).length;
        return count;
      });
      expect(hits).toEqual([...hits].sort((a, b) => a - b));
      expect(new Set(hits).size).toBe(FIGHTING.length);
    }
  });

  it("loops: every other time round the themes trade places", () => {
    const loop = (bar: number) =>
      battleBar(bar, "burning", at("quiet", "brass"));
    expect(loop(3 + LOOP_BARS * 2)).toEqual(loop(3));
    const voices = (bar: number) =>
      loop(bar)
        .filter((n) => THEME_VOICES.has(n.instrument))
        .map((n) => n.instrument);
    expect(voices(16)).toContain("glass");
    expect(voices(16 + LOOP_BARS)).toContain("horn");
  });

  it("states their theme first, then yours", () => {
    const notes = (bar: number) =>
      battleBar(bar, "battle", at("overwatch", "rattlers")).map(
        (n) => n.instrument
      );
    expect(notes(0)).toContain("signal");
    expect(notes(0)).not.toContain("rattle");
    expect(notes(4)).toContain("rattle");
    // The tune's sections leave the themes out.
    expect(notes(SECTION_BARS)).not.toContain("signal");
    expect(notes(SECTION_BARS)).toContain("lead");
  });

  it("rolls the drums into each new section once it burns", () => {
    for (const own of FACTION_IDS) {
      const fill = (mood: "battle" | "burning", bar: number) => {
        const notes = battleBar(bar, mood, at("brass", own));
        return GROOVES[own].fill.every(([drum, step]) =>
          notes.some((n) => n.instrument === drum && n.at === step)
        );
      };
      expect(fill("burning", SECTION_BARS - 1)).toBe(true);
      expect(fill("battle", SECTION_BARS - 1)).toBe(false);
      // The last section rolls into the top even in a calm fight.
      expect(fill("battle", LOOP_BARS - 1)).toBe(true);
    }
  });

  it("rises into the top of the loop once it burns, and drops on it", () => {
    const last = battleBar(LOOP_BARS - 1, "burning", at("brass", "quiet"));
    expect(last.some((n) => n.instrument === "riser")).toBe(true);
    const top = battleBar(LOOP_BARS, "burning", at("brass", "quiet"));
    expect(top.map((n) => n.instrument)).toEqual(
      expect.arrayContaining(["boom", "crash", "kick"])
    );
  });

  it("plays your groove in their key", () => {
    const notes = battleBar(1, "battle", at("overwatch", "rattlers"));
    expect(new Set(notes.map((n) => n.kit))).toEqual(new Set(["rattlers"]));
    const pads = notes.filter((n) => n.instrument === "pad");
    expect(Math.min(...pads.map((n) => n.freq))).toBeCloseTo(
      hz(KEY.overwatch + 12)
    );
  });

  it("has a heart under it only when your Walker is the one going", () => {
    const hearts = (mood: "battle" | "burning", edge: "you" | "them" | null) =>
      battleBar(1, mood, { ...at("brass"), edge }).filter(
        (n) => n.instrument === "heart"
      ).length;
    expect(hearts("burning", "you")).toBeGreaterThan(0);
    expect(hearts("burning", "them")).toBe(0);
    expect(hearts("battle", "you")).toBe(0);
  });

  it("plays the hangar in your key, with your theme on the music box", () => {
    const notes = pieceBar("menu", 0, "menu", at("brass", "quiet"));
    // The top of the loop is only the music box; the beat comes in after.
    expect(notes.some((n) => n.instrument === "kick")).toBe(false);
    expect(
      pieceBar("menu", 2, "menu", at("brass", "quiet")).some(
        (n) => n.instrument === "kick"
      )
    ).toBe(true);
    const lowest = Math.min(
      ...notes.filter((n) => n.instrument === "pad").map((n) => n.freq)
    );
    expect(lowest).toBeCloseTo(hz(KEY.quiet + 12));
    expect(pieceBar("menu", MENU_BARS, "menu", at("brass"))).toEqual(
      pieceBar("menu", 0, "menu", at("brass"))
    );
  });

  it("turns your theme major for a win, and lets the result end", () => {
    for (const own of FACTION_IDS) {
      const key = KEY[own];
      const theme = [0, 1]
        .flatMap((bar) => resultBar(bar, true, at("brass", own)))
        .filter((n) => n.instrument === MOTIFS[own].voice);
      expect(theme.length).toBeGreaterThan(0);
      for (const note of theme) {
        const over = Math.round(12 * Math.log2(note.freq / hz(key)));
        expect([3, 8].includes(((over % 12) + 12) % 12)).toBe(false);
      }
    }
    expect(resultBar(RESULT_BARS - 1, false, at("brass"))).toEqual([]);
    expect([3, 5, 8, 10, 15].map(majorOf)).toEqual([4, 5, 9, 11, 16]);
  });

  it("gives every faction its own theme that fits in two bars", () => {
    const shapes = FACTION_IDS.map((f) => {
      for (const [step, , length] of MOTIFS[f].notes) {
        expect(step).toBeGreaterThanOrEqual(0);
        expect(step + length).toBeLessThanOrEqual(STEPS * 2);
      }
      return MOTIFS[f].notes.map((n) => n.join()).join(";");
    });
    expect(new Set(shapes).size).toBe(FACTION_IDS.length);
    expect(new Set(FACTION_IDS.map((f) => MOTIFS[f].voice)).size).toBe(
      FACTION_IDS.length
    );
  });

  it("keeps the cues' phrases playable too", () => {
    const chord = { root: 0, third: 3 } as const;
    for (const f of FACTION_IDS) {
      expectPlayable(overdrivePhrase(f, "overwatch", chord));
      expectPlayable(fanfarePhrase(f, true), 3);
      expectPlayable(wreckPhrase(f, chord, 3));
    }
  });
});

describe("the beat", () => {
  it("is a different one for every faction", () => {
    const kicks = FACTION_IDS.map((faction) =>
      battleBar(1, "battle", at(faction))
        .filter((n) => n.instrument === "kick")
        .map((n) => n.at)
        .join()
    );
    expect(new Set(kicks).size).toBe(FACTION_IDS.length);
  });

  it("never hits the same drum twice at once", () => {
    for (const faction of FACTION_IDS)
      for (let bar = 0; bar < LOOP_BARS; bar += 1) {
        const hits = battleBar(bar, "desperate", {
          ...at(faction),
          isDrop: true,
          edge: "you",
        })
          .filter((n) => n.freq === 0)
          .map((n) => `${n.instrument}@${n.at}`);
        expect(hits).toHaveLength(new Set(hits).size);
      }
  });

  it("swings the odd steps", () => {
    expect([0, 1, 2, 3].map((s) => lateness(s, 0.06))).toEqual([
      0, 0.06, 0, 0.06,
    ]);
  });

  it("goes at your faction's own tempo, leaning on a little as it burns", () => {
    const tempos = FACTION_IDS.map((own) =>
      tempoOf("battle", "battle", { key: "brass", own })
    );
    expect(new Set(tempos).size).toBe(FACTION_IDS.length);
    for (const own of FACTION_IDS) {
      const fight = MOODS.slice(1).map((mood) =>
        tempoOf("battle", mood, { key: "quiet", own })
      );
      expect(fight).toEqual([...fight].sort((a, b) => a - b));
      expect(fight[2] - fight[0]).toBeGreaterThan(0);
      expect(fight[2] - fight[0]).toBeLessThanOrEqual(6);
      expect(fight[0]).toBeGreaterThanOrEqual(90);
      expect(fight[2]).toBeLessThanOrEqual(180);
      // The hangar is slower than any fight.
      expect(tempoOf("menu", "menu", { key: own, own })).toBeLessThan(fight[0]);
    }
    // An arrival goes at theirs.
    expect(
      tempoOf("arrival", "battle", { key: "rattlers", own: "brass" })
    ).toBe(GROOVES.rattlers.tempo);
  });
});

describe("scoreFor", () => {
  const match = drillMatch(1, 0, "brass");
  const hurt = (walker: number, theirs = 20) => ({
    ...match,
    battle: {
      ...match.battle,
      sides: {
        ...match.battle.sides,
        player: { ...match.battle.sides.player, walker, walkerMax: 20 },
        enemy: { ...match.battle.sides.enemy, walker: theirs, walkerMax: 20 },
      },
    },
  });

  it("plays the hangar in your key off the board", () => {
    expect(scoreFor(null, "quiet")).toEqual({
      mood: "menu",
      faction: "quiet",
      own: "quiet",
    });
  });

  it("holds a decided battle rather than dropping to the hangar", () => {
    const won = { ...match, battle: { ...match.battle, winner: "player" } };
    const setting = scoreFor(won as typeof match, "brass", {
      isArrival: true,
    });
    expect(setting.outcome).toBe("won");
    expect(setting.mood).toBe("battle");
    expect(setting.isArrival).toBe(false);
  });

  it("rises with the worst Walker, and knows whose it is", () => {
    expect([20, 8, 3].map((n) => scoreFor(hurt(n), "brass").mood)).toEqual([
      "battle",
      "burning",
      "desperate",
    ]);
    expect(scoreFor(hurt(3), "brass").edge).toBe("you");
    expect(scoreFor(hurt(20, 3), "brass").edge).toBe("them");
    expect(scoreFor(hurt(20), "brass").edge).toBeNull();
  });

  it("marks the arrival before Fight", () => {
    expect(scoreFor(match, "brass", { isArrival: true }).isArrival).toBe(true);
  });
});
