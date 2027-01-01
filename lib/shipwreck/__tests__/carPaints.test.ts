import { COLORS, COLOR_IDS } from "@/lib/tides-out/colors";
import { liveryHelp } from "../help";
import { SHIP_IDS, getShip } from "../ships";
import {
  carPaintFrom,
  carPaintId,
  carPaintOf,
  nearestColor,
} from "../ships/carPaints";
import { funnelPaintOf, liveryOfSpec, resolveLivery } from "../ships/types";

describe("car colours (1.105)", () => {
  it.each(SHIP_IDS)("%s takes every one of the garage's colours", (ship) => {
    const spec = getShip(ship);
    for (const hull of COLOR_IDS) {
      const id = carPaintId({ hull, bits: "lime" });
      expect(resolveLivery(spec, id)).toBe(id);
      const livery = liveryOfSpec(spec, id)!;
      expect(livery.fun!.paint.topsides).toBe(COLORS[hull].hex);
      expect(livery.fun!.paint.funnel).toBe(COLORS.lime.hex);
      expect(funnelPaintOf(spec, id)!.funnel).toBe(COLORS.lime.hex);
      // Over one of her real paints.
      expect(liveryOfSpec(spec, livery.fun!.from)!.fun).toBeUndefined();
    }
    expect(liveryHelp(spec, "car-sky-snow")!.title).toBe("Sky and snow");
  });

  it("knows its own ids only", () => {
    expect(carPaintOf("car-cherry-snow")).toEqual({
      hull: "cherry",
      bits: "snow",
    });
    for (const id of ["car-cherry", "car-cherry-plaid", "fun-cunard", null])
      expect(carPaintOf(id)).toBeNull();
    const titanic = getShip("titanic");
    expect(resolveLivery(titanic, "car-cherry-plaid")).toBe("white-star-1912");
  });

  it("starts from what she wears", () => {
    const titanic = getShip("titanic");
    expect(nearestColor(0x121315)).toBe("ink");
    expect(carPaintFrom(liveryOfSpec(titanic, "white-star-1912")!).hull).toBe(
      "ink"
    );
    expect(carPaintFrom(liveryOfSpec(titanic, "car-grape-mint")!)).toEqual({
      hull: "grape",
      bits: "mint",
    });
  });
});
