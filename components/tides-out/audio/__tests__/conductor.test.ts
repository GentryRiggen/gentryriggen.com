import { createConductor, type Cue, LAND_S } from "../conductor";
import { barNotes, tempoOf } from "../score";

type Played = Extract<Cue, { type: "note" }>;

/** Runs the band from `from` to `to` in small ticks. */
function run(c: ReturnType<typeof createConductor>, from: number, to: number) {
  const cues: Cue[] = [];
  for (let now = from; now < to; now += 0.06)
    cues.push(...c.take(now, now + 0.4));
  return cues;
}
const notes = (cues: Cue[]) =>
  cues.filter((cue): cue is Played => cue.type === "note");

describe("the conductor", () => {
  it("starts at once and plays every note once, in order", () => {
    const c = createConductor();
    c.music("job", "coral", 1);
    const bar = 240 / tempoOf("coral", "job");
    const cues = notes(run(c, 1, 1 + bar * 4));
    const first = barNotes("coral", "job", 0);
    const inFirst = cues.filter((cue) => cue.time < 1 + LAND_S + bar - 0.01);
    expect(inFirst).toHaveLength(first.length);
    expect(Math.min(...cues.map((cue) => cue.time))).toBeCloseTo(1 + LAND_S);
    for (let i = 1; i < cues.length; i += 1)
      expect(cues[i].time).toBeGreaterThanOrEqual(cues[i - 1].time - 0.06);
  });

  it("waits for the bar line to change mood, and never cuts", () => {
    const c = createConductor();
    c.music("free", "wrecks", 0);
    run(c, 0, 1);
    const bar = 240 / tempoOf("wrecks", "free");
    c.music("job", "wrecks", 1);
    const cues = run(c, 1.02, bar + 1);
    expect(cues.some((cue) => cue.type === "cut")).toBe(false);
    const kick = notes(cues).filter((cue) => cue.time > bar + LAND_S - 0.01);
    expect(kick[0].time).toBeCloseTo(bar + LAND_S, 1);
    expect(c.state()?.song).toBe("job");
  });

  it("keeps its place in the song when time runs short", () => {
    const c = createConductor();
    c.music("job", "ice", 0);
    run(c, 0, 10);
    const before = c.state()!.bar;
    c.music("hurry", "ice", 10);
    run(c, 10, 12);
    expect(c.state()).toMatchObject({ song: "hurry" });
    expect(c.state()!.bar).toBeGreaterThan(before);
  });

  it("lands the drain on the next mood at once, with a crash", () => {
    const c = createConductor();
    c.music("drain", "trench", 0);
    run(c, 0, 5);
    c.music("free", "trench", 5);
    const cues = run(c, 5, 6);
    expect(cues[0]).toMatchObject({ type: "cut" });
    expect(cues[0].time).toBeCloseTo(5 + LAND_S);
    const crash = notes(cues).find((cue) => cue.note.voice === "crash");
    expect(crash?.time).toBeCloseTo(5 + LAND_S);
  });

  it("cuts to a tag, rests, and starts again when asked for the same", () => {
    const c = createConductor();
    c.music("job", "smokers", 0);
    run(c, 0, 4);
    c.tag("win", "smokers", 4);
    const tag = run(c, 4, 20);
    expect(tag[0].type).toBe("cut");
    expect(c.state()).toBeNull();
    expect(Math.max(...tag.map((cue) => cue.time))).toBeLessThan(12);
    c.music("job", "smokers", 20);
    expect(notes(run(c, 20, 21)).length).toBeGreaterThan(5);
    expect(c.state()).toMatchObject({ song: "job" });
  });

  it("changes nothing when told the same thing again", () => {
    const c = createConductor();
    c.music("job", "coral", 0);
    run(c, 0, 3);
    const { bar } = c.state()!;
    for (let i = 0; i < 20; i += 1) c.music("job", "coral", 3);
    expect(run(c, 3, 3.1).some((cue) => cue.type === "cut")).toBe(false);
    expect(c.state()!.bar).toBeGreaterThanOrEqual(bar);
  });

  it("stops at a bar line", () => {
    const c = createConductor();
    c.music("garage", "coral", 0);
    run(c, 0, 1);
    c.music("off", "coral", 1);
    run(c, 1, 8);
    expect(c.state()).toBeNull();
  });

  it("does not hurry to catch up after a long hitch", () => {
    const c = createConductor();
    c.music("job", "coral", 0);
    run(c, 0, 2);
    const cues = notes(c.take(9, 9.4));
    expect(cues.length).toBeLessThan(60);
    for (const cue of cues) expect(cue.time).toBeGreaterThan(8.8);
  });
});
