import { SHIP_IDS } from "@/lib/shipwreck/ships";
import { layoutLineup, rowBounds } from "../layout";
import { labelHeight, labelWidth, placeLabels, type Label } from "../labels";
import type { Placed } from "../layout";
import { fitView } from "../view";

const placed = layoutLineup("lie");
const bounds = rowBounds(placed);

/** Two names whose boxes (bottom middle at x, y; up their height) touch. */
function overlap(ls: readonly Label[]) {
  for (let i = 0; i < ls.length; i++)
    for (let j = i + 1; j < ls.length; j++) {
      const a = ls[i];
      const b = ls[j];
      const dx = Math.abs(a.x - b.x);
      const apart =
        a.y - labelHeight(a.sub) >= b.y || b.y - labelHeight(b.sub) >= a.y;
      if (
        dx < (labelWidth(a.text, a.sub) + labelWidth(b.text, b.sub)) / 2 &&
        !apart
      )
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
    // Both ships of the Andrea Doria's night are named (1.45), the Queen
    // Elizabeth too (1.47), and the Carpathia still is in the longer row.
    expect(ls.map((l) => l.id)).toEqual(
      expect.arrayContaining([
        "esb",
        "titanic",
        "doria",
        "stockholm",
        "elizabeth",
        "empress",
        "carpathia",
      ])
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
      expect(l.x - labelWidth(l.text, l.sub) / 2).toBeGreaterThanOrEqual(0);
      expect(l.x + labelWidth(l.text, l.sub) / 2).toBeLessThanOrEqual(size.w);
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

  it("names the 44 m Endurance, the shortest ship, on a phone, but no other small ship (1.44)", () => {
    const size = { w: 390, h: 844 };
    for (const mode of ["lie", "stand"] as const) {
      const row = layoutLineup(mode);
      const ls = placeLabels(
        row,
        fitView(rowBounds(row), size.w / size.h),
        size,
        null
      );
      const ids = ls.map((l) => l.id);
      expect(ids).toContain("endurance");
      expect(ids).not.toContain("carpathia");
      expect(ids).not.toContain("arizona");
      expect(overlap(ls)).toBeNull();
    }
  });

  it("names the Vasa, the oldest ship (1628), beside the giants on a phone and a wide screen (1.55)", () => {
    for (const size of [
      { w: 390, h: 844 },
      { w: 1133, h: 744 },
    ])
      for (const mode of ["lie", "stand"] as const) {
        const row = layoutLineup(mode);
        const ls = placeLabels(
          row,
          fitView(rowBounds(row), size.w / size.h),
          size,
          null
        );
        const vasa = ls.find((l) => l.id === "vasa");
        expect([mode, size.w, vasa?.text]).toEqual([mode, size.w, "Vasa"]);
        expect(overlap(ls)).toBeNull();
      }
  });

  it("names the Lexington, one of the longest ships, beside the liners on a phone on its side and on an iPad (1.61)", () => {
    // An upright phone names only the giants (not the Titanic either); so
    // does an upright iPad with the row lying, since the Tokio Express.
    for (const size of [
      { w: 844, h: 390 },
      { w: 744, h: 1133 },
      { w: 1133, h: 744 },
    ])
      for (const mode of ["lie", "stand"] as const) {
        if (size.w === 744 && mode === "lie") continue;
        const row = layoutLineup(mode);
        const ls = placeLabels(
          row,
          fitView(rowBounds(row), size.w / size.h),
          size,
          null
        );
        const lex = ls.find((l) => l.id === "lexington");
        expect([mode, size.w, lex?.text]).toEqual([mode, size.w, "Lexington"]);
        expect(overlap(ls)).toBeNull();
      }
  });

  it("names the Icon of the Seas and the longest ships, lying, on an upright iPad and a phone", () => {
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
        expect(l.x - labelWidth(l.text, l.sub) / 2).toBeGreaterThanOrEqual(0);
        expect(l.x + labelWidth(l.text, l.sub) / 2).toBeLessThanOrEqual(size.w);
      }
      if (size.w >= 744)
        expect(ls.map((l) => l.id)).toEqual(
          expect.arrayContaining(["icon", "tokio"])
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
    // Only the longest and the two-line names (the Seas ships) skip the
    // size rule: the Normandie, smaller than a name on a phone, stays
    // unnamed here.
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

describe("the two Queens, and a longer row (1.48)", () => {
  const WIDE = [
    { w: 1133, h: 744 },
    { w: 1180, h: 820 },
    { w: 1280, h: 720 },
  ];

  it.each(WIDE)(
    "names the Queen Mary and the Queen Elizabeth side by side at $w x $h, lying and standing",
    (size) => {
      for (const mode of ["lie", "stand"] as const) {
        const row = layoutLineup(mode);
        const ls = placeLabels(
          row,
          fitView(rowBounds(row), size.w / size.h),
          size,
          null
        );
        expect(ls.map((l) => l.id)).toEqual(
          expect.arrayContaining(["mary", "elizabeth"])
        );
        expect(ls.find((l) => l.id === "mary")?.text).toBe("Queen Mary");
        // A name there by the row's share alone never takes the shortest
        // ship's room (the Endurance's, 1.44).
        expect(ls.map((l) => l.id)).toContain("endurance");
        expect(overlap(ls)).toBeNull();
      }
    }
  );

  it("names a small ship beside a big one on a wide screen however far out the view is, as in a longer row", () => {
    // A longer row draws every ship smaller on screen; the floor there is
    // a share of the biggest thing on screen, so the 90 m American
    // Heritage keeps her name beside the Empire State Building and the
    // Icon at any zoom (a pixel floor dropped her at the Queen Mary's row;
    // the 44 m Endurance, the shortest, is named anyway).
    const size = { w: 1133, h: 744 };
    for (const mode of ["lie", "stand"] as const) {
      const row = layoutLineup(mode).filter((p) =>
        ["esb", "icon", "heritage", "endurance"].includes(p.item.id)
      );
      const fit = fitView(rowBounds(row), size.w / size.h);
      for (const k of [1, 2, 4, 8]) {
        const ids = placeLabels(
          row,
          { ...fit, halfW: fit.halfW * k },
          size,
          null
        ).map((l) => l.id);
        expect(ids).toEqual(
          expect.arrayContaining(["esb", "icon", "heritage"])
        );
      }
    }
  });

  it("names neither the school bus nor the whale in the whole row on a wide screen", () => {
    const size = { w: 1133, h: 744 };
    for (const mode of ["lie", "stand"] as const) {
      const row = layoutLineup(mode);
      const ids = placeLabels(
        row,
        fitView(rowBounds(row), size.w / size.h),
        size,
        null
      ).map((l) => l.id);
      expect(ids).not.toContain("bus");
      expect(ids).not.toContain("whale");
    }
  });
});

describe("the Seas ships' whole names (1.41)", () => {
  const SEAS = [
    ["icon", "Icon"],
    ["legend", "Legend"],
    ["wonder", "Wonder"],
  ] as const;
  const SIZES = [
    { w: 1180, h: 820 }, // iPad on its side
    { w: 390, h: 844 }, // phone held upright
    { w: 844, h: 390 }, // phone on its side
  ];
  const fullRow = (ps: readonly Placed[], size: { w: number; h: number }) =>
    placeLabels(ps, fitView(rowBounds(ps), size.w / size.h), size, null);
  /** The row as it was before the second line: one-line short names. */
  const oneLine = placed.map((p) => {
    const item = { ...p.item };
    delete item.subName;
    return { ...p, item };
  });

  it.each(SIZES)(
    "names all three, both lines, in the whole row at $w x $h, overlapping nothing",
    (size) => {
      const ls = fullRow(placed, size);
      for (const [id, text] of SEAS) {
        const l = ls.find((x) => x.id === id);
        expect(l).toMatchObject({ text, sub: "of the Seas", on: false });
        // All of it on screen.
        const half = labelWidth(l!.text, l!.sub) / 2;
        expect(l!.x - half).toBeGreaterThanOrEqual(0);
        expect(l!.x + half).toBeLessThanOrEqual(size.w);
        expect(l!.y - labelHeight(l!.sub)).toBeGreaterThanOrEqual(0);
      }
      expect(overlap(ls)).toBeNull();
    }
  );

  it.each(SIZES)("takes no other ship's name away at $w x $h", (size) => {
    const ls = fullRow(placed, size);
    const before = fullRow(oneLine, size);
    const seas = new Set<string>(SEAS.map(([id]) => id));
    // The same names, one line each (a name may lift a row to clear a
    // taller Seas name: the Normandie's beside the Wonder's). Lifting can
    // also make room for one more name, on a phone on its side (1.88).
    const others = (xs: readonly Label[]) =>
      xs
        .filter((l) => !seas.has(l.id))
        .map((l) => ({ id: l.id, text: l.text, sub: l.sub }))
        .sort((a, b) => a.id.localeCompare(b.id));
    expect(others(ls)).toEqual(expect.arrayContaining(others(before)));
    for (const l of ls) if (!seas.has(l.id)) expect(l.sub).toBeUndefined();
  });

  it("steps the three up the row in its order on a phone held upright", () => {
    const ls = fullRow(placed, { w: 390, h: 844 });
    const y = (id: string) => ls.find((l) => l.id === id)!.y;
    expect(y("icon")).toBeGreaterThan(y("legend"));
    expect(y("legend")).toBeGreaterThan(y("wonder"));
  });

  it("measures a two-line name by its longer line and both rows", () => {
    expect(labelWidth("Icon", "of the Seas")).toBeGreaterThan(
      labelWidth("Icon")
    );
    expect(labelWidth("Icon", "of the Seas")).toBe(
      labelWidth("Legend", "of the Seas")
    );
    expect(labelHeight("of the Seas")).toBeGreaterThan(labelHeight());
  });
});
