import { keyAloud } from "@/components/quiz/boat/BoatKey";
import { ledgeNews } from "@/components/quiz/boat/ledges";
import { roomAloud } from "@/components/quiz/boat/RoomCard";
import { ALL_ROOMS, roomInfo } from "@/components/quiz/boat/rooms";
import {
  aloud,
  boatSays,
  mastSays,
  NONE_NEW,
  WISHES,
} from "@/components/quiz/boat/words";
import type { Day, KidBoat, KidRoom, Sheet } from "@/lib/quiz/boat/view";
import { freshAloud } from "@/components/quiz/KidHome";
import { ALL_PAGES } from "@/lib/quiz/curriculum";
import { STEPS } from "@/lib/quiz/curriculum/steps";
import { newClimber } from "@/lib/quiz/games/ledges/climber";
import { LADDER, TOP_RUNG } from "@/lib/quiz/games/ledges/facts";
import type { SkillId } from "@/lib/quiz/types";

// Everything "My boat" can say, asked of the page's own code: every room in
// every state, on every day, with every sheet.

const DAY_MS = 24 * 60 * 60 * 1000;
const EMPTY: KidRoom = { ink: "none", isTold: false, more: 0 };
const SHEET: Sheet = { about: "why the dog barked", doodle: "bone" };
const TODAY = "2026-12-30";

const before = (today: Day, days: number): Day =>
  new Date(Date.parse(`${today}T12:00Z`) - days * DAY_MS)
    .toISOString()
    .slice(0, 10);

/**
 * Half a year apart, or some months are only "long ago", and on two days of the
 * week, or one of the seven is only "yesterday".
 */
const DAYS = [TODAY, "2026-06-27"].flatMap((today) =>
  Array.from({ length: 366 }, (_, days) => ({
    today,
    rightOn: before(today, days),
  }))
);

const boatOf = (room: KidRoom, next: SkillId | null): KidBoat => ({
  rooms: Object.fromEntries(
    ALL_ROOMS.map(({ id }) => [id, room])
  ) as KidBoat["rooms"],
  next,
});

function boats(): string[] {
  const started: KidRoom = { ...EMPTY, ink: "line" };
  const done: KidRoom = { ...EMPTY, ink: "full" };
  const says = (boat: KidBoat, today = TODAY) => aloud(boatSays(boat, today));
  return [
    says(boatOf(EMPTY, ALL_ROOMS[0].id)),
    says(boatOf(started, null)),
    says(boatOf(done, null)),
    ...ALL_ROOMS.map(({ id }) => says(boatOf(started, id))),
    ...ALL_ROOMS.flatMap(({ id }) => [
      says({ ...boatOf(started, null), up: id }),
      says({ ...boatOf(started, ALL_ROOMS[0].id), up: id }),
    ]),
    ...DAYS.map(({ today, rightOn }) =>
      says(boatOf({ ...started, rightOn }, ALL_ROOMS[0].id), today)
    ),
    keyAloud(boatOf(done, null)),
    keyAloud(boatOf({ ...done, more: 1, isResting: true }, null)),
  ];
}

function rooms(): string[] {
  const states = (["none", "line", "full"] as const).flatMap((ink) =>
    [false, true].flatMap((isTold) =>
      ([0, 1, 2] as const).flatMap((more) =>
        [undefined, SHEET].flatMap((then) =>
          [undefined, SHEET].flatMap((now) =>
            [undefined, TODAY].flatMap((rightOn) =>
              [{}, { isResting: true }, { isAsked: true }].map(
                (asked): KidRoom => ({
                  ink,
                  isTold,
                  more,
                  then,
                  now,
                  rightOn,
                  ...asked,
                })
              )
            )
          )
        )
      )
    )
  );
  const [first] = ALL_ROOMS;
  return [
    ...ALL_ROOMS.map((info) => roomAloud(info, EMPTY, TODAY, null)),
    ...states.map((room) => roomAloud(first, room, TODAY, null)),
    ...DAYS.map(({ today, rightOn }) =>
      roomAloud(first, { ...EMPTY, ink: "line", rightOn }, today, null)
    ),
    ...Object.values(ALL_PAGES).flatMap(({ about, page }) => {
      const sheet = { ...SHEET, about };
      return [
        roomAloud(first, { ...EMPTY, now: sheet }, TODAY, null),
        roomAloud(
          first,
          { ...EMPTY, then: sheet, now: { ...sheet, page } },
          TODAY,
          null
        ),
      ];
    }),
  ];
}

/** What a room has from the ledges: every sum there, quick and not. */
function news(): string[] {
  const skills: SkillId[] = ["add-subtract", "multiply-divide"];
  return LADDER.flatMap(({ ids }) => ids).flatMap((id) =>
    [1_000, 9_000].flatMap((firstMs) => {
      const known = { right: 3, ms: 1_000, firstMs, at: 1 };
      const climber = {
        ...newClimber(),
        rung: TOP_RUNG,
        facts: { [id]: known },
      };
      return skills.flatMap((skill) => {
        const one = ledgeNews(climber, skill);
        return one ? [roomAloud(roomInfo(skill), EMPTY, TODAY, one)] : [];
      });
    })
  );
}

/** What there is to learn in every room, and as news at home. */
function paths(): string[] {
  const [first] = ALL_ROOMS;
  const kinds = ["got", "next", "later", "far"] as const;
  return Object.values(STEPS)
    .flat()
    .flatMap(({ can }) => [
      roomAloud(
        first,
        { ...EMPTY, path: kinds.map((is) => ({ can, is })) },
        TODAY,
        null
      ),
      freshAloud([can]),
    ]);
}

/** `highest`: how high the mast is told of. */
export const boatTexts = (highest: number): string[] => [
  ...boats(),
  ...rooms(),
  ...news(),
  ...paths(),
  ...Object.values(WISHES).map(({ done }) => done),
  NONE_NEW,
  ...Array.from({ length: highest }, (_, i) => aloud(mastSays(i + 1))),
];
