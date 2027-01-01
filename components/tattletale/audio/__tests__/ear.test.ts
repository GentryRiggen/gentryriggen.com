import { GRANS_HOUSE } from "@/lib/tattletale/house/gran";
import { newMemory } from "@/lib/tattletale/memory";
import { newRound } from "@/lib/tattletale/round";
import { Eye } from "../../engine/eye";
import { Ear } from "../ear";
import { TattleSound } from "../tattleSound";

describe("what the band is told", () => {
  it("chase, hunt and chase again, and nothing new once it is over", () => {
    const sound = new TattleSound(() => null, 1);
    const ear = new Ear(sound, new Eye());
    const r = newRound(GRANS_HOUSE, 5, 1, newMemory());
    ear.open();
    expect(ear.beat(r, 0.02)).toBe("count");
    r.phase = "hunt";
    expect(ear.beat(r, 0.02)).toBe("hunt");
    for (let i = 0; i < 2; i += 1) {
      r.gran.doing = { do: "gasp", left: 1 };
      expect(ear.beat(r, 0.02)).toBe("chase");
      r.gran.doing = { do: "huff", left: 1 };
      expect(ear.beat(r, 0.02)).toBe("hunt");
    }
    r.gran.doing = { do: "chase", legs: [], to: { f: 0, x: 3 } };
    expect(ear.beat(r, 0.02)).toBe("chase");
    // Home! The ending is still ringing: the band mustn't strike up again.
    r.phase = "over";
    r.gran.doing = { do: "done" };
    expect(ear.beat(r, 0.02)).toBe("chase");
  });
});
