import { battle, card, mech } from "@/lib/hardpoint/battle/testing/fixtures";
import { infoLine, withDugIn } from "../infoLine";
import { targetsFor } from "../targeting";

const HAMMER =
  "2 damage to every enemy mech in a lane, even unseen. Lane empty after? 1 to their Walker.";

describe("Dug In in the rule line", () => {
  it("says what the enemy's Dug In makes of the damage, worked out", () => {
    const s = battle({}, {}, "player", { enemy: "brass" });
    expect(withDugIn(s, HAMMER, 2)).toBe(
      "2 damage to every enemy mech in a lane, even unseen (1 to their front row: Dug In). Lane empty after? 1 to their Walker."
    );
  });

  it("says nothing when it changes nothing", () => {
    const s = battle({}, {}, "player", { enemy: "brass" });
    // A hit of 1 stays 1.
    expect(withDugIn(s, HAMMER, 1)).toBe(HAMMER);
    s.sides.enemy.faction = "quiet";
    expect(withDugIn(s, HAMMER, 2)).toBe(HAMMER);
    s.sides.enemy.faction = null;
    expect(withDugIn(s, HAMMER, 2)).toBe(HAMMER);
  });

  it("reads Barrage against Brass", () => {
    const s = battle({}, { 1: mech("mortar") }, "player", { enemy: "brass" });
    s.sides.player.hand = [card(900, "barrage")];
    const selection = { kind: "card", uid: 900 } as const;
    expect(infoLine(s, selection, targetsFor(s, selection))).toBe(
      "Barrage: 3 damage to every enemy mech in a lane, hidden ones too (2 to their front row: Dug In). Tap a lane."
    );
  });

  it("reads Hammerfall against Brass", () => {
    const s = battle({}, { 0: mech("brawler") }, "player", {
      player: "brass",
      enemy: "brass",
    });
    s.sides.player.walker = 4;
    const selection = { kind: "overdrive", side: "player" } as const;
    expect(infoLine(s, selection, targetsFor(s, selection))).toBe(
      "Hammerfall: 2 damage to every enemy mech in a lane, even unseen (1 to their front row: Dug In). Lane empty after? 1 to their Walker. Tap a lane."
    );
  });

  it("only reads, watched back: never what to do", () => {
    const s = battle({ 0: mech("brawler") }, { 0: mech("brawler") }, "player", {
      player: "brass",
      enemy: "brass",
    });
    s.sides.player.walker = 4;
    s.sides.player.hand = [card(900, "barrage")];
    const looking = { isLooking: true };
    const none = new Map();
    for (const selection of [
      { kind: "card", uid: 900 },
      { kind: "overdrive", side: "player" },
      { kind: "inspect", side: "player", slot: 0 },
      { kind: "gun" },
    ] as const) {
      const line = infoLine(s, selection, none, looking);
      expect(line).not.toBe("");
      expect(line).not.toMatch(/\bTap\b/);
    }
    // The board it ended on reads the same way.
    expect(infoLine({ ...s, winner: "player" }, null, none, looking)).toBe(
      "Tap anything to read it."
    );
  });
});
