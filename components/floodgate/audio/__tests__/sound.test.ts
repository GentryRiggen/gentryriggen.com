import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { ALL_CLIPS, clipOf } from "@/lib/floodgate/voice/clips";
import {
  AGAIN_MS,
  LINE_IDS,
  type LineId,
  LINES,
  lineToSay,
} from "@/lib/floodgate/voice/lines";
import { atOnce } from "../dsp";
import { isNoise, RECIPES, renderNoise } from "../effects";
import { isDrum, renderHit, renderTone } from "../instruments";
import { barNotes, barsOf, PART_AT, tuneOf } from "../score";
import { homeOf, isSting, STINGS } from "../stings";
import { PIECE_IDS } from "../tunes";
import { SOUND_IDS } from "../types";
import { BEDS, bedsAt, renderBed } from "../water";

/** The loudest sample; it throws at anything that isn't a number. */
function peakOf(data: Float32Array): number {
  let top = 0;
  for (const v of data) {
    if (!Number.isFinite(v)) throw new Error("not a number");
    top = Math.max(top, Math.abs(v));
  }
  return top;
}

describe("the narrator", () => {
  const folder = join(process.cwd(), "public");

  test.each(LINE_IDS)("%s is recorded, and short", (id) => {
    const { say, caption } = LINES[id];
    expect(existsSync(join(folder, clipOf(id) ?? "nowhere"))).toBe(true);
    for (const words of [say, caption]) {
      expect(words.split(" ").length).toBeGreaterThanOrEqual(3);
      expect(words.split(" ").length).toBeLessThanOrEqual(12);
    }
  });

  test("no recording is left over", () => {
    expect(readdirSync(join(folder, "floodgate-voice/v1"))).toHaveLength(
      ALL_CLIPS.length
    );
  });

  test("another of its kind stands in for a line heard just now", () => {
    const heard = new Map<LineId, number>();
    const said: (LineId | null)[] = [];
    for (let i = 0; i < 6; i += 1) {
      const id = lineToSay("burst-1", heard, 1000 + i);
      if (id) heard.set(id, 1000 + i);
      said.push(id);
    }
    expect(new Set(said.slice(0, 5)).size).toBe(5);
    expect(said[5]).toBeNull();
    expect(lineToSay("burst-1", heard, 1000 + AGAIN_MS)).toBe("burst-1");
  });
});

describe("the noises", () => {
  test.each(SOUND_IDS)("%s can be played, every version of it", (id) => {
    if (isNoise(id)) {
      for (let v = 0; v < RECIPES[id].versions; v += 1) {
        const data = renderNoise(id, v);
        expect(peakOf(data)).toBeGreaterThan(0.5);
        expect(peakOf(data)).toBeLessThanOrEqual(1);
        expect(Math.abs(data[data.length - 1])).toBeLessThan(0.01);
      }
      return;
    }
    expect(isSting(id)).toBe(true);
    if (!isSting(id)) return;
    for (const piece of PIECE_IDS)
      for (const write of STINGS[id])
        for (const note of write(homeOf(piece))) {
          expect(note.midi).toBeGreaterThan(30);
          expect(note.midi).toBeLessThan(110);
        }
    for (const { voice, midi } of STINGS[id][0](homeOf("creek")))
      peakOf((isDrum(voice) ? renderHit(voice) : renderTone(voice, midi)).data);
  });

  test("the river's loops are sound, and none is on when it is dry", () => {
    for (const bed of BEDS)
      for (const side of atOnce(renderBed(bed))) {
        expect(peakOf(side)).toBeGreaterThan(0.05);
        expect(peakOf(side)).toBeLessThan(1);
      }
    expect(Object.values(bedsAt(0, 0, false))).toEqual(BEDS.map(() => 0));
  });
});

test.each(PIECE_IDS)("%s adds up, and only a flood brings the drums", (id) => {
  for (const tune of ["A", "A2", "B", "C"] as const)
    expect(tuneOf(id, tune).bars).toHaveLength(8);
  expect(barsOf(id)).toBeGreaterThanOrEqual(32);
  for (let bar = 0; bar < barsOf(id); bar += 1)
    for (const { part, midi, at, level } of barNotes(id, bar)) {
      expect(Number.isFinite(midi + at + level)).toBe(true);
      if (part === "drums") expect(PART_AT[part].slice(0, 2)).toEqual([0, 0]);
    }
});
