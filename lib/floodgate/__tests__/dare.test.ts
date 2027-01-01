import { DareRun } from "../dare";
import { stepFinds } from "../finds";
import { watchGoal } from "../goals";
import { indexAt } from "../grid";
import { dam, lake, trench } from "../lay";
import { blast, createField, heightAt, layLand, waterAt } from "../sim";
import { Toys } from "../toys";
import type {
  Dare,
  DareNow,
  Goal,
  SessionEvent,
  ThingPut,
  Valley,
} from "../types";
import { madeUp } from "./fixtures";
import { playDare } from "./player";

/** A dare by itself, on a small valley, with the water put in by hand. */
function start(more: Partial<Dare>, valley: Partial<Valley> = {}) {
  const v = madeUp(valley);
  const dare: Dare = {
    id: "creek-1",
    valley: "creek",
    name: "Test",
    ask: "Do it.",
    tools: ["dig"],
    gate: 0,
    wants: [],
    par: 2,
    ...more,
  };
  const now: DareNow = {
    dare,
    stage: "on",
    swipes: 0,
    parts: dare.wants.map(() => 0),
    why: null,
  };
  const field = createField(v.shape, v.sea);
  if (dare.land) layLand(field, dare.land);
  const toys = new Toys(field, dare.things ?? [], v.sea, () => 0.5);
  const goals = v.goals.map((goal) => watchGoal(field, goal, false));
  const finds = v.finds.map((find) => ({ find, shown: 0, isFound: true }));
  const run = new DareRun(now, { field, toys, goals, finds });
  const events: SessionEvent[] = [];
  const look = (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.1) {
      stepFinds(field, finds);
      events.push(...run.look(0.1));
    }
  };
  const flood = (deep: number) => field.water.fill(deep);
  return { now, run, field, toys, events, look, flood };
}
const spot = { x: 20, z: 0, r: 3 };

test("a place to fill wants a second of it, and once met stays met", () => {
  const d = start({
    wants: [
      { kind: "fill", at: spot, need: 0.5 },
      { kind: "fill", at: { ...spot, x: -20 }, need: 0.5, of: "lava" },
    ],
  });
  d.flood(0.25);
  d.look(3);
  expect(d.now.parts[0]).toBeCloseTo(0.475, 2);
  d.flood(0.6);
  d.look(1.2);
  d.flood(0);
  d.look(1);
  expect(d.now).toMatchObject({ stage: "on", parts: [1, 0] });
  d.field.lava.fill(0.6);
  d.look(1.2);
  expect(d.events).toEqual([{ kind: "dare-won", swipes: 0, drops: 3 }]);
  // It is over: nothing is counted or told any more.
  d.run.count();
  d.look(2);
  expect(d.events).toHaveLength(1);
  expect(d.now.swipes).toBe(0);
});

test.each([
  [0, 3],
  [2, 3],
  [3, 2],
  [4, 2],
  [5, 1],
  [40, 1],
])("%i swipes with a par of two earn %i drops", (swipes, drops) => {
  const d = start({ wants: [{ kind: "fill", at: spot, need: 0.5 }] });
  for (let i = 0; i < swipes; i++) d.run.count();
  d.flood(1);
  d.look(1.5);
  expect(d.events).toEqual([{ kind: "dare-won", swipes, drops }]);
});

test("a goal of the valley, waked from asleep", () => {
  const goal: Goal = {
    id: "pond",
    kind: "water",
    drawn: "pond",
    x: 0,
    z: 0,
    r: 2,
    need: 0.3,
  };
  const d = start({ wants: [{ kind: "goal", id: "pond" }] }, { goals: [goal] });
  d.look(1);
  expect(d.now.stage).toBe("on");
  d.flood(0.5);
  d.look(2);
  expect(d.now.stage).toBe("won");
});

test("a find counts here even when it was found long ago", () => {
  const find = { id: "trex", x: 25, z: 0, y: 1.5, r: 2, yaw: 0 } as const;
  const d = start({ wants: [{ kind: "find", id: "trex" }] }, { finds: [find] });
  d.look(1);
  expect(d.now.stage).toBe("on");
  blast(d.field, 25, 0, 6);
  d.look(0.5);
  expect(d.now.stage).toBe("won");
});

test("a duck carried to a place, or over the edge", () => {
  const duck: ThingPut & { tag: string } = {
    kind: "duck",
    x: 0,
    z: 0,
    tag: "duck",
  };
  const near = start({
    things: [duck],
    wants: [{ kind: "carry", tag: "duck", to: { x: 0, z: 40, r: 4 } }],
  });
  near.toys.things[0].z = 20;
  near.look(0.1);
  expect(near.now.parts[0]).toBe(0);
  near.toys.things[0].z = 30;
  near.look(0.1);
  expect(near.now.parts[0]).toBeGreaterThan(0.4);
  near.toys.things[0].z = 37;
  near.look(0.1);
  expect(near.now.stage).toBe("won");

  const over = start({
    things: [duck],
    wants: [{ kind: "carry", tag: "duck", to: "edge" }],
  });
  over.toys.things[0].state = "gone";
  over.look(0.1);
  expect(over.now.stage).toBe("won");
});

test("houses set afloat are counted, those only knocked over are not", () => {
  const things: ThingPut[] = [-20, 0, 20].map((x) => ({
    kind: "house",
    x,
    z: 0,
  }));
  const d = start({ things, wants: [{ kind: "afloat", of: "house", n: 2 }] });
  d.toys.things[0].state = "loose";
  d.look(0.1);
  expect(d.now.parts[0]).toBe(0);
  d.flood(2);
  d.look(0.1);
  expect(d.now.parts[0]).toBe(0.5);
  d.toys.things[1].state = "loose";
  d.look(0.1);
  expect(d.now.stage).toBe("won");
});

test("a dam that the dare laid gives way", () => {
  const land = (field: Parameters<typeof dam>[0]) =>
    dam(
      field,
      [
        [-12, 0],
        [12, 0],
      ],
      7
    );
  const d = start({ land, wants: [{ kind: "burst" }] });
  expect(heightAt(d.field, 0, 0)).toBeCloseTo(7, 1);
  d.look(1);
  // Somewhere else something small went: that is not ours.
  d.run.heardBurst();
  d.look(0.1);
  expect(d.now.stage).toBe("on");
  blast(d.field, 0, 0, 6);
  d.look(0.1);
  expect(d.now.stage).toBe("won");
});

test("a wet barn or a lost piano spoils it, and says so", () => {
  const wet = start({
    wants: [{ kind: "burst" }],
    mustnt: [{ kind: "wet", at: spot, name: "barn" }],
  });
  wet.flood(0.05);
  wet.look(2);
  expect(wet.now.stage).toBe("on");
  wet.flood(0.3);
  wet.look(1);
  expect(wet.events).toEqual([{ kind: "dare-lost", why: "The barn got wet." }]);
  expect(wet.now).toMatchObject({ stage: "lost", why: "The barn got wet." });

  const lost = start({
    things: [{ kind: "piano", x: 0, z: 0, tag: "p" }],
    wants: [{ kind: "burst" }],
    mustnt: [{ kind: "lose", tag: "p", name: "piano" }],
  });
  lost.toys.things[0].state = "gone";
  lost.look(0.1);
  expect(lost.now.why).toBe("The piano went over the edge.");

  // The same without being asked for: it can't be brought anywhere any more.
  const fell = start({
    things: [{ kind: "duck", x: 0, z: 0, tag: "duck" }],
    wants: [{ kind: "carry", tag: "duck", to: { x: 40, z: 0, r: 3 } }],
  });
  fell.look(0.1);
  expect(fell.now.stage).toBe("on");
  fell.toys.things[0].state = "gone";
  fell.look(0.1);
  expect(fell.now.why).toBe("The duck went over the edge.");
});

describe("what a dare lays", () => {
  const across = [
    [-20, 0],
    [20, 0],
  ] as const;

  test("a lake behind its dam is there from the start, and beside a sea", () => {
    const sea = { level: 0, sides: ["south"], wave: null } as const;
    const v = madeUp({ sea });
    const field = createField(v.shape, sea);
    const shore = waterAt(field, 0, 60);
    layLand(field, (f) => {
      // The stream bed falls to the south: shut both ways it holds water.
      dam(f, across, 6);
      dam(
        f,
        [
          [-20, -30],
          [20, -30],
        ],
        8
      );
      dam(
        f,
        [
          [-20, -30],
          [-20, 0],
        ],
        8
      );
      dam(
        f,
        [
          [20, -30],
          [20, 0],
        ],
        8
      );
      lake(f, 0, -10, 5.5);
    });
    expect(heightAt(field, 0, -10) + waterAt(field, 0, -10)).toBeCloseTo(5.5);
    expect(waterAt(field, 0, 60)).toBeCloseTo(shore);
  });

  test("a lake that would run off the map is an error", () => {
    const field = createField(madeUp().shape, null);
    expect(() => lake(field, 0, 0, 8)).toThrow("runs off the map");
  });

  test("a trench goes down to its floor", () => {
    const field = createField(madeUp().shape, null);
    trench(field, across, 0);
    expect(heightAt(field, 15, 0)).toBeCloseTo(0, 1);
    expect(heightAt(field, 15, 6)).toBeCloseTo(field.first[indexAt(15, 6)], 0);
  });
});

test("in the game: swipes are counted, taking one back takes none off, and Again is a new start", () => {
  const p = playDare("creek-1");
  const now = p.s.dare!;
  const { ground } = p.s.field;
  const was = ground.slice();
  const tool = now.dare.tools.includes("dig") ? "dig" : "pile";
  p.stroke(tool, [
    [-30, 45],
    [-20, 45],
  ]);
  p.stroke(tool, [
    [20, 45],
    [30, 45],
  ]);
  if (now.stage === "on") expect(now.swipes).toBe(2);
  expect(p.undo()).toBe(true);
  if (now.stage === "on") expect(now.swipes).toBe(2);
  p.again();
  expect(p.s.dare).toMatchObject({ stage: "on", swipes: 0, why: null });
  expect(p.s.gate).toBe(now.dare.gate);
  expect(ground).toEqual(was);
});
