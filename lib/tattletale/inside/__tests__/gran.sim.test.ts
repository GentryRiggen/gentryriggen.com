import { fitOf } from "../belong";
import { newMind, think } from "../brain";
import { nameFor, totalOf } from "../mark";
import { PLACES as ALL, placeOf } from "../places";
import { glaring, newState, seenBy, step, STEP, thingOf } from "../session";
import { begin, play, PLACES } from "../testing";
import type { Hider, KindId, Mark, Pose, State } from "../types";
import photos from "./photos.json";

const ROUNDS = Number(process.env.ROUNDS ?? 12);

/** A round there, all set: and how good Gran's photo of it is. */
function set(
  place: string,
  kind: KindId,
  pose: Pose,
  [shows, out]: readonly [number, number]
): { s: State; mark: Mark } {
  const s = newState({
    room: place,
    how: "solo",
    seed: 7,
    roles: ["hide", "seek"],
    hand: [kind],
  });
  const me = s.players[0] as Hider;
  step(s, { 0: { stand: pose } });
  const fit = fitOf(placeOf(place).room, s.things, thingOf(s, me.key));
  const total = totalOf(shows, out, fit.all, shows >= 0.3);
  const mark: Mark = {
    seen: shows,
    out,
    belongs: fit.all,
    total,
    name: nameFor(total),
    why: "none",
  };
  step(s, { 0: { mark, isReady: true } });
  return { s, mark };
}

/** Is it found, by that one of her? */
function isFound(from: State, seed: number): boolean {
  const s = JSON.parse(JSON.stringify(from)) as State;
  s.dice.s = seed * 7919 + 13;
  const me = s.players[0] as Hider;
  const mind = newMind(seed * 104729 + 7);
  const go = placeOf(s.room).seeker.think ?? think;
  while (s.phase !== "over")
    step(s, {
      1: s.phase === "seek" ? go(seenBy(s, 1), glaring(s, 1), mind, STEP) : {},
    });
  return me.isFound;
}

/** How loud they are in the photo at the start, where somebody took one. */
const START: Record<string, Record<string, number[]>> = { gran: photos.start };
const USUAL = [0.94, 0.38];

// Not where whoever hides is on the move: there it is what they do that counts.
const STILL = Object.values(ALL).filter((p) => !p.hides);
test.each(STILL.map((p) => p.id))("%s: whoever never moves is found", (id) => {
  const { room, kinds } = placeOf(id);
  const names = Object.keys(kinds);
  let all = 0;
  for (const kind of names) {
    const [shows, out] = START[id]?.[kind] ?? USUAL;
    const { s, mark } = set(id, kind, room.start, [shows, out]);
    // One star, or two at the very most.
    expect([kind, mark.name <= 2]).toEqual([kind, true]);
    let n = 0;
    for (let i = 1; i <= ROUNDS; i += 1) if (isFound(s, i)) n += 1;
    // Whatever it is: no one thing is a way out of it.
    expect([kind, n / ROUNDS > 0.75]).toEqual([kind, true]);
    all += n;
  }
  expect(all / names.length / ROUNDS).toBeGreaterThan(0.88);
});

/** What she finds, of a hundred, for each of the stars of her photo. */
const WANTED = { 1: 90, 2: 75, 3: 50, 4: 22, 5: 8 } as const;

test("the better the photo, the seldomer she finds it", () => {
  const found: Record<number, [number, number]> = {};
  photos.places.forEach((row, k) => {
    const [kind, x, y, z, turn, on, shows, out] = row as [
      string,
      number,
      number,
      number,
      number,
      string,
      number,
      number,
    ];
    const { s, mark } = set("gran", kind, { x, y, z, turn, on }, [shows, out]);
    const at = (found[mark.name] ??= [0, 0]);
    for (let i = 0; i < 3; i += 1) {
      at[1] += 1;
      if (isFound(s, i * 200 + k + 1)) at[0] += 1;
    }
  });
  const got = Object.entries(WANTED).map(([star, want]) => {
    const [n, of] = found[Number(star)];
    return { star, want, got: Math.round((100 * n) / of) };
  });
  if (process.env.ROUNDS) console.log(JSON.stringify(got));
  for (const g of got)
    expect([g, Math.abs(g.got - g.want) <= 15]).toEqual([g, true]);
});

test("an awful place is found soon, and a clever one seldom", () => {
  const all = Object.keys(PLACES).map((p) => {
    const went = Array.from({ length: 12 }, (_, i) => play(begin(p, 100 + i)));
    const secs = went.filter((a) => a.isFound).map((a) => a.secs);
    return {
      found: secs.length / went.length,
      secs: secs.sort((a, b) => a - b)[secs.length >> 1],
    };
  });
  const [awful, silly, soso, , clever, plant] = all;
  expect(awful.found).toBeGreaterThan(0.85);
  expect(awful.secs).toBeLessThan(30);
  expect(silly.found).toBeGreaterThan(0.7);
  expect(soso.found).toBeGreaterThan(clever.found);
  expect(clever.found).toBeLessThan(0.4);
  expect(plant.found).toBeLessThan(0.4);
});
