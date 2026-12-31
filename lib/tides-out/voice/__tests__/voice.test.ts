import fs from "node:fs";
import path from "node:path";
import { dice } from "../../math";
import type { Session, SessionEvent } from "../../session";
import { ALL_CLIPS, clipsOf } from "../clips";
import { Director, GAP_S } from "../director";
import { REMARKS } from "../remarks";
import { everyLine } from "../said";

describe("the narrator's recordings", () => {
  it("has every line: if not, npm run voices:tides-out", () => {
    expect(everyLine().filter((line) => !clipsOf(line))).toEqual([]);
  });
  it("has every file, and none left over", () => {
    const folder = path.join(process.cwd(), "public/tides-out-voice/v1");
    expect(fs.readdirSync(folder).sort()).toEqual(
      ALL_CLIPS.map((file) => path.basename(file)).sort()
    );
  });
});

describe("what she says when", () => {
  const session = {
    run: null,
    drive: { vx: 30, vz: 0, yaw: 0, isAir: false },
    world: {},
  } as unknown as Session;
  const gnome = [
    { kind: "knock", toy: "gnome", hard: 1, x: 0, y: 0, z: 0 },
  ] as SessionEvent[];

  it("leaves a gap, and repeats nothing before all of it was heard", () => {
    const director = new Director(dice(3));
    const said: string[] = [];
    for (let t = 0; t < 600; t += 0.1) {
      const line =
        director.hear(gnome, session, false) ??
        director.tick(0.1, session, false);
      if (line) said.push(line);
    }
    const about = said.filter((l) => REMARKS.gnome.some((g) => g === l));
    const n = REMARKS.gnome.length;
    expect(new Set(about.slice(0, n)).size).toBe(n);
    expect(said.length).toBeLessThan(600 / GAP_S + 1);
  });
  it("says nothing in a job, or over somebody else", () => {
    const director = new Director(dice(3));
    director.tick(60, session, true);
    expect(director.hear(gnome, session, true)).toBeNull();
    expect(
      director.hear(gnome, { ...session, run: {} } as Session, false)
    ).toBeNull();
  });
});
