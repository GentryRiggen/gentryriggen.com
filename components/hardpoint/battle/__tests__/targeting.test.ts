import { battle, card, mech } from "@/lib/hardpoint/battle/testing/fixtures";
import { orderPlaces, placeKey, summarize, targetsFor } from "../targeting";

describe("targetsFor", () => {
  it("previews a hidden target honestly, from public info only", () => {
    const s = battle({ 0: mech("scout") }, { 0: mech("lancer") });
    const targets = targetsFor(s, { kind: "mech", slot: 0 });
    // A face-down 3 could be a Lancer (dies) or a Brawler (survives, hits back).
    expect(targets.get(placeKey("enemy", 0))?.preview).toEqual({
      main: "-3 ?",
      back: "may hit back",
      isRisky: true,
      hit: 3,
      wrecks: "maybe",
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
    s.sides.player.hand = [card(501, "brawler")];
    const targets = targetsFor(s, { kind: "card", uid: 501 });
    expect(targets.size).toBe(5);
    expect(targets.has(placeKey("player", 0))).toBe(false);
    s.sides.player.power = 2;
    expect(targetsFor(s, { kind: "card", uid: 501 }).size).toBe(0);
  });

  it("lights only the slots this card fits, whatever else is in hand", () => {
    const s = battle();
    s.sides.player.hand = [
      card(501, "militia"),
      card(502, "mortar"),
      card(503, "mortar"),
    ];
    const slots = (uid: number) => [
      ...targetsFor(s, { kind: "card", uid }).keys(),
    ];
    const back = ([3, 4, 5] as const).map((n) => placeKey("player", n));
    expect(slots(501)).toHaveLength(6);
    expect(slots(502)).toEqual(back);
    // The second copy too.
    expect(slots(503)).toEqual(back);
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
    ).toEqual({
      main: "Destroyed",
      back: null,
      isRisky: false,
      hit: 3,
      wrecks: "yes",
    });
  });
});

describe("targetsFor: orders (0.9.0)", () => {
  it("a lane order lights both slots of each legal lane, with a preview", () => {
    const s = battle(
      {},
      { 1: mech("strider"), 4: mech("brawler", { revealed: true }) }
    );
    s.sides.player.hand = [card(900, "barrage")];
    const targets = targetsFor(s, { kind: "card", uid: 900 });
    expect([...targets.keys()].sort()).toEqual(
      [placeKey("enemy", 1), placeKey("enemy", 4)].sort()
    );
    const action = {
      type: "order",
      card: 900,
      target: { kind: "lane", lane: 1 },
    };
    expect(targets.get(placeKey("enemy", 1))).toMatchObject({
      action,
      // A face-down 2 is a Strider, a Mortar or a Spotter (3 hull or less,
      // pop) or a Bulwark (survives): it might pop.
      preview: { main: "-3 ?" },
      label: "Barrage",
    });
    expect(targets.get(placeKey("enemy", 4))?.preview?.main).toBe("-3");
  });

  it("Barrage reads the enemy's faction: Dug In and its pool", () => {
    const s = battle({}, { 1: mech("mortar"), 4: mech("mortar") }, "player", {
      enemy: "brass",
    });
    s.sides.player.hand = [card(900, "barrage")];
    const targets = targetsFor(s, { kind: "card", uid: 900 });
    // Brass 2s are a Bulwark or a Mortar. Dug In takes the front's hit to
    // 2 and the back still takes 3; a Mortar (2 hull) may pop in either.
    expect(targets.get(placeKey("enemy", 1))?.preview?.main).toBe("-2 ?");
    expect(targets.get(placeKey("enemy", 4))?.preview?.main).toBe("-3 ?");
    // The front's preview says Dug In cut it; the back's doesn't.
    expect(targets.get(placeKey("enemy", 1))?.preview?.dugIn).toBe("brass");
    expect(targets.get(placeKey("enemy", 4))?.preview?.dugIn).toBeUndefined();
  });

  it("marks a shot or a gun hit Dug In cut, and only when it did", () => {
    const s = battle(
      { 0: mech("brawler", { revealed: true }) },
      { 0: mech("militia", { revealed: true }) },
      "player",
      { enemy: "brass" }
    );
    const shot = targetsFor(s, { kind: "mech", slot: 0 });
    expect(shot.get(placeKey("enemy", 0))?.preview?.dugIn).toBe("brass");
    // The gun's 1 can't go below 1: nothing was cut.
    const gun = targetsFor(s, { kind: "gun" });
    expect(gun.get(placeKey("enemy", 0))?.preview?.dugIn).toBeUndefined();
    s.sides.enemy.faction = "rattlers";
    expect(
      targetsFor(s, { kind: "mech", slot: 0 }).get(placeKey("enemy", 0))
        ?.preview?.dugIn
    ).toBeUndefined();
  });

  it("a Flare shows any enemy slot that isn't face-up, empty-looking ones too", () => {
    const s = battle(
      {},
      { 0: mech("brawler"), 1: mech("scout", { revealed: true }) }
    );
    s.sides.player.hand = [card(900, "flare")];
    const targets = targetsFor(s, { kind: "card", uid: 900 });
    expect(targets.has(placeKey("enemy", 1))).toBe(false);
    expect(targets.size).toBe(5);
    expect(targets.get(placeKey("enemy", 0))).toMatchObject({
      preview: { main: "Show", tone: "info" },
      label: "Show",
    });
    expect(targets.get(placeKey("enemy", 2))).toMatchObject({
      preview: null,
      label: "Show",
    });
  });

  it("Field Repair can aim at your own Walker", () => {
    const s = battle();
    s.sides.player.hand = [card(900, "fieldRepair")];
    s.sides.player.walker = s.sides.player.walkerMax - 1;
    const targets = targetsFor(s, { kind: "card", uid: 900 });
    expect([...targets.keys()]).toEqual([placeKey("player", "walker")]);
    expect(targets.get(placeKey("player", "walker"))?.preview).toMatchObject({
      main: "+1",
      tone: "heal",
    });
  });

  it("places an order by whoever played it", () => {
    const lane = { kind: "lane", lane: 2 } as const;
    expect(orderPlaces("barrage", lane, "enemy")).toEqual([
      placeKey("player", 2),
      placeKey("player", 5),
    ]);
    expect(orderPlaces("emp", { kind: "mech", slot: 4 }, "enemy")).toEqual([
      placeKey("player", 4),
    ]);
    expect(orderPlaces("flare", { kind: "mech", slot: 3 }, "enemy")).toEqual([
      placeKey("player", 3),
    ]);
    expect(orderPlaces("fieldRepair", { kind: "walker" }, "enemy")).toEqual([
      placeKey("enemy", "walker"),
    ]);
  });

  it("plays the copy tapped, not the first one", () => {
    const s = battle({}, { 0: mech("brawler", { revealed: true }) });
    s.sides.player.hand = [card(900, "emp"), card(901, "emp")];
    const targets = targetsFor(s, { kind: "card", uid: 901 });
    expect(targets.get(placeKey("enemy", 0))?.action).toMatchObject({
      card: 901,
    });
  });
});
