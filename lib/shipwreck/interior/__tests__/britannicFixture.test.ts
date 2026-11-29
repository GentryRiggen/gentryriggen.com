import { BRITANNIC_INTERIOR } from "../britannic";
import fixture from "./fixtures/britannicInterior.json";

/**
 * What the Britannic's staircase, cabins, lift, alleyway, tower and
 * forward ward were when they were rebuilt on the liner templates (1.20),
 * captured before the staircase's furniture moved into `liner.ts` (1.21):
 * the templates must keep producing every one of those rooms, doorways,
 * links, shut doors and pieces, to the last digit. Later rooms only add to
 * them: with the new rooms set aside, the data must match the capture item
 * for item, in order (compared as JSON: that is what the fixture is).
 */
const now = JSON.parse(JSON.stringify(BRITANNIC_INTERIOR)) as typeof fixture;

describe("the Britannic's interior data", () => {
  it("is hers", () => {
    expect(now.ship).toBe(fixture.ship);
  });

  // What 1.21 added: these rooms, everything in them, the doorways into
  // them and the red crosses. Everything else must match, in order.
  const added = new Set(["ward-big", "theatre-e"]);
  const isAdded = (item: Record<string, unknown>): boolean =>
    added.has(item.id as string) ||
    added.has(item.room as string) ||
    added.has(item.a as string) ||
    added.has(item.b as string) ||
    item.piece === "red-cross";
  // Each doorway cut into the alleyway for a later room changes its outline
  // (checked below by its bounding box), never anything else about it.
  const sansAlleyOutline = (item: Record<string, unknown>) => {
    if (item.id !== "e-alleyway") return item;
    const { outline: _outline, ...rest } = item;
    return rest;
  };

  for (const key of [
    "rooms",
    "seams",
    "links",
    "shutDoors",
    "furniture",
    "entries",
  ] as const)
    it(`keeps every captured ${key} item, in order, and adds only the new rooms'`, () => {
      const kept = (now[key] as Record<string, unknown>[])
        .filter((item) => !isAdded(item))
        .map(sansAlleyOutline);
      const was = (fixture[key] as Record<string, unknown>[]).map(
        sansAlleyOutline
      );
      expect(kept).toEqual(was);
    });

  it("keeps the alleyway's extent", () => {
    const box = (o: number[][]) => [
      Math.min(...o.map((p) => p[0])),
      Math.max(...o.map((p) => p[0])),
      Math.min(...o.map((p) => p[1])),
      Math.max(...o.map((p) => p[1])),
    ];
    const outline = (rooms: { id: string; outline?: number[][] }[]) =>
      rooms.find((r) => r.id === "e-alleyway")?.outline as number[][];
    expect(box(outline(now.rooms))).toEqual(box(outline(fixture.rooms)));
  });
});
