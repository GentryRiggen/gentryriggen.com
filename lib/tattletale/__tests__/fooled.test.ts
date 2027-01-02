import { GRANS_HOUSE } from "../house/gran";
import { KINDS } from "../kinds";
import { newMemory } from "../memory";
import { newRound, step } from "../round";
import { marksOf, placeOf, tell } from "../story";
import type {
  Command,
  KindId,
  Night,
  Round,
  RoundEvent,
  Thing,
} from "../types";

/** What she makes of you, by how you stand. */

const chair = KINDS.chair.half * 2;
const AT = 16.3;

/** You are that thing in the living room, and Gran looks round in there. */
function meets(
  kind: KindId,
  by: readonly [KindId, number][],
  night: Partial<Night> = {},
  seed = 3,
  x = AT
): Round {
  const r = newRound(GRANS_HOUSE, 3, seed, newMemory());
  r.things = by.map(([k, x], key): Thing => ({
    key,
    kind: k,
    f: 0,
    x,
    isUp: false,
    spot: null,
    isLit: false,
    isTouched: false,
  }));
  r.pocket[0] = { kind, isUsed: false };
  Object.assign(r.kid, { as: kind, isUp: false, spot: null, calm: 999 });
  Object.assign(r.kid.at, { f: 0, x, link: null });
  r.toCount = 0.01;
  step(r);
  // Nothing but her eyes to go by.
  r.night = {
    ...r.night,
    hunch: 0,
    habit: 0,
    clues: ["place", "hunch"],
    ...night,
  };
  r.dog = null;
  r.gran.mind.marks = r.things.map((t) => ({ ...t }));
  r.gran.mind.known = r.things.map((t) => ({ ...t }));
  Object.assign(r.gran.at, { f: 0, x: x - 2.7, link: null, face: 1 });
  r.gran.doing = { do: "look", left: 0.6, total: 1.6 };
  return r;
}

/** Until one of these happens, and all that happened by then. */
function until(r: Round, ...is: RoundEvent["is"][]) {
  const did: string[] = [];
  for (let i = 0; i < 30 * 25; i += 1) {
    step(r);
    for (const event of r.events) {
      did.push(event.is);
      if (is.includes(event.is)) return { event, did };
    }
  }
  return { event: null, did };
}

/** The third of a row, as far from the second as she is from the first. */
const ROW: [KindId, number][] = [
  ["chair", AT - chair * 2 - 0.1],
  ["chair", AT - chair - 0.05],
];

test("in a neat row, she looks right at you and goes on", () => {
  const r = meets("chair", ROW);
  const { event, did } = until(r, "pass", "gasp");
  expect(event).toMatchObject({ is: "pass", isTwice: false });
  expect(did).toContain("eye");
  expect(did).not.toContain("twice");
  expect(marksOf(r).fooled).toBe(true);
  expect(placeOf(tell(r))).toMatchObject({ how: "good", why: { is: "kin" } });
});

/** In the middle of the floor. */
const OPEN = 14;

test("so-so, and she turns back for another look", () => {
  const r = meets("chair", [], {}, 3, OPEN);
  const { event, did } = until(r, "gasp", "pass");
  expect(event).not.toBeNull();
  expect(did).toContain("eye");
  expect(did).toContain("twice");
});

test("in the way, she comes straight over, and the game says why", () => {
  const r = meets("horse", [], {}, 3, OPEN + 0.5);
  const { event, did } = until(r, "gasp", "pass");
  expect(event).toMatchObject({ is: "gasp" });
  expect(did).not.toContain("eye");
  expect(placeOf(tell(r))).toMatchObject({ how: "bad", why: { is: "way" } });
});

test("she may poke the one beside you, and owns up to it", () => {
  const by: [KindId, number][] = [
    ["boots", AT - 0.55],
    ["pumpkin", AT + 0.65],
  ];
  let fooled = 0;
  for (let seed = 1; seed <= 24; seed += 1) {
    const r = meets("globe", by, { twice: -0.3, eye: 0.45 }, seed);
    const { event: e } = until(r, "oops", "gasp", "pass");
    if (e?.is !== "oops") continue;
    fooled += 1;
    // She was that close: it counts as fooling her.
    expect(e.isLie).toBe(true);
    expect(marksOf(r).fooled).toBe(true);
  }
  expect(fooled).toBeGreaterThan(3);
});

test("found where nothing was wrong is called bad luck", () => {
  const beat = tell(
    Object.assign(meets("chair", ROW), {
      log: [
        { t: 1, event: { is: "fold", kind: "chair", at: { f: 0, x: AT } } },
        {
          t: 9,
          event: {
            is: "gasp",
            at: { f: 0, x: AT },
            how: "hunch",
            looks: { good: { is: "kin" }, bad: null },
          },
        },
      ],
    }) as Round
  );
  expect(placeOf(beat)).toMatchObject({ how: "luck", why: { is: "kin" } });
});

test("the same small pushes make the same round, for the replay", () => {
  const play = () => {
    const r = meets("chair", ROW);
    for (let i = 0; i < 30 * 20; i += 1) {
      const c: Command[] =
        i % 9 === 0
          ? [{ do: "stick", x: i % 18 ? 1 : -1, y: 0, isRun: false }]
          : i % 9 === 2
            ? [{ do: "stick", x: 0, y: 0, isRun: false }]
            : [];
      step(r, c);
    }
    return r;
  };
  const one = play();
  expect(JSON.stringify(play())).toBe(JSON.stringify(one));
  // And is as whole after a trip through a picture of it.
  expect(JSON.parse(JSON.stringify(one))).toEqual(one);
});
