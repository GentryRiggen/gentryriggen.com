import { battle, mech } from "@/lib/hardpoint/battle/testing/fixtures";
import { placeKey, summarize, targetsFor } from "../targeting";

describe("targetsFor", () => {
  it("previews a hidden target honestly, from public info only", () => {
    const s = battle({ 0: mech("scout") }, { 0: mech("lancer") });
    const targets = targetsFor(s, { kind: "mech", slot: 0 });
    // A face-down 3 could be a Lancer (dies) or a Brawler (survives, hits back).
    expect(targets.get(placeKey("enemy", 0))?.preview).toEqual({
      main: "-2 ?",
      back: "may hit back",
      isRisky: true,
    });
  });

  it("offers the Walker when the lane is open", () => {
    const s = battle({ 1: mech("brawler") }, { 0: mech("scout") });
    const targets = targetsFor(s, { kind: "mech", slot: 1 });
    expect([...targets.keys()]).toEqual([placeKey("enemy", "walker")]);
    expect(targets.get(placeKey("enemy", "walker"))?.preview?.main).toBe("-3");
  });

  it("lists empty own slots for an affordable card", () => {
    const s = battle({ 0: mech("scout") });
    s.sides.player.hand = [{ uid: 501, unit: "brawler" }];
    const targets = targetsFor(s, { kind: "card", uid: 501 });
    expect(targets.size).toBe(5);
    expect(targets.has(placeKey("player", 0))).toBe(false);
    s.sides.player.power = 2;
    expect(targetsFor(s, { kind: "card", uid: 501 }).size).toBe(0);
  });

  it("aims the Walker gun only at revealed mechs", () => {
    const s = battle(
      {},
      { 0: mech("brawler", { revealed: true }), 1: mech("scout") }
    );
    const targets = targetsFor(s, { kind: "gun" });
    expect([...targets.keys()]).toEqual([placeKey("enemy", 0)]);
  });

  it("summarizes certain outcomes", () => {
    expect(
      summarize([
        {
          weight: 1,
          unit: "scout",
          damage: 3,
          destroyed: true,
          back: 0,
          attackerDestroyed: false,
        },
      ])
    ).toEqual({ main: "DESTROYED", back: null, isRisky: false });
  });
});
