import type { Page } from "@playwright/test";
import { ADMIN_UID } from "../../lib/analytics/admin";
import type {
  ParentKid,
  ParentRound,
  Review,
  RoundItem,
} from "../../lib/quiz/api";
import type { GrownBoat } from "../../lib/quiz/boat/view";
import {
  answer,
  item,
  round,
} from "../../lib/quiz/client/__tests__/parentFixtures";
import type { KidChange } from "../../lib/quiz/client/parentApi";
import { SKILL_IDS } from "../../lib/quiz/client/parentWords";
import {
  AWAKE_DAYS,
  type Nap,
  type UndoMove,
} from "../../lib/quiz/levels/view";
import { LOCAL_PORT } from "../../lib/quiz/localPort";
import type { ParentSet } from "../../lib/quiz/sets";
import type { SkillId } from "../../lib/quiz/types";
import { answerSets, type SetsStub } from "./dunnoSetsStub";

/**
 * Stand-ins for the quiz's function and for Google's sign-in, so /dunno/parent
 * can be used in a browser with no network. The page has no way in of its own
 * for tests: the real Firebase code runs, and only what Google would answer is
 * made up here. The live function would refuse this token, which nobody signed.
 */

export const DEVICE_KEY = "quiz:device:v1";

const part = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

function madeUpToken(signedInAt: number): string {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    sub: ADMIN_UID,
    user_id: ADMIN_UID,
    iat: now,
    exp: now + 3600,
    auth_time: Math.floor(signedInAt / 1000),
  };
  return `${part({ alg: "none" })}.${part(claims)}.${part({})}`;
}

/** A tenth of a second of a quiet tone. */
function beep(): Buffer {
  const samples = 1_600;
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + samples * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(16_000, 24);
  wav.writeUInt32LE(32_000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i += 1) {
    wav.writeInt16LE(Math.round(Math.sin(i / 6) * 2_000), 44 + i * 2);
  }
  return wav;
}

const allAt = Object.fromEntries(SKILL_IDS.map((skill) => [skill, 1]));

export const KIDS = [
  { id: "robin", name: "Robin", color: "teal" },
  { id: "sky", name: "Sky", color: "purple" },
].map((kid) => ({
  ...kid,
  levels: allAt,
  focus: [],
  createdAt: 1,
  isDeleting: false,
}));

export const WORRY = 'my tummy hurts <img src=x onerror="window.__hit=1">';

/** One worry, one to decide, one not yet, one that went well. */
export const madeUpRound = (): ParentRound =>
  round({
    concerns: 1,
    toCheck: 2,
    best: null,
    tookMs: null,
    items: [
      item({ questionId: "well" }),
      item({ questionId: "missed", result: "not_yet" }),
      item({ questionId: "worry", result: "learned" }),
      item({ questionId: "decide", result: "needs_parent", listen: true }),
    ],
    answers: [
      answer({ id: "a1", questionId: "well" }),
      answer({
        id: "a2",
        questionId: "missed",
        verdict: "wrong",
        shown: { ...answer().shown, say: "What is a sail for?" },
      }),
      answer({
        id: "a3",
        questionId: "worry",
        words: WORRY,
        verdict: "wrong",
        isFlagged: true,
        tellGrownUp: true,
        concern: "grown_up",
        shown: { ...answer().shown, say: "Where did the pup go?" },
      }),
      answer({
        id: "a4",
        questionId: "decide",
        verdict: "close",
        isFlagged: true,
        expected: { kind: "readAloud" },
        reading: { matched: 5, total: 8 },
        shown: {
          say: "Can you read this?",
          passage: "A fish can shop on a ship.",
          isReadAloud: true,
          wasPassageRead: false,
        },
      }),
    ],
  });

/** Nothing to decide, so it can be approved on the front page. */
export const goodRound = (change: Partial<ParentRound> = {}): ParentRound => {
  const one = (
    questionId: string,
    skill: RoundItem["skill"],
    result: RoundItem["result"],
    about: string,
    pageOf: string,
    say: string
  ) => ({
    item: item({ questionId, skill, result, about, page: pageOf }),
    answer: answer({
      id: `best-${questionId}`,
      questionId,
      shown: { ...answer().shown, say },
      verdict: result === "not_yet" ? "wrong" : "right",
    }),
  });
  const all = [
    one(
      "bark",
      "inference",
      "knew",
      "why the dog barked",
      "The dog barked because he smelled his bone.",
      "Why did the dog bark?"
    ),
    one(
      "stars",
      "science",
      "learned",
      "why you can't see stars in the day",
      "The sun is so bright that it hides the stars.",
      "Where do the stars go in the day?"
    ),
    one(
      "huge",
      "vocabulary",
      "knew",
      "what enormous means",
      "Enormous means very, very big.",
      "What does enormous mean?"
    ),
    one(
      "clock",
      "time-money",
      "not_yet",
      "telling half past seven",
      "When the long hand is halfway round, it's thirty.",
      "What time is it?"
    ),
    one(
      "bats",
      "main-idea",
      "knew",
      "what the bats, owls and foxes have in common",
      "Bats, owls and foxes are up at night.",
      "What is it all about?"
    ),
  ];
  return round({
    toCheck: 0,
    best: { answerId: "best-bark", about: "why the dog barked" },
    tookMs: 9 * 60_000,
    items: all.map((each) => each.item),
    answers: all.map((each) => each.answer),
    ...change,
  });
};

export interface ParentStub extends SetsStub {
  round: ParentRound;
  reviews: Review[];
  /** What was changed about a child, one call at a time. */
  changes: object[];
  /** Answers marked as looked at, one call at a time. */
  looks: string[][];
  /** Authorization headers a recording was asked for with. */
  clips: string[];
  /** The function wants the password. */
  isTooOld: boolean;
  others: string[];
}

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "*",
};

/** Two worries at one question: the question itself, and its lesson. */
export const twoWorries = (): ParentRound => {
  const worry = (id: string, stage: string, words: string, say: string) =>
    answer({
      id,
      stage,
      words,
      isFlagged: true,
      concern: "grown_up",
      shown: { ...answer().shown, say },
    });
  return round({
    concerns: 2,
    answers: [
      worry("a1", "ask", "my tummy hurts", "What is a sail for?"),
      worry("a2", "lesson-0", "somebody was mean", "Where did the pup go?"),
    ],
  });
};

/** As the function does it: only some of the levels may be in it. */
function changedKid(kid: ParentKid, change: KidChange): ParentKid {
  const { levels = {}, ...rest } = change;
  const by = "grown_up" as const;
  const moves = (Object.keys(levels) as SkillId[]).map((skill) => ({
    skill,
    from: kid.levels[skill],
    to: levels[skill] ?? null,
    at: Date.now(),
    by,
  }));
  return {
    ...kid,
    ...rest,
    levels: { ...kid.levels, ...levels },
    ...(kid.moves && { moves: [...kid.moves, ...moves] }),
  };
}

function withNap(boat: GrownBoat, skill: SkillId, isAwake: boolean): GrownBoat {
  const until = Date.now() + AWAKE_DAYS * 24 * 60 * 60 * 1000;
  const nap: Nap = isAwake ? { is: "awake", until } : { is: "resting" };
  const { skills, sees } = boat;
  const room = { ...sees.rooms[skill], isResting: !isAwake };
  return {
    ...boat,
    skills: { ...skills, [skill]: { ...skills[skill], nap } },
    sees: { ...sees, rooms: { ...sees.rooms, [skill]: room } },
  };
}

export async function stubParent(
  page: Page,
  {
    round: start = madeUpRound(),
    kids: startKids = KIDS,
    past = [],
    boat: startBoat = null,
    sets = [],
  }: {
    round?: ParentRound;
    kids?: { id: string }[];
    /** Rounds approved before. */
    past?: ParentRound[];
    /** null: the function is an older one, and knows of no boat. */
    boat?: GrownBoat | null;
    sets?: ParentSet[];
  } = {}
): Promise<ParentStub> {
  let kids = startKids;
  let boat = startBoat;
  const stub: ParentStub = {
    round: start,
    looks: [],
    reviews: [],
    changes: [],
    clips: [],
    isTooOld: false,
    others: [],
    sets,
    saved: [],
    draftMs: 0,
  };

  await page.route(
    (url) => !/^(localhost|127\.0\.0\.1)$/.test(url.hostname),
    (route) => {
      const url = route.request().url();
      const user = { localId: ADMIN_UID, email: "grown.up@example.test" };
      if (url.includes("accounts:signInWithPassword")) {
        stub.isTooOld = false;
        const idToken = madeUpToken(Date.now());
        return route.fulfill({
          json: { ...user, idToken, refreshToken: "none", expiresIn: "3600" },
        });
      }
      if (url.includes("accounts:lookup")) {
        return route.fulfill({ json: { users: [user] } });
      }
      stub.others.push(url);
      return route.abort();
    }
  );

  await page.route(`http://127.0.0.1:${LOCAL_PORT}/**`, async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      return route.fulfill({ status: 204, headers: CORS });
    }
    const { pathname, search } = new URL(request.url());
    const call = `${request.method()} ${pathname}${search}`;
    const reply = (json: object, status = 200) =>
      route.fulfill({ status, headers: CORS, json });
    const { authorization = "" } = request.headers();
    if (!authorization) return reply({ error: "sign_in" }, 401);
    if (stub.isTooOld) return reply({ error: "sign_in_again" }, 401);
    const { round: now } = stub;
    if (pathname === "/parent/kids/robin/boat" && boat) return reply(boat);
    const isJson = request.headers()["content-type"] === "application/json";
    const ofSets = await answerSets(
      stub,
      request.method(),
      pathname,
      isJson ? request.postDataJSON() : null
    );
    if (ofSets) return reply(ofSets, "error" in ofSets ? 503 : 200);
    switch (call.replace(/(\/review)\?zone=.*$/, "$1")) {
      case "GET /parent/kids":
        return reply({ kids });
      case "GET /parent/rounds?status=waiting":
        return reply({ rounds: now.status === "waiting" ? [now] : [] });
      case "GET /parent/rounds?status=open":
      case "GET /parent/rounds?status=redo":
        return reply({ rounds: search.endsWith(now.status) ? [now] : [] });
      case "GET /parent/rounds?status=needs_look":
        return reply({ rounds: now.concerns > 0 ? [now] : [] });
      case "GET /parent/rounds?status=approved":
        return reply({
          rounds: [...(now.status === "approved" ? [now] : []), ...past],
        });
      case "GET /parent/questions":
        return reply({ questions: [] });
      case "GET /parent/notes":
        return reply({ notes: [] });
      case "GET /parent/try/warm":
        return reply({});
      case "POST /parent/try/deal": {
        const { set } = request.postDataJSON() as { set?: string };
        const from = stub.sets.find(({ id }) => id === set)?.questions ?? [];
        return reply({ questionIds: from.map(({ id }) => id) });
      }
      case "GET /parent/rounds/r1":
        return reply({ round: now });
      case "PATCH /parent/kids/robin": {
        const change = request.postDataJSON() as KidChange;
        stub.changes.push(change);
        kids = kids.map((kid) =>
          kid.id === "robin" ? changedKid(kid as ParentKid, change) : kid
        );
        return reply({});
      }
      case "POST /parent/kids/robin/undo": {
        const { skill, from } = request.postDataJSON() as UndoMove;
        stub.changes.push({ undo: skill, to: from });
        kids = kids.map((kid) =>
          kid.id === "robin"
            ? changedKid(kid as ParentKid, { levels: { [skill]: from } })
            : kid
        );
        return reply({});
      }
      case "POST /parent/kids/robin/wake": {
        const { skill, isAwake } = request.postDataJSON() as {
          skill: SkillId;
          isAwake: boolean;
        };
        stub.changes.push({ wake: skill, isAwake });
        if (boat) boat = withNap(boat, skill, isAwake);
        return reply({});
      }
      case "GET /parent/audio/best-bark":
      case "GET /parent/audio/a3":
        stub.clips.push(authorization);
        return route.fulfill({
          headers: { ...CORS, "content-type": "audio/wav" },
          body: beep(),
        });
      case "POST /parent/rounds/r1/seen": {
        const { seenFlags } = request.postDataJSON() as Review;
        stub.looks.push(seenFlags);
        stub.round = {
          ...now,
          concerns: Math.max(0, now.concerns - seenFlags.length),
          seenFlags: [...now.seenFlags, ...seenFlags],
        };
        return reply({ round: stub.round });
      }
      case "POST /parent/rounds/r1/review": {
        const review = request.postDataJSON() as Review;
        stub.reviews.push(review);
        stub.round = {
          ...now,
          status: "approve" in review.then ? "approved" : "redo",
          approvedAt: Date.now(),
          cheer: review.then.cheer ?? null,
          items: now.items.map((one) => ({
            ...one,
            changedTo: review.results[one.questionId] ?? one.changedTo,
          })),
        };
        return reply({ round: stub.round });
      }
      default:
        return reply({ error: "not_found" }, 404);
    }
  });
  return stub;
}

export async function typePassword(page: Page): Promise<void> {
  await page.getByLabel("Email").fill("grown.up@example.test");
  await page.getByLabel("Password").fill("made-up");
  await page.getByRole("button", { name: "Sign in" }).click();
}
