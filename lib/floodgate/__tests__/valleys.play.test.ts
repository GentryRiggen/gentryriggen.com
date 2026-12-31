/**
 * A pretend player goes through every valley: its places can all be woken, and
 * in Hold it! a dam is worth building.
 */
import {
  letItCome,
  newSession,
  setGate,
  stepSession,
  useTool as strokeWith,
} from "../session";
import { VALLEY_IDS, type Session, type Tool, type ValleyId } from "../types";
import { VALLEYS } from "../valleys";
import { HAD } from "./fixtures";

type Line = readonly (readonly [x: number, z: number])[];

/** How fast the finger goes, units a second. */
const FINGER = 14;
const DT = 1 / 60;

/** Along a line once, as a finger would. */
function stroke(s: Session, tool: Tool, line: Line): void {
  let isStart = true;
  for (let k = 1; k < line.length; k++) {
    const [ax, az] = line[k - 1];
    const [bx, bz] = line[k];
    const steps = Math.ceil((Math.hypot(bx - ax, bz - az) / FINGER) * 60);
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const [x, z] = [ax + (bx - ax) * u, az + (bz - az) * u];
      strokeWith(s, tool, x, z, DT, isStart);
      stepSession(s);
      isStart = false;
    }
  }
}

const isAwake = (s: Session) => s.goals.every((g) => g.isDone);

/** Where a player would dig or pile, and how often to go over it. */
const WORK: Record<ValleyId, { tool: Tool; lines: Line[]; times: number }> = {
  // Through the long ridge to the pond.
  creek: {
    tool: "dig",
    lines: [
      [
        [-6, 8],
        [-20, 10],
        [-33, 12],
      ],
    ],
    times: 14,
  },
  // From the first step to the shelf, and through the sand bank to the far one.
  canyon: {
    tool: "dig",
    lines: [
      [
        [4, -19],
        [-10, -17],
        [-22, -16],
        [-31, -14],
      ],
      [
        [6, 2],
        [22, 6],
        [36, 14],
      ],
    ],
    times: 10,
  },
  // Steps over to the lighthouse.
  volcano: {
    tool: "pile",
    lines: [
      [
        [32, 28],
        [40, 37],
      ],
    ],
    times: 14,
  },
  // The stream behind the dunes to the high rock pool.
  beach: {
    tool: "dig",
    lines: [
      [
        [-9, -39],
        [8, -37],
        [20, -31],
        [31, -21],
        [37, -10],
      ],
    ],
    times: 6,
  },
};

/** Along the bank between the river and the town. */
const DAM: Record<ValleyId, Line> = {
  creek: [
    [3, 4],
    [8, 11],
    [12, 16],
    [13, 23],
    [11, 28],
  ],
  canyon: [
    [0, 28],
    [4, 32],
    [7, 37],
    [7, 45],
  ],
  volcano: [
    [-18, 9],
    [-17, 15],
    [-17, 21],
    [-20, 28],
  ],
  beach: [
    [-6, -27],
    [-6, -21],
    [-10, -15],
    [-17, -10],
  ],
};

function floodsHeld(id: ValleyId, hasDam: boolean, most: number): number {
  const s = newSession(id, "hold", HAD);
  const hold = s.hold!;
  const build = (left: number) => {
    for (let i = 0; i < 60 && hold.earthLeft > left; i++) {
      stroke(s, "pile", DAM[id]);
    }
  };
  if (hasDam) build(20);
  for (let i = 0; i < 60; i++) stepSession(s);
  letItCome(s);
  while (hold.stage !== "over" && hold.held < most) {
    if (hasDam && hold.stage === "build" && hold.earthLeft > 20) build(20);
    stepSession(s);
  }
  return hold.held;
}

describe.each(VALLEY_IDS)("%s", (id) => {
  test("all its places can be woken", () => {
    const s = newSession(id, "play", HAD);
    const { tool, lines, times } = WORK[id];
    // The FLOOD wakes what it can by itself; then the rest is led there.
    setGate(s, 2);
    for (let i = 0; i < 45 * 60; i++) stepSession(s);
    expect(isAwake(s)).toBe(false);
    for (let i = 0; i < times; i++) {
      for (const line of lines) stroke(s, tool, line);
    }
    for (let i = 0; i < 60 * 60 && !isAwake(s); i++) stepSession(s);
    const asleep = s.goals.filter((g) => !g.isDone).map((g) => g.goal.id);
    expect(asleep).toEqual([]);
  });

  test("the town is dry to begin with, and its finds are hidden", () => {
    const s = newSession(id, "hold", HAD);
    for (let i = 0; i < 600; i++) stepSession(s);
    expect(s.hold!.stage).toBe("build");
    expect(s.finds.every((f) => !f.isFound)).toBe(true);
    const { town } = VALLEYS[id].hold;
    const homes = s.things.filter(
      (t) =>
        t.kind === "house" && Math.hypot(t.x - town.x, t.z - town.z) <= town.r
    );
    expect(homes.length).toBeGreaterThan(1);
  });

  test("the town gets wet by the second flood when nothing is done", () => {
    expect(floodsHeld(id, false, 3)).toBeLessThan(2);
  });

  test("a decent dam holds three floods", () => {
    expect(floodsHeld(id, true, 3)).toBe(3);
  });
});
