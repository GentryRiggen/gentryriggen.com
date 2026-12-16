import { emptySave } from "../../save";
import { cleanWalkerName, walkerNameOf, YOUR_WALKER } from "../names";
import { serviceRecord } from "../service";

describe("your Walker's name (0.42.0)", () => {
  it("tidies what was typed and keeps it short", () => {
    expect(cleanWalkerName("  Big   Bertha ")).toBe("Big Bertha");
    expect(cleanWalkerName("a\u0000b\u202Ec\nd")).toBe("a b c d");
    expect(cleanWalkerName("x".repeat(40))).toHaveLength(16);
    expect(Array.from(cleanWalkerName("🤖".repeat(40)))).toHaveLength(16);
    expect(cleanWalkerName("   ")).toBe("");
    expect(cleanWalkerName(7)).toBe("");
  });

  it("goes by Old Thunder until it has one", () => {
    expect(walkerNameOf({ walkerName: "" })).toBe(YOUR_WALKER);
    expect(walkerNameOf({ walkerName: "Bertha" })).toBe("Bertha");
  });
});

describe("your service record (0.42.0)", () => {
  it("is empty before the first battle", () => {
    expect(serviceRecord(emptySave().vs)).toEqual({
      bestAgainst: null,
      worstAgainst: null,
      beaten: 0,
    });
  });

  it("finds who you beat most and who beats you most", () => {
    const vs = {
      ...emptySave().vs,
      brix: { won: 4, lost: 1 },
      rook: { won: 2, lost: 3 },
      wren: { won: 0, lost: 3 },
    };
    const record = serviceRecord(vs);
    expect(record.bestAgainst?.commander.id).toBe("brix");
    expect(record.bestAgainst?.count).toBe(4);
    // A tie goes to the harder one.
    expect(record.worstAgainst?.commander.id).toBe("wren");
    expect(record.beaten).toBe(2);
  });
});
