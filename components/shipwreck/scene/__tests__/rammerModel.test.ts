import { QUALITY_TIERS } from "@/lib/shipwreck/playback";
import { ramRun } from "@/lib/shipwreck/ram/ramSpec";
import { SHIP_IDS, specFor } from "@/lib/shipwreck/ships";
import { heritage } from "@/lib/shipwreck/ships/heritage";
import { rammerDrawsFullModel, rammerModelQuality } from "../Rammer";

describe("which rammers are drawn as their full model (R12)", () => {
  it("draws the Atlantic Asphalt and the American Heritage as their full models", () => {
    expect(rammerDrawsFullModel("asphalt")).toBe(true);
    expect(rammerDrawsFullModel("heritage")).toBe(true);
  });

  it("keeps the stand-in for every other ship and the Hawke's own model", () => {
    expect(rammerDrawsFullModel("hawke")).toBe(false);
    for (const id of SHIP_IDS)
      if (id !== "asphalt" && id !== "heritage")
        expect(rammerDrawsFullModel(id)).toBe(false);
  });

  it("builds her as on the stage on medium and high, lighter on low", () => {
    expect(rammerModelQuality("high")).toBe("high");
    expect(rammerModelQuality("medium")).toBe("high");
    expect(rammerModelQuality("low")).toBe("low");
    for (const q of QUALITY_TIERS) expect(rammerModelQuality(q)).toBeTruthy();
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
