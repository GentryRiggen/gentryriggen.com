import type { SkillId } from "../../lib/quiz/types";
import type {
  Day,
  GrownBoat,
  GrownSkill,
  KidBoat,
  KidRoom,
} from "../../lib/quiz/boat/view";

// Made-up boats, for the tests of both pages.

const IDS: SkillId[] = [
  "word-reading",
  "read-aloud",
  "key-details",
  "main-idea",
  "vocabulary",
  "inference",
  "add-subtract",
  "place-value",
  "multiply-divide",
  "word-problems",
  "time-money",
  "fractions",
  "science",
  "places-people",
];

/** A day so long before `now`, wherever this runs. */
export function daysAgo(days: number, now = new Date()): Day {
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
}

const NONE: KidRoom = { ink: "none", isTold: false, more: 0 };
const LINE: KidRoom = { ...NONE, ink: "line" };
const FULL: KidRoom = { ...NONE, ink: "full" };

const each = <T>(make: (id: SkillId) => T) =>
  Object.fromEntries(IDS.map((id) => [id, make(id)])) as Record<SkillId, T>;

export const newBoat = (): KidBoat => ({
  rooms: each(() => NONE),
  next: "word-reading",
});

/** After a month of it. */
export const monthBoat = (now = new Date()): KidBoat => ({
  next: "main-idea",
  rooms: {
    ...newBoat().rooms,
    "word-reading": {
      ...FULL,
      now: {
        about: "the word that says ship",
        doodle: "boat",
        day: daysAgo(9, now),
      },
    },
    "read-aloud": FULL,
    "key-details": { ...FULL, isTold: true },
    "main-idea": {
      ...LINE,
      rightOn: daysAgo(3, now),
      mayAsk: true,
      path: [
        {
          can: "Say what a little story is about",
          is: "got",
          day: daysAgo(3, now),
        },
        { can: "Pick what a whole story is about", is: "next" },
        { can: "Pick what a page is about", is: "later" },
        { can: "Spot a sentence that doesn't belong", is: "far" },
      ],
      then: {
        about: "what the story of the bats and owls was mostly about",
        doodle: "bat",
        day: daysAgo(1, now),
      },
    },
    vocabulary: { ...FULL, isTold: true, more: 1 },
    inference: LINE,
    "add-subtract": {
      ...FULL,
      more: 1,
      now: {
        about: "how many seats are empty",
        doodle: "frame",
        day: daysAgo(2, now),
        page: "7 and 3 more make 10.",
      },
    },
    "place-value": FULL,
    "multiply-divide": {
      ...FULL,
      isTold: true,
      mayAsk: true,
      path: [
        { can: "Count groups of 2", is: "done", day: daysAgo(12, now) },
        { can: "Share things fairly", is: "got", day: daysAgo(1, now) },
        { can: "Tell if groups are equal", is: "next" },
        { can: "Count groups of 5", is: "later" },
        { can: "Tell how many are in each row", is: "far" },
      ],
      then: {
        about: "how many seeds in 3 rows of 4",
        doodle: "rows",
        day: daysAgo(24, now),
      },
      now: {
        about: "how many seeds in 3 rows of 4",
        doodle: "rows",
        day: daysAgo(1, now),
        page: "3 rows of 4 is 12. Count every row!",
      },
      told: { about: "how many buttons the robot has", doodle: "robot" },
    },
    "word-problems": { ...LINE, rightOn: daysAgo(12, now) },
    "time-money": FULL,
    science: { ...FULL, isTold: true },
    "places-people": LINE,
  },
});

const skill = (change: Partial<GrownSkill> = {}): GrownSkill => ({
  level: 1,
  got: { is: "not_asked" },
  still: { is: "not_asked" },
  told: { is: "not_asked" },
  lately: [],
  stumps: [],
  ...change,
});

export const monthGrown = (now = new Date()): GrownBoat => {
  const yes = (days: number) =>
    ({ is: "yes", day: daysAgo(days, now) }) as const;
  return {
    sees: monthBoat(now),
    help: ["main-idea", "word-problems"],
    flying: ["add-subtract"],
    skills: {
      ...each(() => skill({ got: yes(20), still: yes(12), level: 2 })),
      "key-details": skill({ got: yes(20), still: yes(12), told: yes(8) }),
      vocabulary: skill({
        level: 3,
        got: yes(22),
        still: yes(15),
        told: yes(6),
      }),
      science: skill({ got: yes(19), still: yes(11), told: yes(11) }),
      "main-idea": skill({
        got: yes(3),
        lately: ["not_yet", "learned", "not_yet", "not_yet"],
        stumps: ["what the story of the bats and owls was mostly about"],
      }),
      "word-problems": skill({
        got: yes(12),
        still: { is: "not_yet" },
        lately: ["knew", "not_yet", "learned", "not_yet", "not_yet"],
        stumps: ["how many apples were left", "how many bugs got off"],
      }),
      "add-subtract": skill({
        level: 3,
        got: yes(25),
        still: yes(18),
        lately: ["knew", "knew", "learned", "knew", "knew"],
      }),
      "multiply-divide": skill({
        level: 2,
        // From a round that isn't there any more.
        got: { is: "yes" },
        still: yes(1),
        told: yes(1),
        lately: ["not_yet", "knew"],
      }),
      inference: skill({ got: { is: "not_yet" }, lately: ["not_yet"] }),
      fractions: skill({ level: null }),
      "places-people": skill({ told: { is: "not_yet" }, isEmpty: true }),
    },
  };
};

/** With a room that naps, one to ask for, and one that got harder. */
export const levelsBoat = (now = new Date()): KidBoat => {
  const boat = monthBoat(now);
  return {
    ...boat,
    up: "vocabulary",
    rooms: {
      ...boat.rooms,
      "place-value": { ...FULL, isResting: true },
      inference: { ...NONE, mayAsk: true },
    },
  };
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Two that are ahead: one naps, and one was woken. */
export const levelsGrown = (now = new Date()): GrownBoat => {
  const boat = monthGrown(now);
  const awake = { is: "awake", until: now.getTime() + 9 * DAY_MS } as const;
  return {
    ...boat,
    sees: levelsBoat(now),
    skills: {
      ...boat.skills,
      inference: skill(),
      "place-value": { ...boat.skills["place-value"], nap: { is: "resting" } },
      vocabulary: { ...boat.skills.vocabulary, nap: awake },
    },
  };
};
