/**
 * The dares of Hot Rock Island and Castle Beach, played: each is done within
 * par by who sees it, and never by just pulling the lever.
 */
import { DARES } from "../dares";
import type { DareId, Gate } from "../types";
import { playDare, type Player } from "./player";

const SOLVED: Partial<Record<DareId, (p: Player) => void>> = {
  "volcano-1": (p) =>
    p.stroke("pile", [
      [11, -3],
      [19, 5],
    ]),
  "volcano-2": (p) =>
    p.stroke("dig", [
      [-25, 5],
      [-17, 8],
      [-8, 14],
    ]),
  "volcano-3": (p) => p.blast(-6, -21.4),
  "volcano-4": (p) =>
    p.stroke("pile", [
      [34, -11],
      [34, 2],
    ]),
  "volcano-5": (p) =>
    p.stroke("dig", [
      [-34, -23],
      [-31, -11],
    ]),
  "volcano-6": (p) =>
    p.blast(-6, -21.4).stroke("dig", [
      [22, -3],
      [24, 5],
      [26, 11],
    ]),
  "beach-1": (p) =>
    p.stroke("dig", [
      [10, 31],
      [10, 18],
    ]),
  "beach-2": (p) => p.blast(47, 20.4),
  "beach-3": (p) =>
    p.stroke("pile", [
      [-10, 24],
      [6, 24],
    ]),
  "beach-4": (p) =>
    p.stroke("dig", [
      [12, 29],
      [20, 25],
      [17, 15],
    ]),
  "beach-5": (p) =>
    p
      .stroke("dig", [
        [-28, 3],
        [-15, 10],
        [-12, 26],
      ])
      .pull(2),
  "beach-6": (p) =>
    p.stroke("pile", [
      [-19, -33],
      [0, -31],
    ]),
};

const dares = [...DARES.volcano, ...DARES.beach];

describe.each(dares.map((d) => [d.id, d] as const))("%s", (id, dare) => {
  test("says itself in a few words", () => {
    const words = (text: string) => text.split(/\s+/).length;
    expect(words(dare.name)).toBeGreaterThanOrEqual(2);
    expect(words(dare.name)).toBeLessThanOrEqual(4);
    expect(words(dare.ask)).toBeGreaterThanOrEqual(4);
    expect(words(dare.ask)).toBeLessThanOrEqual(10);
  });

  test("is done within par, in under a minute", () => {
    const p = playDare(id);
    SOLVED[id]!(p);
    p.waitFor(() => p.s.dare!.stage !== "on", 60);
    expect(p.s.dare).toMatchObject({ stage: "won" });
    expect(p.s.dare!.swipes).toBeLessThanOrEqual(dare.par);
  });

  test.each<Gate>([0, 1, 2])("is not done by the lever at %i", (gate) => {
    const p = playDare(id).pull(gate).wait(40);
    expect(p.s.dare!.stage).not.toBe("won");
  });
});

// The trap in it: straight on goes through the tent.
test("beach-4 is lost straight through the tent", () => {
  const p = playDare("beach-4").stroke("dig", [
    [10, 28],
    [10, 17],
  ]);
  p.wait(6);
  expect(p.s.dare!.why).toBe("The tent got wet.");
});
