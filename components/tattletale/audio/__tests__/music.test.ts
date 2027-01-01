import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { barOf, bpmOf, into, type Moment, type Where } from "../music/arrange";
import { Conductor, type Played } from "../music/conductor";
import kit from "../music/kit.json";
import { type Note, type Voice } from "../music/notes";
import { cutFor, lateness, SEATS } from "../music/player";
import { type Cue, stingOf } from "../music/stings";
import { BARS, inMajor, SECTIONS, THEME } from "../music/tune";

const MOMENTS: readonly Exclude<Moment, "off">[] = [
  "title",
  "plan",
  "count",
  "hunt",
  "chase",
  "tell",
  "won",
  "lost",
];
const CUES: readonly Cue[] = [
  "poke",
  "hunt",
  "wrong",
  "wrongFar",
  "doubt",
  "gasp",
  "lost",
  "chime",
  "phew",
  "home",
  "kettle",
  "caught",
];
const where = (more: Partial<Where> = {}): Where => ({
  moment: "hunt",
  section: "theme",
  bar: 0,
  turn: 0,
  heat: 0,
  climb: 0,
  hand: { lead: 0, comp: 0, walk: 0, nag: 0 },
  key: 0,
  bpm: 120,
  swing: 0.64,
  ...more,
});
/** A section's worth, at one heat. */
const section = (more: Partial<Where>): Note[] =>
  Array.from({ length: BARS }, (_, bar) =>
    barOf(where({ ...more, bar }))
  ).flat();
const voices = (notes: readonly Note[]): Set<Voice> =>
  new Set(notes.map((n) => n.voice));

describe("the tune", () => {
  it.each(Object.entries(SECTIONS))("%s is whole bars that fit", (_, s) => {
    expect(s.tune).toHaveLength(BARS);
    expect(s.ground).toHaveLength(BARS);
    for (const bar of s.tune)
      bar.forEach(([at, , long], i) => {
        expect(at).toBeGreaterThanOrEqual(i === 0 ? 0 : bar[i - 1][0] + 1);
        expect(long).toBeGreaterThan(0);
        // Nobody sings two notes at once.
        if (bar[i + 1]) expect(at + long).toBeLessThanOrEqual(bar[i + 1][0]);
      });
  });

  it("is the playground taunt, in the minor and then for real", () => {
    const steps = (tune: typeof THEME) => {
      const notes = [...tune[0], tune[1][0]].map(([, n]) => n);
      return notes.map((n) => n - notes[0]);
    };
    expect(steps(THEME)).toEqual([0, 0, -4, 1, 0, -4]);
    expect(steps(inMajor(THEME))).toEqual([0, 0, -3, 2, 0, -3]);
  });

  it.each(Object.entries(SECTIONS))(
    "%s never leans on a note a semitone over its chord",
    (_, s) => {
      s.tune.forEach((bar, b) => {
        for (const [at, midi, long] of bar) {
          if (long < 2) continue;
          const halves = [at, at + long - 0.5].map((e) => (e < 4 ? 0 : 1));
          for (const half of new Set(halves))
            for (const n of s.ground[b].chords[half])
              expect([`bar ${b + 1}`, (midi - n) % 12]).not.toEqual([
                `bar ${b + 1}`,
                1,
              ]);
        }
      });
    }
  );
});

describe("the arrangement", () => {
  it.each(MOMENTS)("%s has something to play in every bar", (moment) => {
    for (const heat of [0, 0.3, 0.6, 0.9, 1])
      for (let bar = 0; bar < BARS; bar += 1) {
        const notes = barOf(where({ moment, heat, bar, climb: heat }));
        expect(voices(notes)).toContain("bass");
        for (const n of notes) {
          expect(n.at).toBeGreaterThanOrEqual(0);
          expect(n.at).toBeLessThan(4);
          expect(n.long).toBeGreaterThan(0);
          expect(n.loud).toBeGreaterThan(0);
          expect(n.loud).toBeLessThanOrEqual(1.15);
        }
      }
  });

  it("grows: more notes, more players and more hurry the nearer she is", () => {
    // Nose to nose the cymbal steps out again, so the last is not the busiest.
    const at = [0, 0.3, 0.6, 0.8, 1].map((heat) => section({ heat }));
    const counts = at.map((n) => n.length);
    expect([...counts].sort((a, b) => a - b)).toEqual(counts);
    expect(counts[4]).toBeGreaterThan(counts[0] * 3);
    expect(at[0].every((n) => n.voice !== "kick" && n.voice !== "brush")).toBe(
      true
    );
    expect(voices(at[2])).toContain("kick");
    expect(voices(at[4])).toContain("trem");
    expect(voices(at[3])).not.toEqual(voices(at[2]));
    expect(bpmOf("hunt", 1, 0)).toBeGreaterThan(bpmOf("hunt", 0, 0) + 20);
    expect(bpmOf("chase", 0, 0)).toBeGreaterThan(bpmOf("hunt", 1, 0) + 30);
  });

  it("always has the bass and the snaps, so it is always the same piece", () => {
    for (let heat = 0; heat <= 1; heat += 0.05) {
      const v = voices(section({ heat }));
      expect(v).toContain("bass");
      expect(v).toContain("snap");
      expect(v).toContain("clock");
    }
  });

  it("lets layers in by degrees", () => {
    expect(into(0.3, 0.4)).toBe(0);
    expect(into(0.47, 0.4)).toBeCloseTo(0.5);
    expect(into(0.9, 0.4)).toBe(1);
  });

  it("has no clock before anybody counts", () => {
    expect(voices(section({ moment: "plan" }))).not.toContain("clock");
  });
});

/** Runs a band for a while, as the game does. */
function run(
  band: Conductor,
  secs: number,
  at: (t: number) => void = () => undefined
): { played: Played[]; heats: number[] } {
  const played: Played[] = [];
  const heats: number[] = [];
  for (let t = 0; t < secs; t += 0.06) {
    at(t);
    if (band.cut !== null) {
      const { cut } = band;
      for (let i = played.length - 1; i >= 0; i -= 1)
        if (played[i].t >= cut) played.splice(i, 1);
      band.cut = null;
    }
    played.push(...band.next(t, t + 0.22));
    heats.push(band.heat);
  }
  return { played, heats };
}
/** Does `then` the first time the clock passes `when`. */
const once = (when: number, then: () => void) => {
  let isDone = false;
  return (t: number) => {
    if (isDone || t < when) return;
    isDone = true;
    then();
  };
};

describe("the conductor", () => {
  it("keeps an even beat, and never plays a beat twice", () => {
    const band = new Conductor(4);
    band.play("hunt", 0);
    const { played } = run(band, 30);
    const snaps = played.filter((p) => p.note.voice === "snap").map((p) => p.t);
    expect(snaps.length).toBeGreaterThan(24);
    for (let i = 1; i < snaps.length; i += 1)
      expect(snaps[i] - snaps[i - 1]).toBeCloseTo(120 / 112, 2);
  });

  it("warms in a beat or two and cools more slowly, with no jumps", () => {
    const band = new Conductor(1);
    band.play("hunt", 0);
    const hot = once(5, () => band.feel(1));
    const cold = once(12, () => band.feel(0.05));
    const { heats } = run(band, 20, (t) => {
      hot(t);
      cold(t);
    });
    const at = (t: number) => heats[Math.round(t / 0.06)];
    expect(at(4.9)).toBeLessThan(0.05);
    expect(at(6.2)).toBeGreaterThan(0.8);
    expect(at(13)).toBeGreaterThan(0.2);
    expect(at(17)).toBeLessThan(0.15);
  });

  it("says when she has gone", () => {
    const band = new Conductor(1);
    band.play("hunt", 0);
    const hot = once(1, () => band.feel(0.8));
    const cold = once(6, () => band.feel(0));
    const { played } = run(band, 14, (t) => {
      hot(t);
      cold(t);
    });
    expect(
      played.some((p) => p.note.way === "fall" && p.note.voice === "reed")
    ).toBe(true);
  });

  it("stops dead for the poke, then laughs", () => {
    const band = new Conductor(2);
    band.play("hunt", 0);
    band.feel(0.95);
    const poke = once(6, () => band.cue("poke", 6));
    const wrong = once(6.55, () => band.cue("wrong", 6.55));
    const { played } = run(band, 12, (t) => {
      poke(t);
      wrong(t);
    });
    expect(played.filter((p) => p.t > 6.07 && p.t < 6.55)).toHaveLength(0);
    expect(played.some((p) => p.t >= 6.55 && p.t < 7)).toBe(true);
  });

  it("doesn't stop for a poke at something in another room", () => {
    const band = new Conductor(2);
    band.play("hunt", 0);
    band.feel(0.2);
    const poke = once(6, () => band.cue("poke", 6));
    const { played } = run(band, 8, poke);
    expect(played.some((p) => p.t > 6.1 && p.t < 6.6)).toBe(true);
  });

  it("starts the chase the moment the gasp ends", () => {
    const band = new Conductor(3);
    band.play("hunt", 0);
    const gasp = once(5, () => {
      band.cue("gasp", 5, 0.9);
      band.play("chase", 5);
    });
    const { played } = run(band, 9, gasp);
    const kicks = played
      .filter((p) => p.note.voice === "kick" && p.t > 5.5)
      .map((p) => p.t);
    expect(kicks[0]).toBeCloseTo(5.93, 1);
    expect(kicks[1] - kicks[0]).toBeLessThan(0.34);
  });

  it("slides from a chase back into hiding, as often as she loses you", () => {
    const band = new Conductor(9);
    band.play("hunt", 0);
    band.feel(0.8);
    const acts = [0, 1, 2].flatMap((n) => [
      once(4 + n * 12, () => {
        band.cue("gasp", 4 + n * 12, 0.8);
        band.play("chase", 4 + n * 12);
        band.feel(0.9);
      }),
      once(10 + n * 12, () => {
        band.cue("lost", 10 + n * 12);
        band.play("hunt", 10 + n * 12);
        band.feel(0.1);
      }),
    ]);
    const { played, heats } = run(band, 40, (t) => acts.forEach((f) => f(t)));
    for (let n = 0; n < 3; n += 1) {
      const busy = (from: number) =>
        played.filter((p) => p.t >= from && p.t < from + 2).length;
      expect(busy(7 + n * 12)).toBeGreaterThan(busy(13.5 + n * 12) * 2);
      expect(heats[Math.round((15 + n * 12) / 0.06)]).toBeLessThan(0.2);
    }
  });

  it("ends when the round does, and waits", () => {
    const band = new Conductor(3);
    band.play("hunt", 0);
    const home = once(5, () => band.cue("home", 5));
    const { played } = run(band, 12, home);
    expect(Math.max(...played.map((p) => p.t))).toBeLessThan(8);
  });

  it("carries on after a sleep, and on a new clock", () => {
    const band = new Conductor(3);
    band.play("title", 0);
    band.next(0, 1);
    const late = band.next(60, 60.3);
    expect(late.length).toBeGreaterThan(0);
    expect(late.length).toBeLessThan(40);
    band.reseat(0);
    expect(band.next(0, 0.3).length).toBeGreaterThan(0);
  });

  it("doesn't play ten rounds alike", () => {
    const band = new Conductor(77);
    const rounds = Array.from({ length: 10 }, () => {
      band.play("count", 0);
      band.next(0, 1);
      band.play("hunt", 0);
      band.reseat(0);
      return run(band, 20)
        .played.filter((p) => !["snap", "clock"].includes(p.note.voice))
        .map((p) => `${p.note.voice}${p.note.midi}@${p.t.toFixed(1)}`)
        .join(" ");
    });
    expect(new Set(rounds).size).toBeGreaterThanOrEqual(9);
  });
});

describe("the instruments", () => {
  it("come in one small file, with the list of what is in it", () => {
    const file = join(process.cwd(), "public", kit.file);
    expect(existsSync(file)).toBe(true);
    expect(statSync(file).size).toBeLessThan(1.5 * 1024 * 1024);
    expect(Object.keys(SEATS).sort()).toEqual(Object.keys(kit.cuts).sort());
  });

  it("are never stretched so far that they sound like toys", () => {
    const all: Note[] = [];
    for (const moment of MOMENTS)
      for (const id of Object.keys(SECTIONS) as (keyof typeof SECTIONS)[])
        for (const heat of [0, 0.5, 0.8, 1])
          for (let lead = 0; lead < 4; lead += 1)
            all.push(
              ...section({
                moment,
                section: id,
                heat,
                climb: heat,
                turn: lead,
                key: moment === "chase" ? 4 : 0,
                hand: { lead, comp: lead, walk: lead % 3, nag: lead % 3 },
              })
            );
    for (const cue of CUES)
      for (let n = 0; n < 3; n += 1) all.push(...stingOf(cue, n).notes);
    for (const n of all) {
      if (n.voice === "clock") continue;
      for (const turn of [0, 1]) {
        const { rate } = cutFor(n.voice, n.midi, turn);
        expect([n.voice, n.midi, rate > 0.63 && rate < 1.6]).toEqual([
          n.voice,
          n.midi,
          true,
        ]);
      }
    }
  });

  it("know how late each browser's decoder is", () => {
    const data = new Float32Array(48000);
    data[Math.round(48000 * 0.072)] = 0.8;
    expect(lateness(data, 48000)).toBeCloseTo(0.022, 3);
    expect(lateness(new Float32Array(48000), 48000)).toBe(0);
  });
});
