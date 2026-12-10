import { SHIP_IDS } from "@/lib/shipwreck/ships";
import { layoutLineup, rowBounds } from "../layout";
import { labelWidth, placeLabels } from "../labels";
import { fitView } from "../view";

const placed = layoutLineup("lie");
const bounds = rowBounds(placed);

function overlap(ls: ReturnType<typeof placeLabels>) {
  for (let i = 0; i < ls.length; i++)
    for (let j = i + 1; j < ls.length; j++) {
      const a = ls[i];
      const b = ls[j];
      const dx = Math.abs(a.x - b.x);
      const dy = Math.abs(a.y - b.y);
      if (dx < (labelWidth(a.text) + labelWidth(b.text)) / 2 && dy < 22)
        return [a.id, b.id];
    }
  return null;
}

describe("placeLabels", () => {
  it("names the ships on a wide screen showing the whole row", () => {
    const size = { w: 1133, h: 744 };
    const ls = placeLabels(
      placed,
      fitView(bounds, size.w / size.h),
      size,
      null
    );
    expect(ls.map((l) => l.id)).toEqual(
      expect.arrayContaining(["esb", "titanic", "carpathia"])
    );
    expect(overlap(ls)).toBeNull();
  });

  it("never lets two names overlap on a phone", () => {
    const size = { w: 390, h: 844 };
    const ls = placeLabels(
      placed,
      fitView(bounds, size.w / size.h),
      size,
      null
    );
    expect(overlap(ls)).toBeNull();
  });

  it("always names the picked thing, however small", () => {
    const size = { w: 390, h: 844 };
    const ls = placeLabels(
      placed,
      fitView(bounds, size.w / size.h),
      size,
      "bus"
    );
    expect(ls.find((l) => l.id === "bus")?.on).toBe(true);
  });

  it("keeps a name on screen while any of its thing is", () => {
    const size = { w: 1000, h: 700 };
    const view = { cx: 200, cy: 0, halfW: 150 };
    for (const l of placeLabels(placed, view, size, null)) {
      expect(l.x - labelWidth(l.text) / 2).toBeGreaterThanOrEqual(0);
      expect(l.x + labelWidth(l.text) / 2).toBeLessThanOrEqual(size.w);
    }
  });

  it("names every ship standing up on a wide screen (a crowded name lifts a row)", () => {
    const stand = layoutLineup("stand");
    const size = { w: 1133, h: 744 };
    const ls = placeLabels(
      stand,
      fitView(rowBounds(stand), size.w / size.h),
      size,
      null
    );
    expect(ls.map((l) => l.id)).toEqual(expect.arrayContaining([...SHIP_IDS]));
    expect(overlap(ls)).toBeNull();
  });

  it("names the Icon of the Seas and the Titanic, lying, on an upright iPad and a phone", () => {
    for (const size of [
      { w: 744, h: 1133 },
      { w: 390, h: 844 },
    ]) {
      const ls = placeLabels(
        placed,
        fitView(bounds, size.w / size.h),
        size,
        null
      );
      expect(overlap(ls)).toBeNull();
      for (const l of ls) {
        expect(l.x - labelWidth(l.text) / 2).toBeGreaterThanOrEqual(0);
        expect(l.x + labelWidth(l.text) / 2).toBeLessThanOrEqual(size.w);
      }
      if (size.w >= 744)
        expect(ls.map((l) => l.id)).toEqual(
          expect.arrayContaining(["icon", "titanic"])
        );
    }
  });

  it("names the Wonder of the Seas lying on a wide screen, all of her name on screen", () => {
    const size = { w: 1133, h: 744 };
    const ls = placeLabels(
      placed,
      fitView(bounds, size.w / size.h),
      size,
      null
    );
    const w = ls.find((l) => l.id === "wonder");
    expect(w).toBeDefined();
    expect(w!.x - labelWidth(w!.text) / 2).toBeGreaterThanOrEqual(0);
    expect(w!.x + labelWidth(w!.text) / 2).toBeLessThanOrEqual(size.w);
    expect(w!.y).toBeGreaterThanOrEqual(22);
    expect(overlap(ls)).toBeNull();
  });

  it("names the Icon of the Seas, lying, on a phone (the longest ship on screen always has her name)", () => {
    const size = { w: 390, h: 844 };
    const ls = placeLabels(
      placed,
      fitView(bounds, size.w / size.h),
      size,
      null
    );
    expect(ls.map((l) => l.id)).toContain("icon");
    expect(overlap(ls)).toBeNull();
    // Only the longest skips the size rule: the Normandie, the next
    // longest and smaller than a name on a phone, stays unnamed here.
    expect(ls.map((l) => l.id)).not.toContain("normandie");
  });

  it("names the Normandie lying on an upright iPad, beside the Icon", () => {
    const size = { w: 744, h: 1133 };
    const ls = placeLabels(
      placed,
      fitView(bounds, size.w / size.h),
      size,
      null
    );
    expect(ls.map((l) => l.id)).toEqual(
      expect.arrayContaining(["icon", "normandie"])
    );
    expect(overlap(ls)).toBeNull();
  });
});
