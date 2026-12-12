import { ramRun } from "@/lib/shipwreck/ram/ramSpec";
import { SHIP_IDS, getShip, specFor } from "@/lib/shipwreck/ships";
import { heritage } from "@/lib/shipwreck/ships/heritage";
import { bowOf } from "@/lib/shipwreck/ram/bow";
import { doria } from "@/lib/shipwreck/ships/doria";
import { STOCKHOLM_CRUSH_FROM } from "../../model/stockholmRecipe";
import {
  rammerDrawsFullModel,
  rammerFullModelCrushes,
  rammerModelQuality,
} from "../Rammer";
import { createBowCrush, fullCrushPileM } from "../rammerCrush";

const FULL = ["asphalt", "heritage", "stockholm", "doria"];

describe("which rammers are drawn as their full model (R12)", () => {
  it("draws the Atlantic Asphalt, the American Heritage, the Stockholm and the Andrea Doria as their full models", () => {
    for (const id of FULL) expect(rammerDrawsFullModel(id as never)).toBe(true);
  });

  it("keeps the stand-in for every other ship and the Hawke's own model", () => {
    expect(rammerDrawsFullModel("hawke")).toBe(false);
    for (const id of SHIP_IDS)
      if (!FULL.includes(id)) expect(rammerDrawsFullModel(id)).toBe(false);
  });

  it("builds her as on the stage on medium and high, lighter on low", () => {
    expect(rammerModelQuality("high")).toBe("high");
    expect(rammerModelQuality("medium")).toBe("high");
    expect(rammerModelQuality("low")).toBe("low");
  });

  it("draws the other ship in full in both river crashes and in ram mode", () => {
    // The riverboat's story: the tanker strikes her.
    expect(heritage.rammer?.kind).toBe("asphalt");
    // The tanker's own story (the riverboat's afternoon, the blow swapped):
    // the riverboat strikes her.
    const swap = specFor("asphalt", "heritage").rammer!.kind;
    expect(swap).toBe("heritage");
    expect(rammerDrawsFullModel(swap)).toBe(true);
    // Ram mode, either as the rammer.
    for (const kind of ["asphalt", "heritage"] as const) {
      const r = ramRun("titanic", kind).target.rammer!;
      expect(r.kind).toBe(kind);
      expect(rammerDrawsFullModel(r.kind)).toBe(true);
    }
  });
});

describe("the Stockholm in full with her crushed bow (the Doria's R8)", () => {
  it("draws her in full in the Doria's night, its swap and ram mode", () => {
    expect(doria.rammer?.kind).toBe("stockholm");
    expect(rammerDrawsFullModel("stockholm")).toBe(true);
    // The Stockholm's own story: the Doria strikes her, in full too.
    const swap = specFor("stockholm", "doria").rammer!.kind;
    expect(swap).toBe("doria");
    expect(rammerDrawsFullModel(swap)).toBe(true);
    for (const kind of ["stockholm", "doria"] as const) {
      const r = ramRun("titanic", kind).target.rammer!;
      expect(r.kind).toBe(kind);
      expect(rammerDrawsFullModel(r.kind)).toBe(true);
    }
  });

  it("crushes the Stockholm's and the Doria's bows, never the river pair's", () => {
    expect(rammerFullModelCrushes("stockholm")).toBe(true);
    expect(rammerFullModelCrushes("doria")).toBe(true);
    expect(rammerFullModelCrushes("asphalt")).toBe(false);
    expect(rammerFullModelCrushes("heritage")).toBe(false);
    expect(rammerFullModelCrushes("hawke")).toBe(false);
    for (const id of SHIP_IDS)
      if (!FULL.includes(id)) expect(rammerFullModelCrushes(id)).toBe(false);
  });

  it("crushes her bow as far as her model was built to crush, and no farther back", () => {
    const crushM = doria.rammer!.crushM!;
    // The ram model's crush is the line her recipe drew her columns to.
    expect(crushM).toBeCloseTo(STOCKHOLM_CRUSH_FROM, 1);
    const stockholm = getShip("stockholm");
    const u = createBowCrush(bowOf(stockholm).stemX, crushM);
    expect(u.uCrushBowX.value).toBe(bowOf(stockholm).stemX);
    expect(u.uCrushM.value).toBe(crushM);
    // Unsmashed, she is the model as built.
    expect(u.uCrushSmash.value).toBe(0);
    // The pile: deeper than the stand-in's, within 4–8 m.
    expect(u.uCrushPile.value).toBe(fullCrushPileM(crushM));
    expect(fullCrushPileM(crushM)).toBeGreaterThanOrEqual(4);
    expect(fullCrushPileM(60)).toBe(8);
    expect(fullCrushPileM(1)).toBe(4);
  });
});
