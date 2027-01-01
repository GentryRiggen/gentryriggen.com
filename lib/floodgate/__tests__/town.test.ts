/** What the towns are made of, and how one grows while it is played. */
import { HALF } from "../grid";
import { newSession, otherWish, putItBack } from "../session";
import { createField, heightAt, waterAt } from "../sim";
import { KINDS } from "../things";
import { ALL_FOLK, FOLK, NOTHING_HAD, RANK_AT } from "../town";
import { thingsOf } from "../townRun";
import { TOWNS } from "../towns";
import {
  VALLEY_IDS,
  type Gift,
  type Mode,
  type SessionEvent,
  type ThingPut,
  type TownHad,
  type ValleyId,
} from "../types";
import { VALLEYS } from "../valleys";
import { playIn, Player } from "./player";

const everything = (id: ValleyId): TownHad => ({
  ...NOTHING_HAD,
  goals: Object.keys(TOWNS[id].goals),
  wishes: TOWNS[id].wishes.map((w) => w.id),
  finds: 3,
  drops: 18,
  held: 5,
});
const reach = (t: ThingPut): number => KINDS[t.kind].r * (t.size ?? 1);
const apart = (
  a: { x: number; z: number },
  b: { x: number; z: number }
): number => Math.hypot(a.x - b.x, a.z - b.z);
const named = (t: ThingPut): string => `${t.kind} ${t.x},${t.z}`;

it("has as many folk as there is to do", () => {
  for (const id of VALLEY_IDS) {
    const { goals, wishes, finds, ranks } = TOWNS[id];
    const places = VALLEYS[id].goals.map((g) => g.id);
    expect(Object.keys(goals).sort()).toEqual([...places].sort());
    expect(finds).toHaveLength(VALLEYS[id].finds.length);
    expect(ranks).toHaveLength(5);
    const most =
      places.length * FOLK.goal +
      wishes.length * FOLK.wish +
      finds.length * FOLK.find +
      5 * FOLK.held +
      18 * FOLK.drop;
    expect(most).toBe(ALL_FOLK);
  }
  expect(RANK_AT[RANK_AT.length - 1]).toBe(ALL_FOLK);
});

it("names every wish once, after its valley", () => {
  const ids = VALLEY_IDS.flatMap((v) => TOWNS[v].wishes.map((w) => w.id));
  expect(new Set(ids).size).toBe(ids.length);
  for (const v of VALLEY_IDS)
    for (const { id, after } of TOWNS[v].wishes) {
      expect(id.startsWith(`${v}-`)).toBe(true);
      if (after) expect(Object.keys(TOWNS[v].goals)).toContain(after);
    }
});

describe.each(VALLEY_IDS)("the town of %s", (id) => {
  const plan = TOWNS[id];
  const valley = VALLEYS[id];
  const field = createField(valley.shape, valley.sea);
  const things = thingsOf(plan, everything(id));

  it("puts something up for everything that is done", () => {
    const gifts: readonly Gift[] = [
      ...Object.values(plan.goals),
      ...plan.finds,
      ...plan.ranks,
    ];
    for (const g of gifts) expect(g.things.length).toBeGreaterThan(0);
    for (const w of plan.wishes) expect(w.things.length).toBeGreaterThan(0);
  });

  it("stands on fairly level, dry ground", () => {
    for (const t of things) {
      const r = reach(t);
      expect(Math.max(Math.abs(t.x), Math.abs(t.z)) + r).toBeLessThan(HALF);
      const high = Array.from({ length: 12 }, (_, i) => {
        const [x, z] = [
          t.x + Math.cos((i * Math.PI) / 6) * r,
          t.z + Math.sin((i * Math.PI) / 6) * r,
        ];
        expect([named(t), waterAt(field, x, z)]).toEqual([named(t), 0]);
        return heightAt(field, x, z);
      });
      const slope = Math.max(...high) - Math.min(...high);
      expect([named(t), slope > 2]).toEqual([named(t), false]);
    }
  });

  it("leaves the places, the finds and each other room", () => {
    const all = [...valley.things, ...things];
    const near: string[] = [];
    things.forEach((t, k) => {
      const r = reach(t);
      for (const g of [...valley.goals, ...valley.finds])
        if (apart(t, g) < g.r + r) near.push(`${named(t)} in ${g.id}`);
      for (const o of all.slice(0, valley.things.length + k))
        if (apart(t, o) < (r + reach(o)) * 0.95)
          near.push(`${named(t)} in ${named(o)}`);
    });
    expect(near).toEqual([]);
  });

  it("has its road on dry land at the edge, or at the jetty", () => {
    const { x, z } = plan.road;
    expect(waterAt(field, x, z)).toBe(0);
    if (id !== "volcano")
      expect(Math.max(Math.abs(x), Math.abs(z))).toBeGreaterThan(HALF - 3);
  });
});

/** A thing done, without the work: its part of the land is under water. */
const wake = (p: Player, id: string): SessionEvent[] => {
  const from = p.events.length;
  const { goal } = p.s.goals.find((g) => g.goal.id === id)!;
  const { water } = p.s.field;
  p.waitFor(() => {
    for (let i = 0; i < water.length; i++) {
      const x = (i % 256) / 2 - 63.75;
      const z = Math.floor(i / 256) / 2 - 63.75;
      if (Math.hypot(x - goal.x, z - goal.z) < goal.r)
        water[i] = Math.max(water[i], 1);
    }
    return p.events.slice(from).some((e) => e.kind === "goal");
  }, 20);
  return p.events.slice(from);
};
const kinds = (events: readonly SessionEvent[]): string[] =>
  events.map((e) => e.kind).filter((k) => /goal|grew|rank|wish/.test(k));
const start = (town: TownHad, mode: Mode = "play", id: ValleyId = "creek") =>
  new Player(newSession(id, mode, { goals: [], finds: [], town }));

describe("a town in play", () => {
  it("grows when a place wakes, and its things go up one by one", () => {
    const p = playIn("creek");
    expect(p.s.town).toMatchObject({ folk: 0, rank: 0, wish: null });
    const at = p.s.things.length;
    expect(kinds(wake(p, "fountain"))).toEqual(["goal", "grew", "rank"]);
    expect(p.s.town).toMatchObject({ folk: FOLK.goal, rank: 1 });
    expect(p.s.things).toHaveLength(at);
    const gift = TOWNS.creek.goals.fountain.things;
    const more = [...gift, ...TOWNS.creek.ranks[0].things];
    p.wait(1.5);
    expect(p.s.things).toHaveLength(at + 1);
    expect(p.s.things[at].bornAt).toBeDefined();
    p.wait(more.length * 0.5);
    expect(p.s.things).toHaveLength(at + more.length);
    // One may have to wait until its place is dry.
    expect(p.waitFor(() => p.count("built") === more.length, 30)).toBe(true);
    expect(p.events.some((e) => e.kind === "built" && e.isAgain)).toBe(false);
  });

  it("does not grow again from a place it has had", () => {
    const p = start({ ...NOTHING_HAD, goals: ["fountain"] });
    expect(kinds(wake(p, "fountain"))).toEqual(["goal"]);
    expect(p.s.town!.folk).toBe(FOLK.goal);
  });

  it.each(["play", "hold"] as const)("stands from the start in %s", (mode) => {
    const p = start(everything("creek"), mode);
    const town = thingsOf(TOWNS.creek, everything("creek"));
    expect(p.s.things).toHaveLength(VALLEYS.creek.things.length + town.length);
    expect(p.s.things.every((t) => t.bornAt === undefined)).toBe(true);
    p.wait(1);
    expect(p.events).toEqual([]);
  });

  it("asks for one thing at a time, and for another when told", () => {
    const p = start({ ...NOTHING_HAD, finds: 2 });
    p.wait(5);
    expect(p.s.town!.wish).toBeNull();
    p.wait(2);
    // The duck's pond is asleep.
    const first = p.s.town!.wish!.wish;
    expect(first.id).toBe("creek-swim");
    otherWish(p.s);
    p.wait(0.1);
    expect(p.s.town!.wish!.wish.id).toBe("creek-kite");
    expect(p.count("wish")).toBe(2);
    for (let i = 0; i < 4; i++) otherWish(p.s);
    expect(p.s.town!.wish!.wish).toBe(first);
  });

  it("grants a wish, grows by it and asks again later", () => {
    const p = start({ ...NOTHING_HAD, finds: 2 });
    p.wait(7);
    while (p.s.town!.wish!.wish.id !== "creek-piano") otherWish(p.s);
    const wants = p.s.town!.wish!.wish.wants;
    if (wants.kind !== "toy") throw new Error("Not a toy");
    const from = p.events.length;
    p.toy("piano", wants.at.x, wants.at.z);
    expect(p.waitFor(() => p.count("granted") === 1, 15)).toBe(true);
    const told = p.events.slice(from).filter((e) => e.kind === "grew");
    expect(told).toEqual([
      expect.objectContaining({ why: "wish", more: FOLK.wish, folk: 14 }),
    ]);
    expect(p.s.town!.wish).toBeNull();
    expect(p.s.town!.had.wishes).toEqual(["creek-piano"]);
    p.wait(11);
    expect(p.s.town!.wish).toBeNull();
    p.wait(2);
    expect(p.s.town!.wish).not.toBeNull();
  });

  it("stays when the valley is put back, but its wish starts over", () => {
    const p = start({ ...NOTHING_HAD, finds: 2 });
    p.wait(7);
    wake(p, "fountain");
    const { folk } = p.s.town!;
    p.s.town!.wish!.part = 0.6;
    putItBack(p.s);
    expect(p.s.town).toMatchObject({ folk, wish: { part: 0 } });
    const all = thingsOf(TOWNS.creek, p.s.town!.had);
    expect(p.s.things).toHaveLength(VALLEYS.creek.things.length + all.length);
  });

  it("puts up again what a flood took", () => {
    const p = start({ ...NOTHING_HAD, goals: ["fountain"] });
    p.wait(1);
    const t = p.s.things.find((one) => one.kind === "stall")!;
    const { x, z } = t;
    const count = p.s.things.length;
    t.state = "gone";
    expect(
      p.waitFor(() => p.events.some((e) => e.kind === "built" && e.isAgain), 12)
    ).toBe(true);
    const again = p.s.things.find(
      (one) => one.kind === "stall" && one.state === "fixed" && one.x === x
    );
    expect(again).toMatchObject({ x, z });
    expect(p.s.things.length).toBeLessThanOrEqual(count + 1);
  });
});
