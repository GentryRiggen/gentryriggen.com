import { offGaze } from "../../inside/sight";
import type { Input, Mark, Seen } from "../../inside/types";
import { next } from "../../rng";
import { GuestRoom } from "../guest";
import { insideGame, type InsideState } from "../inside";
import { MakerRoom } from "../maker";
import type { PlayerId } from "../types";
import { FakeTime, type Weather, wire } from "./fixtures";

/** The real rules of the real rooms, over a wire with bad weather. */
const GAME = insideGame({ hide: 20, count: 2 });
const BAD: Partial<Weather> = { lag: 60, jitter: 50, loss: 0.1 };
const GOOD_PHOTO: Mark = {
  seen: 0.6,
  out: 0.1,
  belongs: 0.9,
  total: 91,
  name: 5,
  why: "none",
};

function table(guests: number, weather = BAD, seed = 11) {
  const time = new FakeTime();
  const dice = { s: seed };
  const maker = new MakerRoom(
    GAME,
    {
      onRoom: () => {},
      onMissing: () => {},
      onSettled: () => {},
      onLeft: () => {},
      onOld: () => {},
    },
    time.read,
    () => seed
  );
  const does: Input[] = [{}, {}, {}, {}];
  // As the screens do: what is held goes on, anything else is done once.
  const take = (i: number) => () => {
    const now = does[i];
    const { walk } = now;
    does[i] = walk ? { walk } : {};
    return now;
  };
  const others = Array.from({ length: guests }, () => {
    const guest = new GuestRoom<InsideState, Input, Seen>(
      GAME,
      { onRoom: () => {}, onMissing: () => {}, onEnd: () => {} },
      time.read
    );
    const [a, b] = wire(time, () => next(dice), weather);
    maker.welcome(a);
    guest.join(b);
    time.advance(700);
    return { guest, sent: a.sent };
  });
  const run = (s: number, each: () => void = () => {}) => {
    for (let t = 0; t < s; t += 1 / 60) {
      time.advance(1000 / 60);
      maker.frame(1 / 60, take(0));
      if (maker.view) maker.drawn();
      others.forEach(({ guest }, i) => {
        guest.frame(1 / 60, take(i + 1));
        if (guest.view) guest.drawn();
      });
      each();
    }
  };
  const state = () => (maker as unknown as { state: InsideState }).state.s;
  return { maker, others, does, run, state };
}

/** Walks to where `key` is, as `who` sees it, and pokes it. */
function goAndPoke(
  t: ReturnType<typeof table>,
  who: PlayerId,
  key: number
): void {
  const seen = () =>
    (who === 0 ? t.maker.view : t.others[who - 1].guest.view) as Seen;
  t.run(25, () => {
    const view = seen();
    if (view.phase !== "seek" || view.player.role !== "seek") return;
    const { eye } = view.player;
    const it = view.things.find((v) => v.key === key)!;
    const off = offGaze(eye, it.pose);
    const isNear = off.gap < 1.1;
    t.does[who] = {
      look: [eye.turn + off.across, 0],
      ...(isNear ? { poke: key } : { walk: [1, 0] as const }),
    };
  });
}

describe("the real rooms, over the wire", () => {
  it("plays a whole round: hide, photo, be looked for, be found", () => {
    const t = table(1);
    t.maker.start();
    t.run(0.6);
    const { guest } = t.others[0];
    const mine = () => {
      const v = guest.view!;
      const p = v.player;
      if (p.role !== "hide") throw new Error("hides");
      return { p, thing: v.things.find((x) => x.key === p.key)! };
    };
    expect(guest.view!.phase).toBe("hide");
    expect(t.maker.view!.player.role).toBe("seek");

    // Be something else, over there: at once, before the maker has heard.
    const [, other] = guest.view!.hand.filter((k) => k !== mine().thing.kind);
    const to = { ...mine().thing.pose };
    to.x += 0.3;
    to.turn = 0.5;
    t.does[1] = { be: other };
    t.run(1 / 30);
    expect(mine().thing.kind).toBe(other);
    t.does[1] = { stand: to };
    t.run(1);
    t.does[1] = { mark: GOOD_PHOTO };
    t.run(0.5);
    const hider = t.state().players[1];
    if (hider.role !== "hide") throw new Error("hides");
    const real = t.state().things.find((x) => x.key === hider.key)!;
    expect(real.kind).toBe(other);
    expect(real.pose.x).toBeCloseTo(mine().thing.pose.x, 2);
    expect(real.pose.turn).toBeCloseTo(0.5, 2);
    expect(hider.mark?.total).toBe(91);
    // With their eyes shut, the seeker isn't told where anything is.
    expect(t.maker.view!.things).toHaveLength(0);

    t.does[1] = { isReady: true };
    t.run(3);
    expect(t.maker.view!.phase).toBe("seek");
    goAndPoke(t, 0, hider.key);
    expect(t.maker.view!.phase).toBe("over");
    expect(guest.room!.stage).toBe("over");
    expect(mine().p.isFound).toBe(true);
    // Who did what is by seat, on both.
    expect(guest.view!.seekers[0].id).toBe(0);
    expect(guest.view!.happened.find((h) => h.what === "found")).toMatchObject({
      by: 0,
    });
  });

  it("walks a seeker who is far away at once, and both agree where", () => {
    const t = table(2);
    t.maker.seek(2);
    t.maker.start();
    t.run(23);
    const { guest } = t.others[1];
    expect(guest.view!.phase).toBe("seek");
    const eye = () => {
      const { player } = guest.view!;
      if (player.role !== "seek") throw new Error("seeks");
      return player.eye;
    };
    const from = { ...eye() };
    t.does[2] = { walk: [1, 0] };
    t.run(0.1);
    // Less time than any word takes to go and come.
    expect(Math.hypot(eye().x - from.x, eye().z - from.z)).toBeGreaterThan(
      0.05
    );
    let most = 0;
    let was = { ...eye() };
    t.run(1.5, () => {
      const now = eye();
      most = Math.max(most, Math.hypot(now.x - was.x, now.z - was.z));
      was = { ...now };
    });
    // No jumps: never more than twice what a stride is in one picture.
    expect(most).toBeLessThan((1.5 / 60) * 2);
    t.does[2] = {};
    t.run(1);
    const there = t.state().players[2];
    if (there.role !== "seek") throw new Error("seeks");
    expect(eye().x).toBeCloseTo(there.eye.x, 2);
    expect(eye().z).toBeCloseTo(there.eye.z, 2);
  });

  it("gives a seeker nothing that says who is who", () => {
    const t = table(2);
    t.maker.seek(1);
    t.maker.start();
    t.run(23);
    const view = t.others[0].guest.view!;
    expect(view.phase).toBe("seek");
    expect(view.hiders).toEqual([]);
    // Every thing says the same about itself as every other.
    const shapes = new Set(
      view.things.map((v) => Object.keys(v).sort().join())
    );
    expect(shapes.size).toBe(1);
    // And those who hide know each other.
    expect(t.others[1].guest.view!.hiders.map((h) => h.id).sort()).toEqual([
      0, 2,
    ]);
  });

  it("never guesses what comes of a poke", () => {
    const t = table(1);
    t.maker.seek(1);
    t.maker.start();
    t.run(23);
    const { guest } = t.others[0];
    const hider = t.state().players[0];
    if (hider.role !== "hide") throw new Error("hides");
    let isWrong = false;
    const watch = () => {
      const { phase, things } = guest.view!;
      const it = things.find((v) => v.key === hider.key);
      if (phase === "seek" && it?.isCleared) isWrong = true;
    };
    const step = t.run;
    t.run = (s, each) =>
      step(s, () => {
        each?.();
        watch();
      });
    goAndPoke(t, 1, hider.key);
    expect(guest.view!.phase).toBe("over");
    expect(isWrong).toBe(false);
  });

  it("sends little enough for any Wi-Fi", () => {
    const t = table(3);
    t.maker.start();
    t.run(23);
    const { sent } = t.others[0];
    const from = sent.chars;
    t.does[0] = { walk: [1, 0.2] };
    t.run(10);
    expect((sent.chars - from) / 10).toBeLessThan(12_000);
    // Even the one that tells all of it.
    expect(sent.most).toBeLessThan(12_000);
  });

  it("takes nothing from another device that isn't a move", () => {
    const pose = { x: 1, y: 0, z: 1, turn: 0, on: "floor" };
    for (const bad of [null, 3, "x", [], [1]])
      expect(GAME.readInput(bad as never)).toBeNull();
    expect(
      GAME.readInput({
        be: "constructor",
        stand: { ...pose, x: null },
        mark: { ...GOOD_PHOTO, total: 1e9 },
        isReady: "yes",
        walk: [1, "2"],
        look: [1],
        poke: "4",
        phase: "over",
      } as never)
    ).toEqual({});
    expect(
      GAME.readInput({
        stand: { ...pose, more: "x" },
        walk: [5, -5],
      } as never)
    ).toEqual({ stand: pose, walk: [1, -1] });
  });

  it("draws nothing from another device that isn't a view", () => {
    const s = GAME.newState([0, 2], 0, 5);
    const good = JSON.parse(JSON.stringify(GAME.seenBy(s, 2)));
    expect(GAME.isView(good)).toBe(true);
    for (const change of [
      { v: 2 },
      { room: "__proto__" },
      { phase: "won" },
      { me: 7 },
      { player: { role: "hide" } },
      { things: [{ key: 1, kind: "lava", pose: {} }] },
      { things: Array(500).fill(good.things[0]) },
      { seekers: [{ id: 0 }] },
      { hand: ["lava"] },
      { happened: null },
      // Nobody at Gran's has anything more to say.
      { extra: { at: 1 } },
      { extra: null },
    ])
      expect(GAME.isView({ ...good, ...change })).toBe(false);
  });

  it("never makes one of two when a squeak would be lost", () => {
    expect(GAME.merge({ turn: 1 }, { isNoisy: true })).toBeNull();
    expect(GAME.merge({ isNoisy: true }, {})).toBeNull();
    expect(GAME.merge({ turn: 1 }, { isNoisy: false })).not.toBeNull();
  });

  it("nor when a poke comes after the walking up to it", () => {
    expect(GAME.merge({ walk: [0, 1] }, { poke: 4 })).toBeNull();
    expect(GAME.merge({ poke: 4 }, { walk: [0, 1] })).toBeNull();
    expect(GAME.merge({ look: [1, 0] }, { walk: [0, 1] })).toEqual({
      look: [1, 0],
      walk: [0, 1],
    });
  });
});
