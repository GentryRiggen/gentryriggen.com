import {
  goAgain,
  letItCome,
  newSessionOf,
  setGate,
  stepSession,
  useTool as strokeWith,
} from "../session";
import type { Session, SessionEvent, Tool } from "../types";
import { EARTH, HAD, madeUp } from "./fixtures";

const run = (s: Session, seconds: number): SessionEvent[] => {
  const all: SessionEvent[] = [];
  for (let i = 0; i < seconds * 60; i++) all.push(...stepSession(s));
  return all;
};
const work = (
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
const kinds = (events: SessionEvent[]) =>
  events
    .map((e) => e.kind)
    .filter((k) => ["flood", "held", "hold-over"].includes(k));

/** One house in the stream bed, or up on the bank out of harm's way. */
const town = (x: number) => madeUp({ things: [{ kind: "house", x, z: 0 }] });

test("nothing comes until it is let come, and the gate is the game's", () => {
  const s = newSessionOf(town(0), "hold", HAD);
  setGate(s, 2);
  expect(kinds(run(s, 20))).toEqual([]);
  expect(s.gate).toBe(0);
  expect(s.hold).toMatchObject({ stage: "build", flood: 0, held: 0 });
});

test("a wet town ends it, and again is a whole new start", () => {
  const s = newSessionOf(town(0), "hold", HAD);
  letItCome(s);
  expect(kinds(run(s, 40))).toEqual(["flood", "hold-over"]);
  expect(s.hold).toMatchObject({ stage: "over", held: 0 });
  goAgain(s);
  expect(s.hold).toMatchObject({ stage: "build", held: 0, earthLeft: EARTH });
  expect(Math.max(...s.field.water)).toBe(0);
  letItCome(s);
  expect(run(s, 1).map((e) => e.kind)).toContain("flood");
});

test("a dry town goes on: held, the next one announced, and it comes", () => {
  const s = newSessionOf(town(40), "hold", HAD);
  letItCome(s);
  expect(kinds(run(s, 20.2))).toEqual(["flood", "held"]);
  expect(s.hold).toMatchObject({ stage: "build", held: 1, flood: 2 });
  expect(s.hold!.earthLeft).toBeGreaterThan(EARTH);
  expect(kinds(run(s, 3))).toEqual(["flood"]);
  run(s, 5);
  expect(s.hold).toMatchObject({ stage: "flood", flood: 2 });
  expect(s.gate).toBe(2);
});

test("earth is paid for, stone costs more, and digging gives it back", () => {
  const costOf = (tool: Tool) => {
    const s = newSessionOf(town(40), "hold", HAD);
    work(s, tool, 20, 0, 0.5);
    return EARTH - s.hold!.earthLeft;
  };
  expect(costOf("pile")).toBeGreaterThan(1);
  expect(costOf("stone")).toBeGreaterThan(costOf("pile"));
  expect(costOf("boom")).toBeGreaterThan(1);
  expect(costOf("dig")).toBeLessThan(0);

  const s = newSessionOf(town(40), "hold", HAD);
  const events = work(s, "pile", 20, 0, 60);
  expect(s.hold!.earthLeft).toBe(0);
  expect(events.filter((e) => e.kind === "no-earth").length).toBeGreaterThan(2);
  work(s, "dig", 20, 0, 1);
  expect(s.hold!.earthLeft).toBeGreaterThan(1);
  // The hill is no endless store.
  for (let i = 0; i < 40; i++) work(s, "dig", -50 + i * 2, 40, 1);
  expect(s.hold!.earthLeft).toBeLessThan(EARTH * 1.6);
});
