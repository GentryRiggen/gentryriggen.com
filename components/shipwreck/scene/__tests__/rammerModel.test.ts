import { QUALITY_TIERS } from "@/lib/shipwreck/playback";
import { SHIP_IDS } from "@/lib/shipwreck/ships";
import { heritage } from "@/lib/shipwreck/ships/heritage";
import { rammerDrawsFullModel } from "../Rammer";

describe("which rammers are drawn as their full model (R12)", () => {
  it("draws the Atlantic Asphalt as her full model on medium and high", () => {
    expect(rammerDrawsFullModel("asphalt", "high")).toBe(true);
    expect(rammerDrawsFullModel("asphalt", "medium")).toBe(true);
  });

  it("keeps the one-draw-call stand-in at the low tier", () => {
    expect(rammerDrawsFullModel("asphalt", "low")).toBe(false);
  });

  it("keeps the stand-in for every other ship and the Hawke's own model", () => {
    for (const q of QUALITY_TIERS) {
      expect(rammerDrawsFullModel("hawke", q)).toBe(false);
      for (const id of SHIP_IDS)
        if (id !== "asphalt") expect(rammerDrawsFullModel(id, q)).toBe(false);
    }
  });

  it("is the riverboat's own rammer in her story", () => {
    expect(heritage.rammer?.kind).toBe("asphalt");
  });
});
