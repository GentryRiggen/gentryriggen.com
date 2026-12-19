import {
  type Conductor,
  createConductor,
  LAND_S,
  LEVEL,
  type Performance,
  type ScoreSetting,
  SILENCE_S,
} from "../conductor";
import {
  RESULT_BARS,
  RESULT_TEMPO,
  type ScoreMood,
  STEPS,
  stepSeconds,
  tempoOf,
} from "../score";

const battle: ScoreSetting = {
  mood: "battle",
  faction: "rattlers",
  own: "brass",
};
/** The battle's tempo at `mood`: your groove's (Brass, here). */
const TEMPO = (mood: ScoreMood) =>
  tempoOf("battle", mood, { key: "rattlers", own: "brass" });
const TICK = 0.06;
const AHEAD = 0.3;

/** Plays from `from` to `to` the way the live player does. */
function run(conductor: Conductor, from: number, to: number): Performance[] {
  const out: Performance[] = [];
  for (let t = from; t < to; t += TICK)
    out.push(...conductor.play(t, t + AHEAD));
  return out;
}
const notesOf = (done: Performance[]) =>
  done.flatMap((p) => (p.type === "note" ? [p] : []));

function started(setting: ScoreSetting = battle) {
  const conductor = createConductor(setting);
  conductor.restart(0);
  return conductor;
}

describe("the conductor", () => {
  it("fades in from the top on a start", () => {
    const conductor = started();
    const done = run(conductor, 0, 1);
    expect(done[0]).toMatchObject({ type: "release" });
    const bed = done.filter((p) => p.type === "level" && p.layer === "bed");
    expect(bed[0]).toMatchObject({ value: 0.0001 });
    expect(bed[1]).toMatchObject({ time: 0.1 });
    expect(Math.min(...notesOf(done).map((n) => n.time))).toBeCloseTo(0.1);
  });

  it("rises into the bar line to change mood, and drops it with a boom", () => {
    const conductor = started();
    const bar = STEPS * stepSeconds(TEMPO("battle"));
    run(conductor, 0, 1);
    conductor.set({ ...battle, mood: "burning" }, 1);
    const done = run(conductor, 1, bar * 2);
    // The rest of this bar rises: air rushing up, a snare roll.
    const riser = notesOf(done).find((n) => n.note.instrument === "riser");
    expect(riser!.time).toBeGreaterThan(1);
    expect(riser!.time).toBeLessThan(bar + 0.1);
    // Burning brings the figure underneath in: not before the next bar.
    const first = notesOf(done).find((n) => n.note.instrument === "ostinato");
    expect(first!.time).toBeGreaterThanOrEqual(bar + 0.1 - 1e-6);
    const booms = notesOf(done).filter((n) => n.note.instrument === "boom");
    expect(booms.map((n) => n.time)).toContainEqual(
      expect.closeTo(bar + 0.1, 3)
    );
    const swell = done.find((p) => p.type === "level" && p.time > 1);
    expect(swell).toMatchObject({ time: expect.closeTo(bar + 0.1, 3) });
    // And the filter opens on the drop.
    expect(done).toContainEqual(
      expect.objectContaining({
        type: "heat",
        value: 2,
        time: expect.closeTo(bar + 0.1, 3),
      })
    );
  });

  it("with no room left in the bar, rises through the next and drops after", () => {
    const conductor = started();
    const bar = STEPS * stepSeconds(TEMPO("battle"));
    run(conductor, 0, bar - 0.4);
    conductor.set({ ...battle, mood: "desperate" }, bar - 0.4);
    const done = run(conductor, bar - 0.4, bar * 3);
    const risers = notesOf(done).filter((n) => n.note.instrument === "riser");
    expect(risers).toHaveLength(1);
    expect(risers[0].time).toBeGreaterThan(bar + 0.1);
    expect(risers[0].time).toBeLessThan(bar * 2 + 0.1);
    const booms = notesOf(done).filter((n) => n.note.instrument === "boom");
    expect(booms.map((n) => n.time)).toContainEqual(
      expect.closeTo(bar * 2 + 0.1, 2)
    );
  });

  it("leans into a new tempo over two bars, never a jump", () => {
    const conductor = started();
    run(conductor, 0, 1);
    conductor.set({ ...battle, mood: "desperate" }, 1);
    const steps = notesOf(run(conductor, 1, 12)).map((n) => n.step);
    const from = stepSeconds(TEMPO("battle"));
    const to = stepSeconds(TEMPO("desperate"));
    expect(steps.some((s) => s < from - 1e-6 && s > to + 1e-6)).toBe(true);
  });

  it("lands Fight on its own downbeat, letting go of the wait", () => {
    const conductor = started({ ...battle, isArrival: true });
    run(conductor, 0, 7);
    conductor.set(battle, 7.21);
    const done = run(conductor, 7.21, 8);
    expect(done[0]).toMatchObject({ type: "release", time: 7.21 });
    const first = Math.min(...notesOf(done).map((n) => n.time));
    expect(first).toBeCloseTo(7.21 + LAND_S);
    expect(
      notesOf(done).filter((n) => n.note.instrument === "boom" && n.time < 7.3)
    ).toHaveLength(1);
  });

  it("starts an arrival at once, on their theme", () => {
    const conductor = started({ mood: "menu", faction: "quiet", own: "quiet" });
    run(conductor, 0, 3);
    conductor.set({ ...battle, isArrival: true }, 3);
    const notes = notesOf(run(conductor, 3, 6));
    expect(conductor.state().piece).toBe("arrival");
    expect(notes.some((n) => n.note.instrument === "rattle")).toBe(true);
    expect(Math.min(...notes.map((n) => n.time))).toBeCloseTo(3 + LAND_S);
  });

  it("holds a decided battle, goes silent at the last blow, then the result", () => {
    const conductor = started({ ...battle, mood: "desperate" });
    run(conductor, 0, 4);
    conductor.set({ ...battle, mood: "desperate", outcome: "won" }, 4);
    const held = notesOf(run(conductor, 4, 6)).filter((n) => n.time > 4.4);
    expect(held.some((n) => n.note.instrument === "kick")).toBe(false);
    expect(conductor.state().hush).toBe("held");

    conductor.cue({ kind: "finish" }, 6);
    const silent = run(conductor, 6, 8);
    expect(silent.filter((p) => p.type === "note" && p.time > 6.35)).toEqual(
      []
    );
    expect(silent).toContainEqual(
      expect.objectContaining({ type: "release", time: 6 })
    );

    conductor.cue({ kind: "result", isWin: true }, 8);
    expect(conductor.state().piece).toBe("victory");
    const result = run(conductor, 8, 9);
    expect(Math.min(...notesOf(result).map((n) => n.time))).toBeCloseTo(
      8 + LAND_S
    );
    // The result has its say, then the hangar comes back.
    const length = RESULT_BARS * STEPS * stepSeconds(RESULT_TEMPO);
    run(conductor, 9, 8 + length + 1);
    expect(conductor.state().piece).toBe("menu");
  });

  it("brings a quiet chord back if nobody moves on after the last blow", () => {
    const conductor = started();
    run(conductor, 0, 2);
    conductor.set({ ...battle, outcome: "lost" }, 2);
    conductor.cue({ kind: "finish" }, 2.5);
    run(conductor, 2.5, 2.5 + SILENCE_S - 0.5);
    expect(conductor.state().hush).toBe("silent");
    const back = run(conductor, 2.5 + SILENCE_S, 2.5 + SILENCE_S + 8);
    expect(conductor.state().hush).toBe("held");
    expect(notesOf(back).every((n) => n.note.instrument !== "kick")).toBe(true);
    expect(notesOf(back).some((n) => n.note.instrument === "pad")).toBe(true);
  });

  it("puts cues on the beat, in the music's own grid", () => {
    const conductor = started({ ...battle, mood: "burning" });
    run(conductor, 0, 2);
    conductor.cue({ kind: "overdrive", faction: "brass" }, 2.03);
    const cue = notesOf(run(conductor, 2.03, 2.1)).filter(
      (n) => n.layer === "cue"
    );
    const step = stepSeconds(TEMPO("burning"));
    const first = Math.min(...cue.map((n) => n.time));
    expect(first).toBeGreaterThan(2.03);
    expect(first - 2.03).toBeLessThanOrEqual(step * 4 + 0.05);
    // On a quarter-note line of the bar it fell in.
    const steps = (first - 0.1) / step;
    expect(Math.abs(steps - Math.round(steps / 4) * 4)).toBeLessThan(0.01);
    expect(cue.some((n) => n.note.instrument === "horn")).toBe(true);
  });

  it("rolls a run of wrecks into one", () => {
    const conductor = started();
    run(conductor, 0, 1);
    conductor.cue({ kind: "wreck", weight: 2 }, 1);
    conductor.cue({ kind: "wreck", weight: 2 }, 1.01);
    const hits = notesOf(run(conductor, 1, 1.5)).filter(
      (n) => n.layer === "cue"
    );
    expect(hits).toHaveLength(1);
  });

  it("closes up on their turn: darker, and no hats", () => {
    const conductor = started({ ...battle, mood: "desperate" });
    run(conductor, 0, 1);
    conductor.cue({ kind: "turn", isTheirs: true }, 1);
    const theirs = run(conductor, 1, 4);
    expect(theirs).toContainEqual(
      expect.objectContaining({ type: "dark", isDark: true })
    );
    expect(
      notesOf(theirs).some((n) => n.note.instrument === "hat" && n.time > 1.4)
    ).toBe(false);
    conductor.cue({ kind: "turn", isTheirs: false }, 4);
    const yours = notesOf(run(conductor, 4, 7));
    expect(yours.some((n) => n.note.instrument === "hat")).toBe(true);
  });

  it("ignores a battle's cues off the board, but not a promotion", () => {
    const conductor = started({ mood: "menu", faction: "quiet", own: "quiet" });
    run(conductor, 0, 1);
    conductor.cue({ kind: "overdrive", faction: "quiet" }, 1);
    conductor.cue({ kind: "wreck", weight: 3 }, 1);
    conductor.cue({ kind: "turn", isTheirs: true }, 1);
    expect(notesOf(run(conductor, 1, 2)).some((n) => n.layer === "cue")).toBe(
      false
    );
    conductor.cue({ kind: "promotion", isCrown: false }, 2);
    const fanfare = run(conductor, 2, 4);
    expect(notesOf(fanfare).some((n) => n.note.instrument === "horn")).toBe(
      true
    );
    // The hangar steps back for it.
    expect(fanfare).toContainEqual(
      expect.objectContaining({ type: "level", layer: "bed", tau: 0.08 })
    );
  });

  it("comes back from a pause at the top of the phrase, faded in", () => {
    const conductor = started();
    run(conductor, 0, 20);
    expect(conductor.state().bar).toBeGreaterThan(4);
    conductor.restart(20);
    expect(conductor.state().bar % 4).toBe(0);
    expect(conductor.state().step).toBe(0);
    const done = run(conductor, 20, 21);
    expect(done).toContainEqual(
      expect.objectContaining({ type: "level", value: 0.0001, time: 20 })
    );
  });

  it("leaves a fight for the hangar on the bar line", () => {
    const conductor = started();
    run(conductor, 0, 1);
    conductor.set({ mood: "menu", faction: "brass", own: "brass" }, 1);
    expect(conductor.state().piece).toBe("battle");
    run(conductor, 1, 4);
    expect(conductor.state().piece).toBe("menu");
  });

  it("starts a fight with no arrival at once, on a downbeat", () => {
    const conductor = started({ mood: "menu", faction: "brass", own: "brass" });
    run(conductor, 0, 2.2);
    conductor.set(battle, 2.2);
    expect(conductor.state().piece).toBe("battle");
    const notes = notesOf(run(conductor, 2.2, 3));
    expect(Math.min(...notes.map((n) => n.time))).toBeCloseTo(2.2 + LAND_S);
    expect(notes.some((n) => n.note.instrument === "boom")).toBe(true);
  });

  it("starts the next fight even while a result is still playing", () => {
    const conductor = started();
    run(conductor, 0, 1);
    conductor.cue({ kind: "result", isWin: true }, 1);
    run(conductor, 1, 3);
    conductor.set({ ...battle, faction: "quiet" }, 3);
    expect(conductor.state().piece).toBe("battle");
    run(conductor, 3, 30);
    expect(conductor.state().piece).toBe("battle");
  });

  it("holds a fight reloaded after it was decided", () => {
    const conductor = started({ ...battle, outcome: "lost" });
    expect(conductor.state()).toMatchObject({ piece: "battle", hush: "held" });
    const notes = notesOf(run(conductor, 0, 4));
    expect(notes.some((n) => n.note.instrument === "kick")).toBe(false);
    conductor.cue({ kind: "result", isWin: false }, 4);
    expect(conductor.state().piece).toBe("defeat");
  });

  it("keeps the loop under a cue's phrase when the mood changes", () => {
    const conductor = started();
    run(conductor, 0, 1);
    conductor.cue({ kind: "promotion", isCrown: true }, 1);
    conductor.set({ ...battle, mood: "burning" }, 1.1);
    const bar = STEPS * stepSeconds(TEMPO("battle"));
    const done = run(conductor, 1, bar * 2);
    const atBarLine = done.find(
      (p) => p.type === "level" && Math.abs(p.time - (bar + 0.1)) < 0.01
    );
    expect(atBarLine).toMatchObject({ value: expect.any(Number) });
    // Still ducked at the bar line: the full level only after the phrase.
    if (atBarLine?.type === "level")
      expect(atBarLine.value).toBeLessThan(LEVEL.burning * 0.6);
  });
});
