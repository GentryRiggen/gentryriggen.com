import { newMind, think } from "../brain";
import { roomOf } from "../places";
import { glaring, seenBy, STEP, step, thingOf } from "../session";
import { HALF_WIDE, middleOf, offGaze, shownFrom } from "../sight";
import { begin, play } from "../testing";
import type { Gaze, Hider, Pose, Seeker, Seen, State } from "../types";
import { wayTo } from "../way";

test("there is a way between all of her stops", () => {
  const room = roomOf("real");
  for (const a of room.stops)
    for (const b of room.stops) expect(wayTo(room, a, b)).not.toBeNull();
});

/** A round as she sees it, and everything she does: nothing else. */
function told(s: State) {
  const all: string[] = [];
  play(s, (...now) => all.push(JSON.stringify(now)));
  return all;
}

test("she never cheats: what she hasn't seen changes nothing she does", () => {
  for (const seed of [3, 4, 5]) {
    const a = begin("clever", seed);
    // Another world: you are somewhere else, as something else, and nobody
    // but you could know. Her first idea is the same.
    const b = begin("clever", seed, (s) => {
      const t = thingOf(s, (s.players[0] as Hider).key);
      t.kind = "broom";
      t.pose = { x: 0.3, y: 0, z: 0.9, turn: 1.57, on: "floor" };
    });
    const key = (a.players[0] as Hider).key;
    const [one, two] = [told(a), told(b)];
    const isKnown = (line: string) =>
      (JSON.parse(line)[0] as Seen).things.some((t) => t.key === key);
    const first = [one, two].map((w) => w.findIndex(isKnown));
    const upTo = Math.min(...first.map((n) => (n < 0 ? Infinity : n)));
    expect(upTo).toBeGreaterThan(20);
    expect(one.slice(0, upTo)).toEqual(two.slice(0, upTo));
  }
});

test("a seeker is told only of what those eyes have seen, as they saw it", () => {
  const s = begin("plant", 10);
  const me = s.players[0] as Hider;
  const room = roomOf(s.room);
  const saw = new Map<number, string>();
  const at = ({ kind, pose }: { kind: string; pose: Pose }) =>
    JSON.stringify([kind, pose]);
  let wasDark = false;
  const eyes: Gaze[] = [];
  const mind = newMind(1);
  while (s.phase !== "over") {
    const seen = seenBy(s, 1);
    if (s.phase === "seek" && s.since > 0) {
      // She looks ten times a second, so it may be from a moment ago.
      eyes.unshift({ ...(s.players[1] as Seeker).eye });
      eyes.length = Math.min(eyes.length, 5);
      for (const t of seen.things) {
        if (seen.lit?.includes(t.key)) saw.set(t.key, at(t));
        // From outside, what is dark is as it was, whatever it does now.
        expect(saw.get(t.key)).toBe(at(t));
      }
      // And what is lit is in front of those eyes: in the other view too.
      for (const key of seen.lit ?? []) {
        const t = seen.things.find((o) => o.key === key)!;
        const isInFront = eyes.some(
          (e) =>
            Math.abs(offGaze(e, middleOf(room, t)).across) < HALF_WIDE &&
            shownFrom(room, e, t.kind, t.pose) > 0
        );
        expect(isInFront).toBe(true);
      }
      expect(seen.hiders).toEqual([]);
      expect(JSON.stringify(seen.player)).not.toContain('known":[{');
      if (saw.has(me.key) && !seen.lit?.includes(me.key)) wasDark = true;
    }
    // You turn all the time: seen or not.
    const turn = thingOf(s, me.key).pose.turn + 0.5;
    step(s, {
      0: { turn },
      1: s.phase === "seek" ? think(seen, glaring(s, 1), mind, STEP) : {},
    });
  }
  expect(wasDark).toBe(true);
});

test("the same seed is the same round", () => {
  const [a, b] = [begin("good", 21), begin("good", 21)];
  play(a);
  play(b);
  expect(a).toEqual(b);
});
