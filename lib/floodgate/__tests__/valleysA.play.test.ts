/**
 * Dry Creek and Red Canyon, played: every thirsty place has its own trick, and
 * no place gives way to somebody else's.
 */
import { playIn, type Player } from "./player";

const awake = (p: Player) =>
  p.s.goals
    .filter((g) => g.isDone)
    .map((g) => g.goal.id)
    .sort();

const isAwake = (p: Player, id: string) => () => awake(p).includes(id);

type Trick = (p: Player) => void;

/** One place at a time, in a valley nobody has touched. */
const TRICKS: Record<"creek" | "canyon", Record<string, Trick>> = {
  creek: {
    // Dig, past the bones.
    fountain: (p) =>
      p
        .pull(1)
        .wait(20)
        .stroke("dig", [
          [-2, 5],
          [7, 8.5],
          [15, 9.8],
        ]),
    // A dam in the gorge, till the lake goes over the dip on its left.
    pond: (p) => {
      for (let i = 0; i < 3; i++) {
        p.stroke("pile", [
          [-3, -9],
          [4, -9.5],
          [11, -9],
        ]);
      }
      p.pull(1);
    },
    // Blow the rock in the canal, and dig the rubble out.
    pumpkins: (p) => {
      p.pull(1).wait(10);
      for (let i = 0; i < 2; i++) {
        p.blast(30.5, -19.5).stroke("dig", [
          [25, -21.5],
          [31, -19],
          [37, -15],
        ]);
      }
    },
    // The great wave.
    sawmill: (p) => p.pull(0).wait(27).pull(2),
  },
  canyon: {
    // Through the sand, twice: it runs back.
    far: (p) => {
      p.pull(1).wait(8);
      for (let i = 0; i < 3; i++) {
        p.stroke("dig", [
          [8, 23],
          [16, 22],
          [25, 21.5],
        ]).wait(4);
      }
    },
    // A dam in the slot.
    shelf: (p) => {
      for (let i = 0; i < 3; i++) {
        p.stroke("pile", [
          [-1, 4],
          [5, 4],
          [11, 4],
        ]);
      }
      p.pull(1);
    },
    // The rockfall.
    mine: (p) => {
      p.pull(1).wait(10);
      for (let i = 0; i < 2; i++) {
        p.blast(17.5, -9.8).stroke("dig", [
          [10, -10.5],
          [18, -9.5],
          [26, -7],
        ]);
      }
    },
    // The great wave.
    garden: (p) => p.pull(0).wait(27).pull(2),
  },
};

/** Another answer to the high places: raise the river to their step. */
const ALSO = {
  creek: [
    "sawmill",
    "pile",
    [
      [-14, -39.5],
      [-9, -41],
      [-3, -40],
    ],
  ],
  canyon: [
    "garden",
    "stone",
    [
      [-4, -29.5],
      [2, -30],
      [8, -29],
    ],
  ],
} as const;

const FIRST = { creek: "mill", canyon: "pool" } as const;

describe.each(["creek", "canyon"] as const)("%s", (valley) => {
  test("the FLOOD wakes the first place, and nothing more", () => {
    const p = playIn(valley).pull(2).wait(40);
    expect(awake(p)).toEqual([FIRST[valley]]);
  });

  test.each(Object.keys(TRICKS[valley]))("%s has a trick", (place) => {
    const p = playIn(valley);
    TRICKS[valley][place](p);
    expect(p.waitFor(isAwake(p, place), 100)).toBe(true);
    // It is that place's own: the first wakes along, the others sleep on.
    expect(awake(p).filter((id) => id !== FIRST[valley])).toEqual([place]);
  });

  test("the high place wakes by a dam at the edge too", () => {
    const [place, tool, line] = ALSO[valley];
    const p = playIn(valley).stroke(tool, line).stroke(tool, line).pull(1);
    expect(p.waitFor(isAwake(p, place), 60)).toBe(true);
  });
});
