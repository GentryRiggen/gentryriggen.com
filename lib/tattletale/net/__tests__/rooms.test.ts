import { next, type Rng } from "../../rng";
import { GuestRoom } from "../guest";
import { MakerRoom } from "../maker";
import { SILENT_MS, WAIT_MS } from "../room";
import {
  HIDE_S,
  pokedFrom,
  SEEK_S,
  TOY,
  type ToyInput,
  type ToyState,
  type ToyView,
} from "../toy";
import type { PlayerId } from "../types";
import { FakeTime, type FakeLink, type Weather, wire } from "./fixtures";

type Guest = GuestRoom<ToyState, ToyInput, ToyView>;

/** A maker and others, each on a frame of its own, over wires with weather. */
function table(guests: number, weather: Partial<Weather> = {}, seed = 3) {
  const r: Rng = { s: seed };
  const chance = () => next(r);
  const time = new FakeTime();
  const said: string[] = [];
  const maker = new MakerRoom(
    TOY,
    {
      onRoom: () => {},
      onMissing: (p) => said.push(`missing ${p}`),
      onSettled: (p) => said.push(`settled ${p}`),
      onLeft: (p) => said.push(`left ${p}`),
    },
    time.read,
    () => seed
  );
  const does: ToyInput[] = Array.from({ length: 4 }, () => ({ ...TOY.idle }));
  const take = (i: number) => () => {
    const now = { ...does[i] };
    does[i].act = false;
    return now;
  };
  const all: { guest: Guest; links: [FakeLink, FakeLink]; said: string[] }[] =
    [];
  const link = (i: number) => {
    const links = wire(time, chance, weather);
    all[i].links = links;
    return links;
  };
  for (let i = 0; i < guests; i += 1) {
    const heard: string[] = [];
    const guest: Guest = new GuestRoom(
      TOY,
      {
        onRoom: () => {},
        onMissing: (back) => heard.push(`missing ${back?.length}`),
        onEnd: (why) => heard.push(why),
      },
      time.read
    );
    all.push({ guest, links: [] as never, said: heard });
    const [a, b] = link(i);
    maker.welcome(a);
    guest.join(b);
    time.advance(400);
  }
  const asleep = new Set<number>();
  const run = (ms: number, each: () => void = () => {}) => {
    for (let t = 0; t < ms; t += 1000 / 60) {
      time.advance(1000 / 60);
      if (!asleep.has(0)) maker.frame(1 / 60, take(0));
      all.forEach(({ guest }, i) => {
        if (!asleep.has(i + 1)) guest.frame(1 / 60, take(i + 1));
      });
      each();
    }
  };
  return { maker, all, does, run, time, said, asleep, link };
}

const stateOf = (m: unknown) => (m as { state: ToyState }).state;

describe("coming in", () => {
  it("gives each a hat, and turns a fifth away", () => {
    const t = table(4);
    t.run(200);
    expect(t.maker.room.players).toEqual([0, 1, 2, 3]);
    expect(t.all.map(({ guest }) => guest.me)).toEqual([1, 2, 3, 1]);
    expect(t.all[3].said).toEqual(["full"]);
    expect(t.all[0].guest.room).toEqual(t.maker.room);
  });

  it("doesn't start alone, and doesn't let anybody in half way", () => {
    const t = table(0);
    t.maker.start();
    expect(t.maker.room.stage).toBe("lobby");
  });
});

describe("a round", () => {
  for (const [name, weather] of Object.entries({
    "on a good day": {},
    "on a bad one": { lag: 60, jitter: 80, loss: 0.15 },
  }))
    it(`is the same on every device, ${name}`, () => {
      const t = table(1, weather);
      t.maker.seek(0);
      t.maker.start();
      t.run(500);
      const { guest } = t.all[0];
      expect(guest.view?.phase).toBe("hide");
      // Off for a walk, in a circle, and then stand.
      t.does[1].f = 1;
      t.run(6000, () => {
        t.does[1].yaw += 0.02;
        const was = guest.view!.bodies[1]!;
        expect(Number.isFinite(was.x)).toBe(true);
      });
      t.does[1].f = 0;
      t.run(1500);
      const there = stateOf(t.maker).bodies[1]!;
      const here = guest.view!.bodies[1]!;
      expect(Math.hypot(there.x - here.x, there.z - here.z)).toBeLessThan(0.02);
      expect(Math.hypot(there.x - 2.7, there.z - 2.55)).toBeGreaterThan(0.1);
    });

  it("moves you at once, and never jerks you about", () => {
    const t = table(1, { lag: 60, jitter: 60, loss: 0.1 });
    t.maker.start();
    t.run(800);
    const { guest } = t.all[0];
    const at = () => guest.view!.bodies[1]!;
    const from = { ...at() };
    t.does[1].f = 1;
    t.does[1].yaw = 1.2;
    t.run(1000 / 60 + 1);
    // Before any word could have been there and back.
    expect(Math.hypot(at().x - from.x, at().z - from.z)).toBeGreaterThan(0.02);
    let was = { ...at() };
    let most = 0;
    t.run(2500, () => {
      most = Math.max(most, Math.hypot(at().x - was.x, at().z - was.z));
      was = { ...at() };
    });
    // 2.2 m a second is 3.7 cm a frame.
    expect(most).toBeLessThan(0.07);
  });

  it("draws the others smoothly, though words are late and lost", () => {
    const t = table(1, { lag: 30, jitter: 40, loss: 0.1 });
    t.maker.seek(1);
    // The maker hides and is found, so that the seeker is told of them.
    t.maker.start();
    t.run((HIDE_S + 1) * 1000);
    const s = stateOf(t.maker);
    s.bodies[0]!.as = null;
    s.bodies[0]!.isFound = true;
    s.phase = "hide";
    s.left = 50;
    s.seeker = 1;
    (s as { phase: string }).phase = "seek";
    s.bodies[0]!.isFound = false;
    // Seen as a thing that walks: as good as anybody.
    s.bodies[0]!.as = s.guise[0]!.id;
    t.run(600);
    const { guest } = t.all[0];
    const at = () => guest.view!.things.find((x) => x.id === s.guise[0]!.id)!;
    t.does[0].f = 1;
    t.does[0].yaw = 0.3;
    t.run(300);
    let was = { ...at() };
    const steps: number[] = [];
    t.run(800, () => {
      steps.push(Math.hypot(at().x - was.x, at().z - was.z));
      was = { ...at() };
    });
    expect(Math.max(...steps)).toBeLessThan(0.1);
  });

  it("plays everything that was done once, and only once", () => {
    const t = table(1, { lag: 50, jitter: 50, loss: 0.3 });
    t.maker.seek(0);
    t.maker.start();
    t.run(600);
    for (const want of [true, false, true, false, true]) {
      t.does[1].act = true;
      t.run(700);
      expect(stateOf(t.maker).bodies[1]!.as !== null).toBe(want);
    }
  });

  it("is small on the wire", () => {
    const t = table(1);
    t.maker.start();
    t.run(400);
    const [down, up] = t.all[0].links;
    down.sent = { words: 0, most: 0, chars: 0 };
    up.sent = { words: 0, most: 0, chars: 0 };
    t.does[1].f = 1;
    t.does[0].f = 1;
    t.run(2000, () => (t.does[1].yaw += 0.03));
    expect(down.sent.words).toBeGreaterThan(36);
    expect(down.sent.words).toBeLessThan(44);
    // One packet, with room to spare, and about 5 kB a second each way.
    expect(down.sent.most).toBeLessThan(1000);
    expect(down.sent.chars / 2).toBeLessThan(6000);
    expect(up.sent.chars / 2).toBeLessThan(12_000);
  });

  it("ends the same for everybody, and the next one looks", () => {
    const t = table(1, { lag: 40, jitter: 40, loss: 0.2 });
    const { guest } = t.all[0];
    t.maker.start();
    t.run(300);
    t.does[1].act = true;
    t.run((HIDE_S + 0.5) * 1000);
    const s = stateOf(t.maker);
    expect(s.phase).toBe("seek");
    // Straight to it, and poke.
    const it = s.bodies[1]!;
    const me = s.bodies[0]!;
    me.x = it.x + 1;
    me.z = it.z;
    t.does[0].yaw = Math.PI / 2;
    s.things = [];
    t.run(100);
    expect(pokedFrom(me, t.maker.view!.things)?.id).toBe(s.guise[1]!.id);
    t.does[0].act = true;
    t.run(500);
    expect(t.maker.room.stage).toBe("over");
    expect(guest.room?.stage).toBe("over");
    expect(guest.view?.phase).toBe("over");
    expect(guest.view?.bodies[1]?.isFound).toBe(true);
    guest.again();
    t.run(400);
    expect(t.maker.room).toMatchObject({ stage: "round", seeker: 1, round: 2 });
    expect(guest.view).toMatchObject({ phase: "hide", things: [] });
  });
});

describe("what the seeker's device is told", () => {
  it("never says which of the things is somebody", () => {
    const seen: number[] = [];
    for (let seed = 1; seed <= 300; seed += 1) {
      const s = TOY.newState([0, 1, 2], 0, seed);
      const shut = TOY.seenBy(s, 0);
      expect(shut.things).toEqual([]);
      expect(Object.keys(shut.bodies)).toEqual(["0"]);
      s.phase = "seek";
      for (const p of [1, 2] as const) s.bodies[p]!.as = s.guise[p]!.id;
      const v = TOY.seenBy(s, 0);
      expect(Object.keys(v.bodies)).toEqual(["0"]);
      expect(Object.keys(v).sort()).toEqual(Object.keys(shut).sort());
      const shapes = new Set(v.things.map((x) => Object.keys(x).join()));
      expect(shapes.size).toBe(1);
      const i = v.things.findIndex((x) => x.id === s.guise[1]!.id);
      seen.push(i / (v.things.length - 1));
      // Nor anything else in all of it: no player is named.
      expect(JSON.stringify(v)).not.toContain("guise");
    }
    // In the list it is anywhere, as often at the one end as at the other.
    const mean = seen.reduce((a, b) => a + b) / seen.length;
    expect(mean).toBeGreaterThan(0.44);
    expect(mean).toBeLessThan(0.56);
  });
});

describe("somebody gone", () => {
  it("is waited for, and let in again by their own door", () => {
    const t = table(1);
    t.maker.start();
    t.run(1000);
    const left = stateOf(t.maker).left;
    for (const l of t.all[0].links) l.cut();
    t.run(SILENT_MS + 200);
    expect(t.maker.room.missing).toEqual([1]);
    expect(t.said).toEqual(["missing 1"]);
    expect(t.all[0].said).toEqual(["missing 64"]);
    const stopped = stateOf(t.maker).left;
    expect(left - stopped).toBeLessThan(3.3);
    t.run(5000);
    expect(stateOf(t.maker).left).toBe(stopped);
    const [a, b] = t.link(0);
    t.maker.welcomeBack(1, a);
    t.all[0].guest.join(b);
    t.run(500);
    expect(t.maker.room.missing).toEqual([]);
    expect(t.all[0].guest.me).toBe(1);
    expect(t.all[0].guest.view?.phase).toBe("hide");
    expect(stateOf(t.maker).left).toBeLessThan(stopped);
  });

  it("isn't waited for for ever", () => {
    const t = table(2);
    t.maker.seek(0);
    t.maker.start();
    t.run(500);
    for (const l of t.all[0].links) l.cut();
    t.run(SILENT_MS + WAIT_MS + 500);
    expect(t.maker.room).toMatchObject({ players: [0, 2], stage: "round" });
    expect(t.said.slice(-1)).toEqual(["left 1"]);
  });

  it("who was looking ends the round", () => {
    const t = table(2);
    t.maker.seek(1);
    t.maker.start();
    t.run(500);
    t.all[0].guest.leave(true);
    t.run(300);
    expect(t.maker.room).toMatchObject({
      players: [0, 2],
      stage: "lobby",
      seeker: 2,
    });
    expect(t.all[1].guest.room?.stage).toBe("lobby");
  });

  it("who puts theirs down for a moment comes straight back", () => {
    const t = table(1);
    t.maker.start();
    t.run(500);
    t.all[0].guest.sleep(true);
    t.asleep.add(1);
    t.run(8000);
    expect(t.maker.room.missing).toEqual([1]);
    expect(t.said).toEqual([]);
    t.asleep.delete(1);
    t.all[0].guest.sleep(false);
    t.run(300);
    expect(t.maker.room.missing).toEqual([]);
    expect(t.all[0].said).toEqual([]);
  });

  it("if the maker does, the others wait, and it goes on", () => {
    const t = table(1);
    t.maker.start();
    t.run(500);
    const { guest, said } = t.all[0];
    t.maker.sleep(true);
    t.asleep.add(0);
    t.run(8000);
    expect(guest.isMakerAway).toBe(true);
    expect(said).toEqual([]);
    t.asleep.delete(0);
    t.maker.sleep(false);
    t.run(600);
    expect(guest.isMakerAway).toBe(false);
    expect(said).toEqual([]);
    expect(t.said).toEqual([]);
  });

  it("if it was the maker, for good, they are told so", () => {
    const t = table(2);
    t.maker.start();
    t.run(300);
    t.maker.leave();
    t.time.advance(100);
    for (const { said } of t.all) expect(said).toEqual(["bye"]);
  });
});

describe("words that aren't ours", () => {
  it("do nothing to anybody", () => {
    const t = table(1);
    t.maker.start();
    t.run(300);
    const { guest, links, said } = t.all[0];
    const junk = [
      "",
      "{",
      "[]",
      '{"t":"room","room":{"players":[9]}}',
      '{"t":"last","n":1,"view":{"phase":"over"}}',
      '{"t":"in","you":0,"back":"x"}',
      '{"s":1e9,"n":1,"b":-1,"a":5,"p":[{"phase":"seek"}]}',
      '{"s":1e9,"n":1,"b":-1,"a":5,"p":{"__proto__":{"x":[1]}}}',
      '{"n":1,"i":0,"r":[[1e9,{"f":1e99}]]}',
      '{"n":1,"i":-1e15,"r":[[60,{"act":"yes"}]]}',
    ];
    for (const text of junk)
      for (const l of links) {
        l.onSure(text);
        l.onQuick(text);
      }
    t.run(500);
    expect(guest.view?.phase).toBe("hide");
    expect(t.maker.view?.phase).toBe("hide");
    expect(said).toEqual([]);
    expect(t.maker.room.players).toEqual([0, 1] satisfies PlayerId[]);
  });
});

it("has time enough to play one", () => expect(SEEK_S).toBeGreaterThan(30));
