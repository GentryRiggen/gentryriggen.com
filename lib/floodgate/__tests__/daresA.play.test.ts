/**
 * The dares of Dry Creek and Red Canyon, played: each is done within par by
 * who sees it, and never by just pulling the lever.
 */
import { DARES } from "../dares";
import type { DareId } from "../types";
import { playDare, type Player } from "./player";

/** What a player who sees it does. */
const SOLVED: Partial<Record<DareId, (p: Player) => void>> = {
  "creek-1": (p) =>
    p.wait(3).stroke("dig", [
      [1, 7],
      [8, 8.6],
      [15, 9.8],
    ]),
  "creek-2": (p) => p.wait(1).blast(4, -9),
  "creek-3": (p) => p.wait(15.5).pull(2),
  "creek-4": (p) =>
    p
      .stroke("dig", [
        [-41, -12],
        [-33, -6],
        [-34, 4],
        [-37, 8],
      ])
      .stroke("pile", [
        [-47, -9],
        [-42, -7],
        [-37, -3],
      ])
      .pull(1),
  "creek-5": (p) =>
    p.stroke("pile", [
      [-3, -9],
      [11, -9],
    ]),
  "creek-6": (p) =>
    p
      .wait(3)
      .stroke("stone", [
        [2, 29],
        [14, 29],
      ])
      .pull(2),
  "canyon-1": (p) =>
    p
      .wait(5)
      .blast(17.5, -9.8)
      .wait(1)
      .stroke("dig", [
        [10, -10.5],
        [18, -9.5],
        [26, -7],
      ]),
  "canyon-2": (p) =>
    p.stroke("dig", [
      [-34, 34],
      [-26, 34],
    ]),
  "canyon-3": (p) =>
    p
      .stroke("dig", [
        [7, 27],
        [2, 31],
        [-3, 36],
      ])
      .pull(1),
  "canyon-4": (p) =>
    p
      .stroke("pile", [
        [3, 30],
        [4.5, 40],
        [4, 52],
      ])
      .pull(2),
  "canyon-5": (p) => p.wait(8).blast(-16, -20.5),
  "canyon-6": (p) =>
    p.stroke("pile", [
      [-1, 4],
      [11, 4],
    ]),
};

const dares = [...DARES.creek, ...DARES.canyon];

describe.each(dares.map((d) => [d.id, d] as const))("%s", (id, dare) => {
  test("says itself in a few words", () => {
    const words = (text: string) => text.split(/\s+/).length;
    expect(words(dare.name)).toBeGreaterThanOrEqual(2);
    expect(words(dare.name)).toBeLessThanOrEqual(4);
    expect(words(dare.ask)).toBeLessThanOrEqual(10);
  });

  test("is done within par, in under a minute", () => {
    const p = playDare(id);
    SOLVED[id]!(p);
    p.waitFor(() => p.s.dare!.stage !== "on", 60);
    expect(p.s.dare).toMatchObject({ stage: "won" });
    expect(p.s.dare!.swipes).toBeLessThanOrEqual(dare.par);
  });

  // ("Hands off" is about waiting for the tank first.)
  test("is not done by a lazy pull of the lever", () => {
    const p = playDare(id).pull(2).wait(25);
    expect(p.s.dare!.stage).not.toBe("won");
  });
});
