import { SEA_IDS, type SeaId } from "@/lib/tides-out/ids";
import {
  barNotes,
  DRAIN_TOP,
  FORM,
  FREE_BARS,
  harmony,
  type Note,
  readBar,
  readChord,
  type Song,
  songBars,
  STEPS,
  tagBars,
  tempoOf,
} from "../score";
import { THEMES } from "../tunes";

const SONGS: Song[] = ["title", "drain", "free", "job", "hurry", "garage"];
const each = SEA_IDS.map((sea) => [sea] as const);
const level = (notes: Note[]) => notes.reduce((sum, n) => sum + n.level, 0);

describe.each(each)("%s", (sea: SeaId) => {
  const theme = THEMES[sea];

  it("has bars that add up, a chord for each, and notes in reach", () => {
    for (const name of FORM) {
      const { chords, tune } = theme.sections[name];
      expect(tune).toHaveLength(chords.length);
      for (const bar of tune)
        for (const { midi } of readBar(bar)) {
          expect(midi).toBeGreaterThanOrEqual(43);
          expect(midi).toBeLessThanOrEqual(91);
        }
      for (const chord of chords) expect(() => readChord(chord)).not.toThrow();
    }
  });

  it("has sixteen steps in every drum and strum pattern", () => {
    for (const beat of [theme.beat, theme.bridgeBeat])
      for (const steps of Object.values(beat))
        expect(steps).toHaveLength(STEPS);
    expect(theme.chug).toHaveLength(STEPS);
    expect(theme.walk.split(" ")).toHaveLength(8);
    expect(theme.bridgeWalk.split(" ")).toHaveLength(8);
  });

  it("lands the tune on the chord more often than not", () => {
    for (const name of ["A", "A2", "B", "S"] as const) {
      const { chords, tune } = theme.sections[name];
      let on = 0;
      let all = 0;
      tune.forEach((bar, i) => {
        const chord = readChord(chords[i]);
        const tones = [chord.root, chord.third, chord.fifth, chord.seventh];
        for (const n of readBar(bar)) {
          if (n.length < 3 && n.step % 8) continue;
          all += n.length;
          if (tones.some((tone) => (n.midi - tone) % 12 === 0)) on += n.length;
        }
      });
      expect(on / all).toBeGreaterThan(0.6);
    }
  });

  it("plays every mood in reach, in time and at sane levels", () => {
    const isFine = (n: Note) =>
      n.step >= -0.2 &&
      n.step < STEPS &&
      n.length > 0 &&
      n.level > 0 &&
      n.level <= 1.2 &&
      (n.part !== "bass" || (n.midi >= 32 && n.midi <= 62)) &&
      n.midi <= 96;
    for (const song of SONGS)
      for (let bar = 0; bar < songBars(sea); bar += 1)
        expect(barNotes(sea, song, bar).filter((n) => !isFine(n))).toEqual([]);
  });

  it("is busy for a job, light for a drive, and rests", () => {
    const bars = Array.from({ length: FREE_BARS }, (_, bar) =>
      barNotes(sea, "free", bar)
    );
    const busy = Array.from({ length: FREE_BARS }, (_, bar) =>
      barNotes(sea, "job", bar + 4)
    );
    expect(level(busy.flat())).toBeGreaterThan(2 * level(bars.flat()));
    expect(bars.filter((notes) => notes.length === 0).length).toBeGreaterThan(
      1
    );
  });

  it("hurries with the same tune, up a tone and faster", () => {
    const lead = (song: Song) =>
      barNotes(sea, song, 5)
        .filter((n) => n.part === "lead" || n.part === "sig")
        .map((n) => n.midi);
    expect(lead("hurry")).toEqual(lead("job").map((midi) => midi + 2));
    expect(tempoOf(sea, "hurry")).toBeGreaterThan(tempoOf(sea, "job"));
  });

  it("climbs all through the drain, then holds", () => {
    const loud = Array.from({ length: 10 }, (_, bar) =>
      level(barNotes(sea, "drain", bar))
    );
    for (let bar = 1; bar <= DRAIN_TOP; bar += 1)
      expect(loud[bar]).toBeGreaterThan(loud[bar - 1]);
    expect(Math.abs(loud[9] - loud[DRAIN_TOP]) / loud[9]).toBeLessThan(0.1);
  });

  it("ends a win on its own key, and a nearly too", () => {
    for (const kind of ["win", "nearly"] as const) {
      const last = tagBars(sea, kind)
        .flat()
        .filter((n) => n.part === "bass");
      expect(Math.abs(last[last.length - 1].midi - theme.tonic) % 12).toBe(0);
    }
  });

  it("sings along in the scale", () => {
    for (let up = 0; up < 12; up += 1) {
      const above = harmony(theme, theme.tonic + up);
      expect(theme.scale).toContain((above - theme.tonic) % 12);
    }
  });
});

it("gives every sea its own tune, key or pace, and signature", () => {
  const shapes = SEA_IDS.map((sea) => {
    const notes = THEMES[sea].sections.A.tune.flatMap(readBar);
    return notes
      .slice(1, 12)
      .map((n, i) => n.midi - notes[i].midi)
      .join(",");
  });
  expect(new Set(shapes).size).toBe(SEA_IDS.length);
  expect(new Set(SEA_IDS.map((sea) => THEMES[sea].signature)).size).toBe(5);
  expect(new Set(SEA_IDS.map((sea) => THEMES[sea].bpm)).size).toBe(5);
});

it("refuses a bar that doesn't add up", () => {
  expect(() => readBar("E4:8 r:4")).toThrow();
  expect(() => readBar("H4:16")).toThrow();
});
