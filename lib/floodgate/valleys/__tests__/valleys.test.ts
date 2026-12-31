import { FLOOR, HALF, N, worldOf } from "@/lib/floodgate/grid";
import { shownOf } from "@/lib/floodgate/finds";
import { createField, heightAt, waterAt } from "@/lib/floodgate/sim";
import {
  VALLEY_IDS,
  type Field,
  type Valley,
  type ValleyId,
} from "@/lib/floodgate/types";
import { VALLEYS } from "..";

const fields = new Map<ValleyId, Field>();
const fieldOf = (valley: Valley): Field => {
  let field = fields.get(valley.id);
  if (!field) {
    field = createField((x, z) => valley.shape(x, z), valley.sea);
    fields.set(valley.id, field);
  }
  return field;
};

/** One stroke piles this high, and the water climbs behind it. */
const DAM = 3;

/** Things that are meant to stand in the sea. */
const WADES = ["jetty", "signpost"];

describe.each(VALLEY_IDS)("%s", (id) => {
  const valley = VALLEYS[id];
  const { sources, goals, finds, things, hold, sea } = valley;

  it("has the same solid ground every time", () => {
    for (let j = 0; j < N; j += 11) {
      for (let i = 0; i < N; i += 11) {
        const x = worldOf(i);
        const z = worldOf(j);
        const at = valley.shape(x, z);
        expect(valley.shape(x, z)).toEqual(at);
        expect(at.ground).toBeGreaterThan(-9);
        expect(at.ground).toBeLessThan(40);
        expect(at.bed).toBeLessThan(at.ground - 1);
        expect(at.bed).toBeGreaterThan(FLOOR);
        expect(at.hard).toBeGreaterThanOrEqual(0);
        expect(at.hard).toBeLessThanOrEqual(1);
      }
    }
  });

  it("has everything on the map", () => {
    for (const at of [
      ...sources,
      ...goals,
      ...finds,
      ...things,
      valley.gate,
      hold.town,
    ]) {
      expect(Math.max(Math.abs(at.x), Math.abs(at.z))).toBeLessThan(HALF - 1);
    }
  });

  it("stands things on dry ground, off the goals", () => {
    const field = fieldOf(valley);
    for (const { kind, x, z } of things) {
      const name = `${kind} ${x.toFixed(1)}, ${z.toFixed(1)}`;
      if (!WADES.includes(kind)) {
        expect([name, waterAt(field, x, z) < 0.05]).toEqual([name, true]);
      }
      // Palms round an oasis and a castle in its moat belong there.
      if (["palm", "sandcastle"].includes(kind)) continue;
      const near = goals.find((g) => Math.hypot(g.x - x, g.z - z) < g.r);
      expect([name, near?.id]).toEqual([name, undefined]);
    }
  });

  it("sends the river to every thirsty place, with a dam at most", () => {
    const field = fieldOf(valley);
    const top = (kind: string) =>
      Math.min(
        ...sources
          .filter((s) => s.kind === kind)
          .map((s) => heightAt(field, s.x, s.z))
      );
    for (const goal of goals) {
      const from = top(goal.kind === "land" ? "lava" : "water");
      const ground = heightAt(field, goal.x, goal.z);
      expect(from).toBeGreaterThan(ground - DAM);
    }
  });

  it("buries its finds, within reach", () => {
    const field = fieldOf(valley);
    expect(finds).toHaveLength(3);
    for (const find of finds) {
      expect([find.id, shownOf(field, find)]).toEqual([find.id, 0]);
      const over = heightAt(field, find.x, find.z) - (find.y + find.r * 0.7);
      expect(over).toBeGreaterThan(0.4);
      // Three swipes of the spade, no more.
      expect(over).toBeLessThan(5.1);
      expect(valley.shape(find.x, find.z).bed).toBeLessThan(find.y);
    }
  });

  it("has a dry town to keep dry", () => {
    const { town } = hold;
    const homes = things.filter(
      (t) =>
        t.kind === "house" && Math.hypot(t.x - town.x, t.z - town.z) <= town.r
    );
    expect(homes.length).toBeGreaterThanOrEqual(3);
    expect(homes.length).toBe(things.filter((t) => t.kind === "house").length);
    if (sea) {
      for (const { x, z } of homes) {
        expect(valley.shape(x, z).ground).toBeGreaterThan(sea.level + 1);
      }
    }
  });
});
