import { canDive } from "../../dive/lie";
import { helpFor } from "../../help";
import { createPlaybackStore } from "../../playback";
import { specFor } from "../../ships";
import type { ShipId } from "../../ships/types";
import { createSimRunner } from "../../sim/run";
import { endWords, historyNote, runEndT } from "../../story";
import { armsOn, shootAtKraken, sideToFire, type Aim } from "../aim";
import { armShapes, armSide, bendArm, DEEP, KNOTS } from "../arms";
import {
  ARM_COUNT,
  armPose,
  BALLS_EACH,
  dragsAt,
  GONE_AT_S,
  gripOf,
  HITS_TO_WIN,
  isTarget,
  newFight,
  stepFight,
  strikeArm,
  type Fight,
} from "../fight";
import { armFor, bangLight, ROCKET_WORTH, ROCKETS } from "../defence";
import { canMeetKraken, KRAKEN_TIMES, krakenSpec, offersDive } from "../run";
import { heldOf, KRAKEN_SHIPS, krakenShipOf } from "../ships";
import { fightLine, KRAKEN_TRUTH, krakenEnd, lostLine } from "../words";

const revenge = specFor("revenge", null);
const SHIPS = Object.keys(KRAKEN_SHIPS) as ShipId[];
const { grips } = krakenShipOf("revenge")!;
const SEEDS = Array.from({ length: 30 }, (_, i) => i * 7 + 1);

function at(seed: number, clock: number): Fight {
  const f = newFight(seed);
  while (f.clock < clock) stepFight(f, 0.1);
  return f;
}

/** Balls into arm `i` until it lets go. */
function takeOff(f: Fight, i: number) {
  let s = strikeArm(f, i);
  while (s === "flinch") s = strikeArm(f, i);
  return s;
}

describe("the kraken's two runs", () => {
  const play = (run: "fight" | "lost", ship: ShipId) => {
    const spec = krakenSpec(specFor(ship), run);
    const r = createSimRunner(spec, spec.realNight, {});
    while (!r.advance(1000));
    return r.track();
  };

  it("is for the ships with an entry, in their own story", () => {
    for (const id of SHIPS) expect(canMeetKraken(specFor(id))).toBe(true);
    expect(canMeetKraken(specFor("olympic"))).toBe(false);
    expect(canMeetKraken(specFor("revenge", "titanic"))).toBe(false);
    expect(canMeetKraken(specFor("titanic", "revenge"))).toBe(false);
    expect(krakenSpec(revenge, "fight")).toBe(krakenSpec(revenge, "fight"));
    expect(revenge.kraken).toBeUndefined();
  });

  it.each(SHIPS)("won: the %s floats, and the card comes at the end", (id) => {
    const track = play("fight", id);
    expect(track.outcome).toBe("floated");
    expect(runEndT(track, null, true)).toBe(KRAKEN_TIMES.end);
    expect(canDive(track, true)).toBe(false);
  });

  it.each(SHIPS)("lost: it drags the %s under in about a minute", (id) => {
    const track = play("lost", id);
    expect(track.outcome).toBe("sank");
    expect(track.sankAtT).toBeGreaterThan(20);
    expect(track.sankAtT).toBeLessThan(75);
    // Every boat is away long before she goes.
    const boats = track.events.filter((e) => e.kind === "boat-lowered");
    expect(boats.length).toBeGreaterThan(0);
    for (const b of boats) expect(b.t).toBeLessThan(track.sankAtT! - 15);
  });

  it("she can be dived to, unless her real wreck is a real place", () => {
    const dives = (id: ShipId) => offersDive(krakenSpec(specFor(id), "lost"));
    expect(dives("revenge")).toBe(true);
    expect(dives("icon")).toBe(true);
    expect(dives("titanic")).toBe(false);
    expect(offersDive(specFor("titanic"))).toBe(true);
  });

  it("none of a ship's own story comes along", () => {
    const spec = krakenSpec(specFor("titanic"), "lost");
    expect(spec.cause).not.toBe("iceberg");
    expect(spec.scripted.every((e) => e.kind === "boat-lowered")).toBe(true);
  });
});

describe("the fight", () => {
  it("is never the same twice, and always has hold of her by the hold", () => {
    const orders = new Set<string>();
    const mirrors = new Set<number>();
    for (const seed of SEEDS) {
      const f = newFight(seed);
      mirrors.add(f.mirror);
      orders.add(
        [...f.arms]
          .sort((a, b) => a.upAt - b.upAt)
          .map((a) => a.grip)
          .join()
      );
      expect(gripOf(at(seed, KRAKEN_TIMES.hold))).toBeGreaterThan(0.95);
    }
    expect(orders.size).toBeGreaterThan(25);
    expect(mirrors.size).toBe(2);
  });

  it("an arm flinches, lets go, sinks and comes back", () => {
    const f = at(3, KRAKEN_TIMES.hold);
    for (let i = 1; i < BALLS_EACH; i += 1)
      expect(strikeArm(f, 0)).toBe("flinch");
    expect(strikeArm(f, 0)).toBe("let-go");
    expect(strikeArm(f, 0)).toBe("miss");
    expect(armPose(f.arms[0], f.clock + GONE_AT_S)).toMatchObject({
      rise: 0,
      hold: 0,
      slap: 1,
    });
    for (let i = 0; i < 150; i += 1) stepFight(f, 0.1);
    expect(isTarget(f.arms[0], f.clock)).toBe(true);
  });

  it("gives up after enough arms, for good", () => {
    const f = at(4, KRAKEN_TIMES.hold);
    for (let i = 0; i < HITS_TO_WIN - 1; i += 1)
      expect(takeOff(f, i)).toBe("let-go");
    expect(takeOff(f, HITS_TO_WIN - 1)).toBe("won");
    for (let i = 0; i < 300; i += 1) expect(stepFight(f, 0.1)).toBe("won");
    expect(gripOf(f)).toBe(0);
    for (const a of f.arms) expect(armPose(a, f.clock).rise).toBe(0);
  });

  it("drags her under when nobody fires, later for every arm that let go", () => {
    const f = at(5, KRAKEN_TIMES.hold);
    const first = dragsAt(f);
    takeOff(f, 0);
    expect(dragsAt(f)).toBeGreaterThan(first);
    let state = stepFight(f, 0.1);
    while (state === "on") state = stepFight(f, 0.1);
    expect(state).toBe("lost");
    expect(f.clock).toBeGreaterThan(dragsAt(f) - 0.2);
  });

  it("never makes a pose that isn't a number", () => {
    const f = at(6, 0);
    for (let t = 0; t < 40; t += 0.25)
      for (const a of f.arms)
        for (const v of Object.values(armPose(a, t))) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(1);
        }
  });
});

describe.each(SHIPS)("the arms round the %s", (id) => {
  const it8 = krakenShipOf(id)!;
  const spec = specFor(id);
  const her = heldOf(spec);

  it.each([1, -1] as const)("hold her without going into her (%i)", (m) => {
    expect(it8.grips).toHaveLength(ARM_COUNT);
    for (let i = 0; i < ARM_COUNT; i += 1) {
      const { grip } = armShapes(it8.grips, her, i, m);
      expect(grip.p).toHaveLength(KNOTS);
      let deepest = 0;
      for (const [x, y, z] of grip.p.slice(DEEP)) {
        // Beside her planking (under her deck's edge), not inside it.
        if (z > spec.sheerZ(x) || z < 0) continue;
        deepest = Math.max(deepest, her.edge(x, z) - Math.abs(y));
      }
      expect(deepest).toBeLessThan(0.15 * her.k);
    }
  });

  it("come up on both sides of her, and are always real numbers", () => {
    const p = new Float32Array(KNOTS * 3);
    const ins = new Float32Array(KNOTS * 3);
    const sides = it8.grips.map((_, i) => armSide(it8.grips, i, 1));
    expect(sides.filter((s) => s === 1)).toHaveLength(ARM_COUNT / 2);
    const f = at(9, KRAKEN_TIMES.hold);
    takeOff(f, 2);
    for (let i = 0; i < ARM_COUNT; i += 1) {
      const shapes = armShapes(it8.grips, her, i, 1);
      for (let t = 0; t < 12; t += 1) {
        const pose = armPose(f.arms[i], f.clock + t);
        bendArm(shapes, pose, t, 0.4, 1, her.k, p, ins);
        expect([...p, ...ins].every(Number.isFinite)).toBe(true);
      }
    }
  });

  it("she has something to fight it with", () => {
    if (it8.defence === "cannons")
      expect(it8.guns?.length ?? 99).toBeGreaterThan(5);
    else expect(it8.from?.length).toBeGreaterThan(0);
  });
});

describe("her rockets and hoses", () => {
  const f = at(11, KRAKEN_TIMES.hold);
  const aims: Aim[] = f.arms.map((_, i) => {
    const side = armSide(grips, i, 1);
    return { x: 40 - i * 12, y: side * 20, z: 15, side };
  });

  it("go for an arm on the side looked at, each its own", () => {
    const taken: number[] = [];
    for (let i = 0; i < ARM_COUNT; i += 1) {
      const arm = armFor(f, aims, "port", 0, 0, taken);
      expect(arm).not.toBeNull();
      expect(taken).not.toContain(arm);
      expect(aims[arm!].side).toBe(i < ARM_COUNT / 2 ? 1 : -1);
      taken.push(arm!);
    }
    expect(armFor(f, aims, "port", 0, 0, taken)).toBeNull();
  });

  it("three lots of rockets win it", () => {
    const g = at(11, KRAKEN_TIMES.hold);
    let taps = 0;
    while (g.wonAt === null && taps < 9) {
      taps += 1;
      const taken: number[] = [];
      for (let i = 0; i < ROCKETS; i += 1) {
        const arm = armFor(g, aims, "port", 0, 0, taken);
        if (arm !== null) taken.push(arm);
      }
      for (const arm of taken) strikeArm(g, arm, ROCKET_WORTH);
      for (let t = 0; t < 50; t += 1) stepFight(g, 0.1);
    }
    expect(taps).toBeLessThanOrEqual(4);
  });

  it("the bang is one soft swell of light", () => {
    expect(bangLight(-1)).toBe(0);
    expect(bangLight(0.08)).toBeCloseTo(1);
    for (let s = 0.1; s < 2; s += 0.05)
      expect(bangLight(s)).toBeLessThanOrEqual(bangLight(s - 0.02));
  });
});

describe("her guns at it", () => {
  const f = at(11, KRAKEN_TIMES.hold);
  const aims: Aim[] = f.arms.map((_, i) => {
    const side = armSide(grips, i, 1);
    return { x: 10 - i * 3, y: side * 9, z: 5, side };
  });
  const gun = {
    x: 0,
    y: 4,
    z: 6,
    ux: 0,
    uy: 1,
  } as unknown as Parameters<typeof shootAtKraken>[0];

  it("hit three times in four, and only arms on their own side", () => {
    let hits = 0;
    for (let k = 0; k < 100; k += 1) {
      const s = shootAtKraken(gun, f, aims, "port", k / 100);
      expect([...s.v, ...s.at, s.flight].every(Number.isFinite)).toBe(true);
      if (s.arm === null) continue;
      hits += 1;
      expect(aims[s.arm].side).toBe(1);
    }
    expect(hits).toBeGreaterThan(70);
    expect(hits).toBeLessThan(85);
  });

  it("fire the side looked at, unless only the other has arms", () => {
    expect(sideToFire(f, aims, "port")).toBe("port");
    const g = at(11, KRAKEN_TIMES.hold);
    for (const i of armsOn(g, aims, "port")) takeOff(g, i);
    expect(sideToFire(g, aims, "port")).toBe("starboard");
  });

  it("a few broadsides win it", () => {
    for (const seed of SEEDS) {
      const g = at(seed, 16);
      let n = 0;
      // Eight balls a broadside, one every seven seconds.
      while (g.wonAt === null && n < 12) {
        n += 1;
        const side = sideToFire(g, aims, "port");
        for (let k = 0; k < 8; k += 1) {
          const luck = ((seed * 31 + n * 17 + k * 7) % 97) / 97;
          const s = shootAtKraken(gun, g, aims, side, luck);
          if (s.arm !== null) strikeArm(g, s.arm);
        }
        for (let t = 0; t < 70; t += 1)
          expect(stepFight(g, 0.1)).not.toBe("lost");
      }
      expect(g.wonAt).not.toBeNull();
      expect(n).toBeLessThanOrEqual(8);
    }
  });
});

describe("the playback of it", () => {
  function fighting() {
    const store = createPlaybackStore();
    store.getState().start(revenge, [], { kraken: "fight" });
    while (!store.getState().done) store.getState().pump();
    store.getState().play();
    return store;
  }
  const run = (store: ReturnType<typeof fighting>, s: number) => {
    for (let i = 0; i < s * 10; i += 1) store.getState().tick(0.1, 1000 + i);
  };

  it("waits at the hold, whatever the speed, until it lets go", () => {
    const store = fighting();
    store.getState().setSpeed(100);
    run(store, 10);
    expect(store.getState().t).toBeLessThan(11);
    run(store, 60);
    expect(store.getState().t).toBe(KRAKEN_TIMES.hold);
    store.getState().seek(1000);
    expect(store.getState().t).toBe(KRAKEN_TIMES.hold);
    store.getState().krakenLetsGo();
    run(store, 20);
    expect(store.getState().t).toBeGreaterThanOrEqual(KRAKEN_TIMES.end);
    // Watch again: it is there to fight again.
    store.getState().play();
    expect(store.getState().krakenWon).toBe(false);
    expect(store.getState().t).toBeLessThan(1);
  });

  it("a pause holds it, and going back starts it over", () => {
    const store = fighting();
    run(store, 5);
    store.getState().pause();
    const { t } = store.getState();
    run(store, 5);
    expect(store.getState().t).toBe(t);
    store.getState().krakenLetsGo();
    store.getState().seek(3);
    expect(store.getState().krakenWon).toBe(false);
  });

  it("lost, it becomes the sinking; watched again, the fight", () => {
    const store = fighting();
    run(store, 30);
    store.getState().krakenTakes();
    expect(store.getState()).toMatchObject({ kraken: "lost", playing: true });
    while (!store.getState().done) store.getState().pump();
    expect(store.getState().track?.outcome).toBe("sank");
    run(store, 200);
    store.getState().play();
    expect(store.getState()).toMatchObject({
      kraken: "fight",
      krakenWon: false,
      playing: true,
    });
  });

  it("goes with another ship, another run or another story", () => {
    const store = fighting();
    store.getState().start(revenge, revenge.realNight);
    expect(store.getState().kraken).toBeNull();
    store.getState().start(specFor("olympic", null), [], { kraken: "fight" });
    expect(store.getState().kraken).toBeNull();
    store.getState().start(revenge, [], { kraken: "fight" });
    store.getState().setShip("titanic");
    expect(store.getState().kraken).toBeNull();
  });
});

describe("another ship in it", () => {
  it.each(SHIPS)("the %s loses in the same tale, not in a real one", (id) => {
    const store = createPlaybackStore();
    store.getState().start(specFor(id), [], { kraken: "fight" });
    while (!store.getState().done) store.getState().pump();
    store.getState().krakenTakes();
    expect(store.getState().kraken).toBe("lost");
    while (!store.getState().done) store.getState().pump();
    const { track } = store.getState();
    const words = endWords(track!, krakenSpec(specFor(id), "lost"), 1);
    expect(words.title).toBe("The kraken got her!");
    expect(words.lines.join(" ")).toMatch(/It never really happened/);
    if (id !== "revenge")
      expect(words.lines.join(" ")).not.toMatch(/Revenge|sandbar/);
  });
});

describe("its words", () => {
  it("the end card and the help say it is a legend", () => {
    const won = krakenEnd({ id: "revenge", kraken: "fight" });
    expect(won.lines).toContain(KRAKEN_TRUTH);
    // (Her sinking's card has "What really happened" for it.)
    expect(historyNote(krakenSpec(revenge, "lost"))).toBe(KRAKEN_TRUTH);
    const help = helpFor("controls", null, krakenSpec(revenge, "fight"));
    expect(help.lines).toContain(KRAKEN_TRUTH);
  });

  it("hints once, and only if nobody has fired", () => {
    const said = (fired: boolean) => {
      const f = newFight(2);
      const lines = new Set<string | null>();
      while (f.clock < 60) {
        stepFight(f, 0.1);
        lines.add(fightLine(f, fired));
      }
      return [...lines].some((l) => l?.includes("cannons"));
    };
    expect(said(false)).toBe(true);
    expect(said(true)).toBe(false);
  });

  it("has a line as she goes, and none in the middle", () => {
    expect(lostLine(2, 42)).toMatch(/boats/);
    expect(lostLine(20, 42)).toBeNull();
    expect(lostLine(43, 42)).toMatch(/gone/);
  });
});
