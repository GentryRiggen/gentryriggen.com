import { specFor } from "@/lib/shipwreck/ships";
import { simulate } from "@/lib/shipwreck/sim/run";
import { MUSIC, musicMood } from "../playMusic";

const spec = specFor("titanic", null);
const track = simulate(spec, spec.realNight, {});
const end = track.frames[track.frames.length - 1].t;
const BASE = {
  track,
  rammerTrack: null,
  t: 0,
  done: true,
  preview: false,
  playing: true,
  dive: { phase: "off" },
  float: { on: false },
  rescue: null,
  splashWindows: [],
} as unknown as Parameters<typeof musicMood>[0];

describe("the music in the game (1.84)", () => {
  it("follows the night, from calm to the big ship", () => {
    const heard = new Set<string>();
    for (let t = -5; t < end; t += 2) {
      const m = musicMood({ ...BASE, t });
      if (m) heard.add(m);
    }
    for (const m of ["calm", "boats", "sea", "plunge", "lost"])
      expect([...heard]).toContain(m);
    expect(
      musicMood({
        ...BASE,
        t: end + 20,
        rescue: { ship: "carpathia", from: end, to: end + 80, clockS: 6000 },
      })
    ).toBe("rescue");
    expect(
      musicMood({ ...BASE, t: 100, splashWindows: [{ from: 90, to: 200 }] })
    ).toBe("jump");
  });

  it("is quiet while the night stands still, or there is none", () => {
    expect(musicMood({ ...BASE, t: 100, playing: false })).toBeNull();
    expect(musicMood({ ...BASE, preview: true })).toBeNull();
    expect(musicMood({ ...BASE, track: null })).toBeNull();
  });

  it("has a stretch of the score for each", () => {
    for (const [from, to] of Object.values(MUSIC))
      expect(to - from).toBeGreaterThan(8);
  });
});
