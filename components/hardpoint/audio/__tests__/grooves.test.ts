import { FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import { GROOVES, type Level, MENU_GROOVE } from "../grooves";
import { DRUMS, renderKit } from "../kit";
import { STEPS } from "../score";

const LEVELS: readonly Level[] = [1, 2, 3];
const RATE = 22050;

/** The share of a signal's energy between `low` and `high` Hz (a DFT scan). */
function bandShare(signal: Float32Array, low: number, high: number): number {
  const length = Math.min(signal.length, Math.floor(RATE * 0.2));
  let inside = 0;
  let total = 0;
  for (let f = 20; f <= 4000; f += 10) {
    let re = 0;
    let im = 0;
    for (let n = 0; n < length; n += 1) {
      const w = (2 * Math.PI * f * n) / RATE;
      re += signal[n] * Math.cos(w);
      im += signal[n] * Math.sin(w);
    }
    const power = re * re + im * im;
    total += power;
    if (f >= low && f <= high) inside += power;
  }
  return inside / total;
}

describe("the grooves", () => {
  it("gives every faction its own tempo, in a range that drives", () => {
    const tempos = FACTION_IDS.map((f) => GROOVES[f].tempo);
    expect(new Set(tempos).size).toBe(FACTION_IDS.length);
    for (const tempo of tempos) {
      expect(tempo).toBeGreaterThanOrEqual(95);
      expect(tempo).toBeLessThanOrEqual(175);
    }
    expect(MENU_GROOVE.tempo).toBeLessThan(Math.min(...tempos));
  });

  it("keeps every hit and note inside its bar, at a sensible level", () => {
    for (const f of FACTION_IDS) {
      const groove = GROOVES[f];
      for (const level of LEVELS) {
        for (const hits of Object.values(groove.drums[level]))
          for (const [step, size] of hits ?? []) {
            expect(step).toBeGreaterThanOrEqual(0);
            expect(step).toBeLessThan(STEPS);
            expect(size).toBeGreaterThan(0);
            expect(size).toBeLessThanOrEqual(1);
          }
        for (const [step, , size, length] of groove.bass[level]) {
          expect(step + length).toBeLessThanOrEqual(STEPS);
          expect(size).toBeLessThanOrEqual(1);
        }
        for (const step of groove.ostinato[level]?.steps ?? [])
          expect(step).toBeLessThan(STEPS);
      }
      for (const [, step] of groove.fill) expect(step).toBeLessThan(STEPS);
    }
  });

  it("gets busier at every level, and always has a kick on the one", () => {
    for (const f of FACTION_IDS) {
      const hits = LEVELS.map((level) =>
        Object.values(GROOVES[f].drums[level]).reduce(
          (sum, h) => sum + (h?.length ?? 0),
          0
        )
      );
      expect(hits[1]).toBeGreaterThan(hits[0]);
      expect(hits[2]).toBeGreaterThan(hits[1]);
      for (const level of LEVELS)
        expect(GROOVES[f].drums[level].kick?.[0]?.[0]).toBe(0);
    }
  });

  it("locks the bass to the kick: on it, or (the Quiet) between", () => {
    for (const f of FACTION_IDS)
      for (const level of LEVELS) {
        const kicks = new Set(
          (GROOVES[f].drums[level].kick ?? []).map(([s]) => s)
        );
        const bass = GROOVES[f].bass[level].map(([s]) => s);
        if (f === "quiet")
          // Techno: the bass fills the gaps the kick leaves.
          expect(bass.filter((s) => kicks.has(s)).length).toBeLessThanOrEqual(
            1
          );
        else {
          expect(bass[0]).toBe(0);
          const onKick = bass.filter((s) => kicks.has(s)).length;
          expect(onKick / bass.length).toBeGreaterThanOrEqual(
            f === "overwatch" ? 0.25 : 0.5
          );
        }
      }
  });
});

describe("the kits", () => {
  const kits = FACTION_IDS.map((f) => [f, renderKit(f, RATE)] as const);

  it("makes every drum for every faction, loud but never clipping", () => {
    for (const [, kit] of kits)
      for (const drum of DRUMS) {
        const hit = kit[drum];
        expect(hit.length).toBeGreaterThan(100);
        let peak = 0;
        for (const v of hit) {
          expect(Number.isFinite(v)).toBe(true);
          peak = Math.max(peak, Math.abs(v));
        }
        expect(peak).toBeGreaterThan(0.5);
        expect(peak).toBeLessThanOrEqual(0.95);
        // It ends in silence: no click when the buffer stops.
        expect(Math.abs(hit[hit.length - 1])).toBeLessThan(1e-3);
      }
  });

  it("puts each kick's thump where a phone can play it (100-250 Hz)", () => {
    for (const [, kit] of kits)
      expect(bandShare(kit.kick, 100, 250)).toBeGreaterThan(0.25);
  });

  it("sounds different for every faction", () => {
    const sums = kits.map(([, kit]) =>
      kit.kick
        .slice(0, 2000)
        .reduce((a, b) => a + Math.abs(b), 0)
        .toFixed(2)
    );
    expect(new Set(sums).size).toBe(FACTION_IDS.length);
  });

  it("is the same every time it is made", () => {
    expect(renderKit("quiet", RATE).snare).toEqual(
      kits.find(([f]) => f === "quiet")?.[1].snare
    );
  });
});
