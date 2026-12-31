import { indexAt } from "../grid";
import { FALLS, RUNS } from "../hold";
import {
  goAgain,
  letItCome,
  newSessionOf,
  setGate,
  stepSession,
  takeBoon,
  useTool as strokeWith,
} from "../session";
import {
  BOON_IDS,
  type BoonId,
  type Session,
  type SessionEvent,
  type Tool,
} from "../types";
import { EARTH, HAD, madeUp } from "./fixtures";
import { Player } from "./player";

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

test("a dry town goes on: held, help offered, and no clock till the next", () => {
  const s = newSessionOf(town(40), "hold", HAD);
  letItCome(s);
  expect(kinds(run(s, RUNS + FALLS + 0.2))).toEqual(["flood", "held"]);
  const hold = s.hold!;
  expect(hold).toMatchObject({ stage: "build", held: 1, flood: 2 });
  expect(hold.earthLeft).toBeGreaterThan(EARTH);
  expect(new Set(hold.offer).size).toBe(3);
  // Building, and the next flood, wait for the pick.
  const { earthLeft } = hold;
  work(s, "pile", 20, 0, 0.5);
  letItCome(s);
  expect(kinds(run(s, 30))).toEqual([]);
  expect(hold.earthLeft).toBe(earthLeft);
  const [first] = hold.offer!;
  takeBoon(
    s,
    BOON_IDS.find((id) => !hold.offer!.includes(id))!
  );
  expect(hold.offer).not.toBeNull();
  takeBoon(s, first);
  expect(hold).toMatchObject({ offer: null, boons: [first], stage: "build" });
  expect(kinds(run(s, 30))).toEqual([]);
  letItCome(s);
  run(s, 1);
  expect(hold).toMatchObject({ stage: "flood", flood: 2 });
  expect(s.gate).toBe(2);
});

describe("help from the town", () => {
  /** A town up on the bank that has held one flood and picked this. */
  const helped = (id: BoonId) => {
    const s = newSessionOf(town(40), "hold", HAD);
    const hold = s.hold!;
    work(s, "pile", 20, 0, 0.5);
    letItCome(s);
    run(s, RUNS + FALLS + 0.2);
    hold.offer = [id];
    const before = hold.earthLeft;
    takeBoon(s, id);
    return { s, hold, before };
  };
  const costOf = (s: Session, tool: Tool, x: number) => {
    const before = s.hold!.earthLeft;
    work(s, tool, x, 40, 0.3);
    return before - s.hold!.earthLeft;
  };

  test("a cart brings earth", () => {
    const { hold, before } = helped("cart");
    expect(hold.earthLeft - before).toBeGreaterThan(EARTH * 0.3);
  });
  test("masons lay stone for the price of earth", () => {
    const dear = costOf(helped("cart").s, "stone", 30);
    expect(costOf(helped("masons").s, "stone", 30)).toBeCloseTo(dear / 3, 0);
  });
  test("the big spade gives twice the earth", () => {
    const once = costOf(helped("cart").s, "dig", 30);
    expect(once).toBeLessThan(0);
    expect(costOf(helped("spade").s, "dig", 30)).toBeCloseTo(once * 2, 0);
  });
  test("clay makes harder what is piled, and what will be", () => {
    const { s } = helped("clay");
    work(s, "pile", 20, 40, 0.5);
    for (const [x, z] of [
      [20, 0],
      [20, 40],
    ])
      expect(s.field.hard[indexAt(x, z)]).toBeCloseTo(0.5);
  });
  test("sandbags and pumps keep a town dry that was not", () => {
    const s = newSessionOf(town(0), "hold", HAD);
    const plain = newSessionOf(town(0), "hold", HAD);
    s.hold!.boons.push("pumps", "sandbags");
    letItCome(s);
    letItCome(plain);
    const lasts = (one: Session) => {
      let t = 0;
      while (one.hold!.stage === "flood" && t < 30) {
        stepSession(one);
        t += 1 / 60;
      }
      return t;
    };
    expect(lasts(s)).toBeGreaterThan(lasts(plain) + 3);
  });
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

describe("a dam across the stream wears", () => {
  /** What flood `n` leaves of a dam: 1 is all of it. */
  const leftOf = (tool: "pile" | "stone", n: number) => {
    const p = new Player(newSessionOf(madeUp({ things: [] }), "hold", HAD));
    p.s.hold!.earthLeft = 99999;
    const { ground, first } = p.s.field;
    const across = [
      [-14, 0],
      [14, 0],
    ] as const;
    for (let i = 0; i < 3; i++) p.stroke(tool, across, 30);
    p.wait(1);
    const built = () =>
      ground.reduce((sum, g, i) => sum + Math.max(0, g - first[i]), 0);
    const was = built();
    p.s.hold!.held = n - 1;
    p.letItCome().wait(8);
    return built() / was;
  };

  test("more in every flood, stone slower than earth but it does too", () => {
    const [early, late] = [leftOf("pile", 1), leftOf("pile", 6)];
    const [stone, lastly] = [leftOf("stone", 6), leftOf("stone", 12)];
    expect(late).toBeLessThan(early - 0.05);
    expect(stone).toBeGreaterThan(late);
    expect(stone).toBeLessThan(0.99);
    expect(lastly).toBeLessThan(stone - 0.05);
  });
});
