import type { KidBoat } from "@/lib/quiz/boat/view";
import { monthBoat, newBoat } from "@/e2e/support/boats";
import type { KidRoom } from "@/lib/quiz/boat/view";
import { SKILL_NAMES } from "@/lib/quiz/client/parentWords";
import { mend } from "@/lib/quiz/games/ledges/climber";
import { ledgeNews } from "../ledges";
import { ALL_ROOMS } from "../rooms";
import {
  aloud,
  boatSays,
  dayWords,
  lookOf,
  mastSays,
  roomSays,
  todayHere,
} from "../words";

const TODAY = "2026-12-30"; // A Wednesday.
const EMPTY: KidRoom = { ink: "none", isTold: false, more: 0 };
const about = { about: "why the dog barked", doodle: "bone" } as const;
const says = (room: Partial<KidRoom>) =>
  roomSays({ ...EMPTY, ...room }, TODAY).join(" ");

it("has a room for every skill, by its own name", () => {
  expect(
    Object.fromEntries(ALL_ROOMS.map(({ id, name }) => [id, name]))
  ).toEqual(
    Object.fromEntries(
      Object.entries(SKILL_NAMES).map(([id, { name }]) => [id, name])
    )
  );
});

it.each([
  ["2026-12-31", "Today", "today"],
  ["2026-12-30", "Today", "today"],
  ["2026-12-29", "Yesterday", "yesterday"],
  ["2026-12-28", "Monday", "on Monday"],
  ["2026-12-24", "Thursday", "on Thursday"],
  ["2026-12-23", "Late December", "in late December"],
  ["2026-12-20", "Mid December", "in the middle of December"],
  ["2026-12-10", "Early December", "in early December"],
  ["2026-03-10", "Early March", "in early March"],
  ["2026-01-02", "Long ago", "a long time ago"],
])("%s is %s", (day, title, inWords) => {
  expect(dayWords(day, TODAY)).toEqual({ title, in: inWords });
});

it("goes by the day it is here", () => {
  expect(todayHere(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
});

describe("the boat", () => {
  it("is something to begin, then something next, then done", () => {
    expect(aloud(boatSays(newBoat(), TODAY))).toBe(
      "This is our boat! Teach me, and we ink it in."
    );
    const boat = monthBoat(new Date(2026, 11, 30));
    expect(aloud(boatSays(boat, TODAY))).toBe(
      "You got one on Sunday. Next up: Main idea."
    );
    expect(aloud(boatSays({ ...boat, next: "inference" }, TODAY))).toBe(
      "Next up: Working it out."
    );
    // The rest has no questions at their level, so it isn't all of it.
    expect(aloud(boatSays({ ...boat, next: null }, TODAY))).toMatch(
      /run out of rooms/
    );
    const rooms = Object.fromEntries(
      Object.entries(boat.rooms).map(([id, room]) => [
        id,
        { ...room, ink: "full" },
      ])
    ) as KidBoat["rooms"];
    expect(aloud(boatSays({ rooms, next: null }, TODAY))).toBe(
      "All of it is inked in. What a boat!"
    );
  });

  it("counts one ledge as one", () => {
    expect(mastSays(1).words).toBe("Your highest climb: 1 ledge.");
    expect(mastSays(24).words).toMatch(/24\sledges\.$/);
  });
});

describe("a room", () => {
  it("says where it is and what would ink it in", () => {
    expect(says({})).toBe("I haven’t asked you about this yet.");
    expect(says({ ink: "line" })).toBe(
      "We’ve made a start, and the ink is still wet. Get one on two different days, and we ink it in."
    );
    expect(says({ ink: "line", rightOn: "2026-12-29" })).toBe(
      "You got one yesterday. Get one on another day, and we ink it in."
    );
    expect(says({ ink: "line", then: about })).toBe(
      "This one stumped you. We’ll have another look at it. Get one on two different days, and we ink it in."
    );
    // Right, and nobody knows when.
    expect(says({ ink: "line", now: about })).toBe(
      "You got one! Get two more on different days to ink it in."
    );
    expect(
      says({ ink: "line", then: about, now: about, rightOn: "2026-12-29" })
    ).toBe(
      "This one stumped you. Now you’ve got it! Get one on another day, and we ink it in."
    );
  });

  it("is proud of one that is inked in", () => {
    expect(says({ ink: "full", now: about })).toBe(
      "You got these on two different days. It’s inked in!"
    );
    expect(
      says({ ink: "full", then: about, now: about, isTold: true, more: 1 })
    ).toBe(
      "This one stumped you. Now you’ve got it! You got harder ones too. I got in a muddle, and you told me why!"
    );
  });

  it("never says that they were wrong, whatever it is like", () => {
    const some = [undefined, about];
    for (const ink of ["none", "line", "full"] as const)
      for (const then of some)
        for (const now of some)
          for (const rightOn of [undefined, "2026-12-01"])
            for (const isTold of [false, true])
              expect(says({ ink, then, now, rightOn, isTold })).not.toMatch(
                /wrong|mistake|fail|score|%|undefined/i
              );
  });

  it("tells whoever can't see it how it looks", () => {
    expect(lookOf(EMPTY, true)).toBe("Not yet, Next");
    expect(lookOf({ ink: "full", isTold: true, more: 1 }, false)).toBe(
      "You got it, Harder ones too, You told me why"
    );
  });
});

describe("from the ledges", () => {
  const climber = (facts: object) => mend({ best: 9, rung: 9, facts });

  it("tells one true thing, in the room it is about", () => {
    const one = climber({
      "×6,7": { right: 3, ms: 2000, firstMs: 9000, at: 5 },
      "+3,4": { right: 2, ms: 1500, firstMs: 1800, at: 6 },
      "+2,2": { right: 2, ms: 1500, firstMs: 1500, at: 4 },
    });
    expect(ledgeNews(one, "multiply-divide")).toEqual({
      words: "6 × 7 isn’t slow any more.",
      aloud: "This one isn’t slow any more: 6 times 7 is 42.",
    });
    expect(ledgeNews(one, "add-subtract")?.words).toMatch(
      /^You’ve got this one: (3 \+ 4|4 \+ 3) = 7\.$/
    );
    expect(ledgeNews(one, "fractions")).toBeNull();
  });

  it("says nothing of what they are still learning, or haven't met", () => {
    expect(ledgeNews(mend(null), "multiply-divide")).toBeNull();
    expect(
      ledgeNews(
        mend({ rung: 0, facts: { "×6,7": { right: 1, ms: 900, at: 1 } } }),
        "multiply-divide"
      )
    ).toBeNull();
  });
});
