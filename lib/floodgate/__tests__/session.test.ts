import { HALF, indexAt } from "../grid";
import {
  FINEST,
  newSessionOf,
  putItBack,
  setGate,
  stepSession,
  takeBack,
  undo,
  useTool as strokeWith,
} from "../session";
import { heightAt, levelAt } from "../sim";
import { MOST_TOYS } from "../toys";
import type { Session, SessionEvent, ThingId, Tool } from "../types";
import { HAD, madeUp } from "./fixtures";
import { Player } from "./player";

const run = (s: Session, seconds: number): SessionEvent[] => {
  const all: SessionEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) all.push(...stepSession(s));
  return all;
};
const hold = (
  s: Session,
  tool: Tool,
  x: number,
  z: number,
  seconds: number
) => {
  const all: SessionEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) {
    all.push(...strokeWith(s, tool, x, z, 1 / 60, i === 0));
    all.push(...stepSession(s));
  }
  return all;
};
const count = (events: SessionEvent[], kind: SessionEvent["kind"]) =>
  events.filter((e) => e.kind === kind).length;
const drop = (s: Session, toy: Session["toy"], x: number, z: number) => {
  s.toy = toy;
  strokeWith(s, "toy", x, z, 1 / 60, true);
  return s.things[s.things.length - 1];
};
const pond = {
  id: "pond",
  kind: "water",
  drawn: "pond",
  x: 0,
  z: -40,
  r: 2,
  need: 0.2,
} as const;

describe("places to wake", () => {
  test("water wakes a place once, it stays awake, and then all are", () => {
    const s = newSessionOf(madeUp({ goals: [pond] }), "play", HAD);
    expect(count(run(s, 3), "goal")).toBe(0);
    setGate(s, 1);
    const events = run(s, 15);
    expect(count(events, "goal")).toBe(1);
    expect(count(events, "awake")).toBe(1);
    setGate(s, 0);
    run(s, 5);
    expect(s.goals[0]).toMatchObject({ part: 1, isDone: true });
  });

  test("what was done before is done, and says nothing", () => {
    const s = newSessionOf(madeUp({ goals: [pond] }), "play", {
      goals: ["pond"],
      finds: [],
    });
    setGate(s, 2);
    const events = run(s, 10);
    expect(count(events, "goal") + count(events, "awake")).toBe(0);
  });

  test("land follows the height of the ground", () => {
    const steps = {
      ...pond,
      kind: "land",
      drawn: "steps",
      x: 30,
      z: 10,
      need: 9,
    } as const;
    const s = newSessionOf(madeUp({ goals: [steps] }), "play", HAD);
    hold(s, "pile", 30, 10, 0.3);
    expect(s.goals[0].part).toBeGreaterThan(0);
    expect(s.goals[0].isDone).toBe(false);
    expect(count(hold(s, "pile", 30, 10, 8), "goal")).toBe(1);
  });
});

test("a buried thing is found once, when it is dug out", () => {
  const find = { id: "trex", x: 25, z: 0, y: 1.5, r: 2, yaw: 0 } as const;
  const s = newSessionOf(madeUp({ finds: [find] }), "play", HAD);
  expect(count(run(s, 1), "find")).toBe(0);
  expect(count(hold(s, "dig", 25, 0, 8), "find")).toBe(1);
  putItBack(s);
  expect(s.finds[0].isFound).toBe(true);
  expect(count(hold(s, "dig", 25, 0, 8), "find")).toBe(0);
});

describe("things", () => {
  test("a duck floats down the stream and over the edge, then is gone", () => {
    const s = newSessionOf(madeUp(), "play", HAD);
    setGate(s, 1);
    run(s, 22);
    const duck = drop(s, "duck", 0, 30);
    const events = run(s, 3);
    expect(count(events, "splash")).toBe(1);
    expect(duck.y).toBeGreaterThan(heightAt(s.field, duck.x, duck.z) - 0.01);
    expect(duck.y).toBeLessThan(levelAt(s.field, duck.x, duck.z) + 0.5);
    expect(duck.z).toBeGreaterThan(30.5);
    const later = run(s, 20);
    expect(count(later, "over-the-edge")).toBe(1);
    expect(s.things).toHaveLength(0);
  });

  test("a toy on dry flat ground lies still", () => {
    const flat = madeUp({
      shape: () => ({ ground: 2, bed: -8, hard: 0.8, stuff: 0 }),
      sources: [],
    });
    const s = newSessionOf(flat, "play", HAD);
    for (const [i, toy] of (["duck", "piano", "log"] as const).entries()) {
      drop(s, toy, i * 9, 0);
    }
    run(s, 8);
    const was = s.things.map((t) => ({ ...t }));
    run(s, 2);
    s.things.forEach((t, i) => {
      expect(t.y).toBeCloseTo(2, 1);
      expect(Math.hypot(t.x - was[i].x, t.z - was[i].z)).toBeLessThan(0.05);
    });
  });

  test("a spade beside a stranded thing sends it along, once a swipe", () => {
    const p = new Player(newSessionOf(madeUp(), "play", HAD));
    p.s.toy = "duck";
    strokeWith(p.s, "toy", 20, 0, 0, true);
    p.wait(4);
    const duck = p.s.things[0];
    const at = duck.x;
    p.stroke("dig", [
      [16, 2],
      [30, 2],
    ]).wait(2);
    expect(duck.x).toBeGreaterThan(at + 1);
    expect(duck.x).toBeLessThan(at + 6);
  });

  test("a flood takes what a stream leaves standing", () => {
    const put = { kind: "outhouse" as ThingId, x: 0, z: -20 };
    const sources = [{ kind: "water", x: 0, z: -58, r: 3, rate: 36 }] as const;
    const s = newSessionOf(madeUp({ things: [put], sources }), "play", HAD);
    setGate(s, 1);
    run(s, 12);
    expect(s.things[0].state).toBe("fixed");
    setGate(s, 2);
    expect(count(run(s, 15), "afloat")).toBe(1);
    putItBack(s);
    expect(s.things[0]).toMatchObject({ state: "fixed", x: 0, z: -20 });
  });

  test("digging under a thing or a blast beside it sets it loose", () => {
    const things = [
      { kind: "barn", x: 30, z: 0 },
      { kind: "oak", x: -30, z: 0 },
    ] as const;
    const s = newSessionOf(madeUp({ things }), "play", HAD);
    hold(s, "dig", 30, 0, 4);
    expect(s.things[0].state).toBe("loose");
    strokeWith(s, "boom", -27, 0, 1 / 60, true);
    expect(s.things[1].state).toBe("loose");
    run(s, 0.4);
    expect(s.things[1].x).toBeLessThan(-30.5);
  });

  test("the oldest toy goes when there are too many, and nothing blows up", () => {
    const s = newSessionOf(madeUp(), "play", HAD);
    setGate(s, 2);
    run(s, 15);
    const first = drop(s, "gnome", 40, 0);
    for (let i = 0; i < MOST_TOYS; i++) {
      drop(s, i % 2 ? "piano" : "bathtub", (i % 7) - 3, (i % 5) * 2 - 20);
    }
    expect(s.things).toHaveLength(MOST_TOYS);
    expect(s.things).not.toContain(first);
    for (let i = 0; i < 20; i++) {
      strokeWith(s, "boom", (i % 5) - 2, i * 2 - 20, 1 / 60, true);
      run(s, 0.5);
    }
    for (const t of s.things) {
      for (const v of [
        t.x,
        t.y,
        t.z,
        t.vx,
        t.vy,
        t.vz,
        t.yaw,
        t.pitch,
        t.roll,
      ]) {
        expect(Number.isFinite(v)).toBe(true);
      }
      expect(Math.abs(t.y)).toBeLessThan(80);
    }
  });
});

test("a fast finger leaves no gaps", () => {
  const s = newSessionOf(madeUp(), "play", HAD);
  strokeWith(s, "dig", 12, 0, 1 / 60, true);
  strokeWith(s, "dig", 52, 0, 1 / 60, false);
  for (let x = 12; x <= 52; x++) {
    const i = indexAt(x, 0);
    expect(s.field.ground[i]).toBeLessThan(s.field.first[i] - 0.005);
  }
  // A new stroke starts where it starts.
  strokeWith(s, "dig", 52, 40, 1 / 60, true);
  const between = indexAt(52, 20);
  expect(s.field.ground[between]).toBe(s.field.first[between]);
});

test("off the block the tools do nothing", () => {
  const s = newSessionOf(madeUp(), "play", HAD);
  expect(strokeWith(s, "boom", HALF + 1, 0, 1 / 60, true)).toEqual([]);
});

test("the same calls give the same game", () => {
  const play = () => {
    const s = newSessionOf(madeUp(), "play", HAD);
    setGate(s, 2);
    run(s, 8);
    drop(s, "bathtub", 0, -20);
    strokeWith(s, "boom", 2, -18, 1 / 60, true);
    run(s, 6);
    return s.things.map((t) => [t.x, t.y, t.z, t.yaw]);
  };
  expect(play()).toEqual(play());
});

describe("from close by", () => {
  /** What one swipe leaves: how wide, how far up or down, how much of it. */
  const left = (tool: Tool, size: number) => {
    const s = newSessionOf(madeUp(), "play", HAD);
    strokeWith(s, tool, 12, 0, 1 / 60, true, size);
    for (let x = 12.5; x <= 40; x += 0.5)
      strokeWith(s, tool, x, 0, 1 / 60, false, size);
    let [wide, most, all] = [0, 0, 0];
    for (let z = -12; z <= 12; z += 0.5) {
      const i = indexAt(tool === "boom" ? 12 : 26, z);
      const by = Math.abs(s.field.ground[i] - s.field.first[i]);
      if (by > 0.3) wide += 0.5;
      most = Math.max(most, by);
      all += by;
    }
    return { wide, most, all };
  };

  test.each(["dig", "pile", "stone", "boom"] as const)(
    "%s is finer, and still does what it is for",
    (tool) => {
      const [far, close] = [left(tool, 1), left(tool, FINEST)];
      expect(close.wide).toBeLessThan(far.wide * 0.65);
      expect(close.wide).toBeGreaterThan(0.5);
      expect(close.all).toBeLessThan(far.all * 0.6);
      // A fine ditch is as deep, or no water would run in it.
      if (tool === "dig") expect(close.most).toBeGreaterThan(far.most * 0.8);
      else expect(close.most).toBeGreaterThan(far.most * 0.25);
    }
  );

  test("the hand stays as it came down, and is never finer than the finest", () => {
    const dug = (first: number, then: number) => {
      const s = newSessionOf(madeUp(), "play", HAD);
      strokeWith(s, "dig", 12, 0, 1 / 60, true, first);
      strokeWith(s, "dig", 30, 0, 1 / 60, false, then);
      return [...s.field.ground];
    };
    expect(dug(0.5, 1)).toEqual(dug(0.5, 0.5));
    expect(dug(0.01, 1)).toEqual(dug(FINEST, 1));
  });
});

test("a swipe that was a second finger coming down takes back only itself", () => {
  const s = newSessionOf(madeUp(), "play", HAD);
  const dig = (x: number, isStart: boolean) =>
    strokeWith(s, "dig", x, 0, 1 / 60, isStart);
  dig(12, true);
  dig(20, false);
  expect(s.undos).toBe(1);
  const was = [...s.field.ground];
  // Down on the land, but it has done nothing: the swipe before it stays.
  strokeWith(s, "dig", HALF + 2, 0, 1 / 60, true);
  expect(takeBack(s)).toBe(false);
  expect([...s.field.ground]).toEqual(was);
  dig(-20, true);
  dig(-12, false);
  expect(takeBack(s)).toBe(true);
  expect([...s.field.ground]).toEqual(was);
  expect(undo(s)).toBe(true);
});
