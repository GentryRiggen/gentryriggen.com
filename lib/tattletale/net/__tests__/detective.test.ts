import { thingOf } from "../../inside/session";
import { roomOf } from "../../inside/rooms";
import { inSight } from "../../inside/sight";
import { tuckIn } from "../../inside/tuck";
import type { Hider, Input, Pose, Seeker, Thing } from "../../inside/types";
import { insideGame, type InsideState } from "../inside";
import type { Link } from "../link";
import { MakerRoom } from "../maker";
import { SPEAKS } from "../room";
import type { PlayerId } from "../types";
import { FakeTime } from "./fixtures";

/**
 * Every letter that a seeker's iPad is sent, in the real room, with somebody
 * in it and again with nobody: where they stood is an ordinary thing of the
 * room, and whoever hides is another thing altogether. It must be the same
 * text to the last letter, or something in it says who is somebody.
 */

const GAME = insideGame({ hide: 20, count: 2 });
const room = roomOf("real");

/** The seeker's end of a wire: it keeps every word. */
class Tap implements Link {
  onSure: (text: string) => void = () => {};
  onQuick: (text: string) => void = () => {};
  onLost: () => void = () => {};
  readonly isOpen = true;
  words: string[] = [];
  private seq = 0;
  sure = (text: string) => void this.words.push(text);
  quick = (text: string) => void this.words.push(text);
  close = () => {};
  /** What it did this step, and that it has all it was sent. */
  does(input: Input): void {
    const last = [...this.words].reverse().find((w) => w.startsWith('{"s":'));
    const g = last && (JSON.parse(last) as { s: number }).s;
    this.onQuick(JSON.stringify({ g, n: 1, i: this.seq, r: [[1, input]] }));
    this.seq += 1;
  }
}

/** As the room itself would have it, made the way `newState` makes one. */
const ordinary = (t: Thing): Thing => ({
  key: t.key,
  kind: t.kind,
  pose: {
    x: t.pose.x,
    y: t.pose.y,
    z: t.pose.z,
    turn: t.pose.turn,
    on: t.pose.on,
  },
  isStirring: false,
  out: 0.2,
  isCleared: false,
});

interface Setup {
  seed: number;
  /** Which of tonight's ten. */
  nth: number;
  isAnybody: boolean;
  /** What whoever hides does while they look, at this step of it. */
  acts?: (n: number, isLit: boolean) => Input;
  /** Where to look; else all round the room. */
  eyes?: (n: number, hid: Pose) => Partial<Seeker["eye"]> | null;
}

function round({ seed, nth, isAnybody, acts, eyes }: Setup) {
  const time = new FakeTime();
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
  const [looks, hides] = [new Tap(), new Tap()];
  for (const link of [looks, hides]) {
    maker.welcome(link);
    link.onSure(JSON.stringify({ t: "hi", v: SPEAKS }));
  }
  maker.seek(1);
  maker.start();
  maker.drawn();
  for (const link of [looks, hides]) link.onSure('{"t":"ready","n":1}');
  // A way back is a secret of its own, and new each time.
  looks.words = [];
  const { s } = (maker as unknown as { state: InsideState }).state;
  let mine: Input = {};
  const go = (theirs: Input = {}) => {
    looks.does({});
    hides.does(theirs);
    time.advance(1000 / 30);
    maker.frame(1 / GAME.ticks + 1e-9, () => mine);
    mine = {};
  };
  const me = s.players[2] as Hider;
  let to: ReturnType<typeof tuckIn> = null;
  for (let n = 0; !to; n += 1)
    to = tuckIn(room, s.things, me.key, [s.hand[nth]], { s: seed + n });
  go({ be: to.be });
  go({ stand: to.stand });
  const loud = { seen: 1, out: 0.95, belongs: 1, total: 50, name: 3 } as const;
  mine = { isReady: true };
  go({ mark: { ...loud, why: "none" }, isReady: true });
  while (s.phase !== "seek") go();
  const hid = { ...thingOf(s, me.key) };
  if (!isAnybody) {
    s.things = s.things.map((t) => (t.key === me.key ? ordinary(t) : t));
    // They are the first and the last of the room's own.
    const others = s.things.filter((t) => t.key !== me.key);
    (s.players[0] as Hider).key = others[0].key;
    me.key = others[others.length - 1].key;
  }
  const { eye } = s.players[1] as Seeker;
  const views = room.stops.flatMap((stop) =>
    stop.looks.map((turn) => ({ x: stop.x, z: stop.z, turn, tilt: -0.24 }))
  );
  const wasLit = new Set<number>();
  for (let n = 0; n < views.length * 4; n += 1) {
    const at = eyes ? eyes(n, hid.pose) : views[n >> 2];
    if (!at) break;
    Object.assign(eye, at);
    for (const key of (s.players[1] as Seeker).lit) wasLit.add(key);
    // As those eyes are now: who turns while they come round is seen turning.
    const isLit = inSight(room, s.things, eye).some(
      ({ thing }) => thing.key === hid.key
    );
    go(isAnybody && acts ? acts(n, isLit) : {});
  }
  return { words: looks.words, hid, wasLit, s, maker };
}

const seeds = [3, 14, 41, 59, 26, 53];
/** The first two words that differ, from where they do. */
function firstOdd(a: string[], b: string[]): [string, string] | null {
  const i = a.findIndex((w, n) => w !== b[n]);
  if (i < 0) return a.length === b.length ? null : ["more", "fewer"];
  const at = [...a[i]].findIndex((c, n) => c !== b[i][n]) - 60;
  return [a[i].slice(at, at + 140), b[i].slice(at, at + 140)];
}

describe("somebody who reads all that a seeker is sent", () => {
  it.each(Array.from({ length: 10 }, (_, i) => i))(
    "can't tell thing %i of tonight's ten from one of the room's own",
    (nth) => {
      let met = 0;
      for (const seed of seeds) {
        const is = round({ seed, nth, isAnybody: true });
        const isnt = round({ seed, nth, isAnybody: false });
        expect(is.words.length).toBeGreaterThan(50);
        expect(firstOdd(is.words, isnt.words)).toBeNull();
        met += Number(is.wasLit.has(is.hid.key));
        if (met === 2) break;
      }
      // They were seen, or there was nothing to tell.
      expect(met).toBe(2);
    }
  );

  it("isn't told that somebody turned behind their back", () => {
    for (const nth of [0, 4, 9]) {
      const eyes = (n: number) =>
        n < 60 ? { x: room.door.x, z: room.door.z, turn: n * 0.1 } : null;
      const acts = (_: number, isLit: boolean) =>
        isLit ? {} : { turn: 3, mark: undefined };
      const set = { seed: 7, nth, eyes };
      const is = round({ ...set, isAnybody: true, acts });
      const mute = is.words.filter((w) => w.includes('"isStirring":true'));
      expect(mute).toEqual([]);
      const pose = thingOf(is.s, is.hid.key).pose;
      if (is.wasLit.has(is.hid.key)) continue;
      // Never seen: then not a letter is any different.
      expect(pose.turn).not.toBeCloseTo(is.hid.pose.turn, 1);
      const still = round({ ...set, isAnybody: false });
      expect(firstOdd(is.words, still.words)).toBeNull();
    }
  });

  it("is told no finer number of one that has turned", () => {
    const { s } = round({
      seed: 14,
      nth: 2,
      isAnybody: true,
      // Away while they turn, and then at them.
      eyes: (n, { x, z }) =>
        n > 80
          ? null
          : n < 40
            ? { x: room.door.x, z: room.door.z, turn: room.door.turn + 3 }
            : {
                ...room.stops[0],
                turn: Math.atan2(x - room.stops[0].x, z - room.stops[0].z),
                tilt: -0.1,
              },
      acts: (n) => (n < 30 ? { turn: 2 } : {}),
    });
    for (const t of GAME.seenBy({ who: [0, 1, 2] as PlayerId[], s }, 1).things)
      for (const n of [t.pose.x, t.pose.z, t.pose.turn])
        expect(Math.abs(n * 1000 - Math.round(n * 1000))).toBeLessThan(1e-6);
  });

  it("needs no second poke for one who is found", () => {
    const { s, maker } = round({ seed: 3, nth: 1, isAnybody: true });
    const me = s.players[1] as Seeker;
    const { key, pose } = thingOf(s, (s.players[2] as Hider).key);
    me.poking = { key, t: 10 };
    maker.frame(1 / GAME.ticks + 1e-9, () => ({}));
    expect((s.players[2] as Hider).isFound).toBe(true);
    Object.assign(me.eye, { x: pose.x, z: pose.z - 0.8, turn: 0, tilt: 0 });
    expect(thingOf(s, key).isCleared).toBe(true);
  });
});

it("says the same of every thing, in the same order, and no finer", () => {
  const { s } = round({ seed: 41, nth: 5, isAnybody: true });
  const { things } = GAME.seenBy({ who: [0, 1, 2], s }, 1);
  expect(things.length).toBeGreaterThan(20);
  const shape = (t: Thing) =>
    JSON.stringify({ ...t, kind: "", pose: { ...t.pose, on: "" } }).replace(
      /-?\d+(\.\d{1,3})?(?![\d.])/g,
      "#"
    );
  expect(new Set(things.map(shape)).size).toBe(1);
});
