import { createPace, keepInTub, onTheFloor } from "../pace";
import { FILAMENTS, filamentOf, isFilament } from "../filaments";
import { isInTub, PRINT_CM, printScale, TUB } from "../tub";
import { beatsOf, endWords } from "../words";
import { getShip, SHIP_IDS } from "../../ships";
import { fakeTrack, LOA } from "./fixtures";

describe("bath time's pace", () => {
  it("plays an hour as about a minute, forwards only", () => {
    const track = fakeTrack();
    const pace = createPace(track, LOA);
    expect(pace.total).toBeGreaterThan(20);
    expect(pace.total).toBeLessThan(90);
    let last = -1;
    for (let s = 0; s <= pace.total; s += 0.25) {
      const t = pace.simAt(s);
      expect(t).toBeGreaterThanOrEqual(last);
      last = t;
    }
    expect(pace.simAt(0)).toBe(0);
    expect(pace.simAt(pace.total + 5)).toBe(track.endT);
    expect(pace.playAt(pace.simAt(12))).toBeCloseTo(12, 3);
  });

  it("is soon over for a ship that stays up", () => {
    expect(createPace(fakeTrack("floated"), LOA).total).toBeLessThan(15);
  });

  it("keeps a ship that drifts off in the tub", () => {
    const [b] = keepInTub(
      [{ part: "whole", x: 5000, y: -5000, z: 0, pitch: 0, roll: 0, yaw: 0 }],
      LOA,
      []
    );
    const k = printScale(LOA);
    expect(isInTub(b.x * k, b.y * k, PRINT_CM / 2)).toBe(true);
  });

  it("leaves a gap between her halves on the floor", () => {
    const at = { y: 0, z: -190, pitch: 0, roll: 0, yaw: 0 };
    const halves = keepInTub(
      [
        { part: "bow", x: -20, ...at },
        { part: "stern", x: 20, ...at },
      ],
      LOA,
      []
    );
    expect(halves[0].x - halves[1].x).toBeCloseTo(0.07 * LOA, 5);
  });

  it("lifts an upside-down ship onto her funnels", () => {
    const spec = getShip("titanic");
    const b = {
      part: "whole" as const,
      x: 0,
      y: 0,
      z: -spec.loa,
      pitch: 0,
      roll: Math.PI,
      yaw: 0,
    };
    onTheFloor([b], spec, 0, -spec.loa);
    const top = Math.max(...spec.funnels.map((f) => f.topZ));
    expect(b.z).toBeCloseTo(-spec.loa + top, 5);
  });
});

describe("bath time's words", () => {
  it("come in order, each long enough to read", () => {
    const track = fakeTrack();
    const pace = createPace(track, LOA);
    const beats = beatsOf(track, "ice", pace.playAt);
    expect(beats[0]).toEqual({ at: 0, words: "SCRAAAPE!" });
    expect(beats.map((b) => b.sound).filter(Boolean)).toEqual([
      "snap",
      "gulp",
      "clunk",
    ]);
    for (let i = 1; i < beats.length; i += 1)
      expect(beats[i].at - beats[i - 1].at).toBeGreaterThanOrEqual(1.59);
  });

  it("only say a ship sank when she did", () => {
    const say = (sank: boolean, n: number) =>
      endWords("titanic", "Titanic", "holes", sank, n);
    expect(say(false, 1).line).toMatch(/^One hole isn't enough/);
    expect(say(false, 3).line).toMatch(/^3 holes aren't enough/);
    expect(say(true, 1).line).toMatch(/just one hole/);
    expect(say(true, 1).title).toMatch(/sank/);
  });
});

it("every filament is found by its id, anything else is her own colours", () => {
  expect(new Set(FILAMENTS.map((f) => f.id)).size).toBe(FILAMENTS.length);
  for (const f of FILAMENTS) expect(filamentOf(f.id)).toBe(f);
  expect(filamentOf("tartan").id).toBe("own");
  expect(isFilament("tartan")).toBe(false);
});

it("every ship's print fits the bath", () => {
  for (const id of SHIP_IDS)
    expect(getShip(id).loa * printScale(getShip(id).loa)).toBeCloseTo(PRINT_CM);
  expect(TUB.depth).toBe(PRINT_CM);
});
