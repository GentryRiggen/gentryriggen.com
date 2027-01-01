/**
 * Hot Rock Island and Castle Beach, played: every thirsty place has more than
 * one answer, and the lever alone wakes only the first.
 */
import { playIn, type Player } from "./player";

const isAwake = (p: Player, id: string) =>
  p.s.goals.some((g) => g.isDone && g.goal.id === id);

type Answer = readonly [how: string, place: string, play: (p: Player) => void];

const ANSWERS: Record<"volcano" | "beach", readonly Answer[]> = {
  volcano: [
    [
      "a ditch from the stream",
      "fountain",
      (p) =>
        p
          .pull(1)
          .wait(8)
          .stroke("dig", [
            [-25, 5],
            [-17, 8],
            [-8, 14],
          ]),
    ],
    [
      "the old lava bed opened",
      "lamp",
      (p) =>
        p
          .pull(1)
          .wait(25)
          .stroke("dig", [
            [22, -3],
            [24, 5],
            [26, 11],
          ]),
    ],
    [
      "the way to the sea shut",
      "lamp",
      (p) =>
        p
          .pull(1)
          .wait(25)
          .stroke("pile", [
            [34, -11],
            [34, 2],
          ]),
    ],
    [
      "the plug blown, and lava in the stream",
      "steps",
      (p) => p.pull(1).wait(20).blast(-6, -21.4),
    ],
    [
      "a dam in the gorge",
      "field",
      (p) =>
        p
          .pull(1)
          .wait(10)
          .stroke("pile", [
            [-39, -13],
            [-25, -13],
          ]),
    ],
    ["the great wave", "field", (p) => p.wait(26).pull(2)],
  ],
  beach: [
    [
      "a cut from the sea",
      "moat",
      (p) =>
        p.stroke("dig", [
          [10, 31],
          [10, 18],
        ]),
    ],
    [
      "a cut from the stream",
      "moat",
      (p) =>
        p
          .pull(1)
          .wait(8)
          .stroke("dig", [
            [-27, 6],
            [-12, 11],
            [4, 12],
          ]),
    ],
    [
      "a dam in the stream",
      "mill",
      (p) =>
        p
          .pull(1)
          .wait(10)
          .stroke("pile", [
            [-19, -33],
            [0, -31],
          ]),
    ],
    [
      "a long ditch",
      "mill",
      (p) =>
        p
          .pull(1)
          .wait(10)
          .stroke("dig", [
            [-10, -39],
            [6, -38],
            [20, -31],
            [28, -23],
          ]),
    ],
    ["the thin wall blown", "pool", (p) => p.blast(47, 20.4)],
    [
      "a dam high up",
      "field",
      (p) =>
        p
          .pull(1)
          .wait(10)
          .stroke("pile", [
            [-20, -42],
            [-5, -42],
          ]),
    ],
    ["the great wave", "field", (p) => p.wait(26).pull(2)],
  ],
};

describe.each(["volcano", "beach"] as const)("%s", (valley) => {
  test.each([1, 2] as const)("the lever at %i wakes only the pond", (gate) => {
    const p = playIn(valley).pull(gate).wait(45);
    const awake = p.s.goals.filter((g) => g.isDone).map((g) => g.goal.id);
    expect(awake).toEqual(["pond"]);
  });

  test("every other place has an answer", () => {
    const thirsty = playIn(valley).s.goals.map((g) => g.goal.id);
    const answered = new Set(ANSWERS[valley].map(([, place]) => place));
    expect([...answered, "pond"].sort()).toEqual(thirsty.sort());
  });

  test.each(ANSWERS[valley])("%s wakes the %s", (_, place, play) => {
    const p = playIn(valley);
    play(p);
    expect(p.waitFor(() => isAwake(p, place), 100)).toBe(true);
  });
});
