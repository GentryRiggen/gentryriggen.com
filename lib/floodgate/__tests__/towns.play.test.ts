/** Every wish granted with a few plain swipes, and a river that is no harm. */
import { newSession } from "../session";
import { NOTHING_HAD } from "../town";
import { TOWNS } from "../towns";
import { VALLEY_IDS, type Wish } from "../types";
import { VALLEYS } from "../valleys";
import { Player } from "./player";
import { PLAY } from "./wishTricks";

const wishes = VALLEY_IDS.flatMap((id) =>
  TOWNS[id].wishes.map((wish): [string, Wish] => [wish.id, wish])
);

it.each(wishes)("%s can be granted", (id, wish) => {
  const valley = VALLEY_IDS.find((v) => id.startsWith(`${v}-`))!;
  const { goals, wishes: all } = TOWNS[valley];
  const p = new Player(
    newSession(valley, "play", {
      goals: wish.after ? [wish.after] : [],
      finds: [],
      town: {
        ...NOTHING_HAD,
        goals: Object.keys(goals).slice(0, 1),
        wishes: all.map((w) => w.id).filter((one) => one !== id),
      },
    })
  ).wait(7);
  expect(p.s.town!.wish?.wish.id).toBe(id);
  PLAY[id](p);
  expect(p.waitFor(() => p.count("granted") > 0, 70)).toBe(true);
});

it.each(VALLEY_IDS)("a river takes nothing of the town of %s", (valley) => {
  const plan = TOWNS[valley];
  const p = new Player(
    newSession(valley, "play", {
      goals: [],
      finds: [],
      town: {
        goals: Object.keys(plan.goals),
        wishes: plan.wishes.map((w) => w.id),
        finds: 3,
        drops: 18,
        held: 5,
      },
    })
  );
  const town = p.s.things.slice(VALLEYS[valley].things.length);
  expect(town.length).toBeGreaterThan(20);
  p.pull(1).wait(60);
  expect(town.filter((t) => t.state !== "fixed").map((t) => t.kind)).toEqual(
    []
  );
});

it.each(VALLEY_IDS)("a big flood in %s wets feet with no wall", (valley) => {
  const { goals, wishes: all } = TOWNS[valley];
  const dry = `${valley}-dry`;
  const p = new Player(
    newSession(valley, "play", {
      goals: [],
      finds: [],
      town: {
        ...NOTHING_HAD,
        goals: Object.keys(goals).slice(0, 1),
        wishes: all.map((w) => w.id).filter((one) => one !== dry),
      },
    })
  );
  p.wait(27).pull(2).wait(40);
  expect(p.s.town!.wish?.wish.id).toBe(dry);
  expect(p.count("granted")).toBe(0);
});
