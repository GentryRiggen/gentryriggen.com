import { z } from "zod";
import {
  KID_COLORS,
  MAX_CHEER,
  MAX_FOCUS,
  MAX_TYPED,
  type AnswerBody,
  type LookedAt,
  type Review,
} from "@/lib/quiz/api";
import { QUESTIONS } from "@/lib/quiz/curriculum";
import {
  DRAFT_COUNTS,
  MAX_SET_QUESTIONS,
  MAX_TITLE,
  MAX_TOPIC,
  LONGEST,
  type DraftCount,
} from "@/lib/quiz/sets";
import type { UndoMove } from "@/lib/quiz/levels/view";
import { levelSchema, skillIdSchema, type Levels } from "@/lib/quiz/types";
import { answer } from "./answers";
import { boatQuery, readBoat, readGrownBoat } from "./boat";
import type { App, Family } from "./db";
import { anotherQuestion, checkSet, draftSet } from "./draftSet";
import {
  jsonBody,
  parse,
  PLAIN_ID,
  type ApiRequest,
  type ApiResponse,
} from "./http";
import {
  addKid,
  changeKid,
  deleteKid,
  deleteRound,
  listForParent,
  listKids,
} from "./kids";
import { undoMove, wakeSkill } from "./levels";
import {
  addNote,
  addNoteClip,
  deleteNote,
  listNotes,
  noteBody,
  readNoteClip,
} from "./notes";
import { createPairCode, listDevices, pair } from "./pairing";
import { listRounds, readClip, readRound } from "./parentRounds";
import { type Given } from "./reserve";
import { markSeen, review } from "./review";
import { askNext, currentRound, readSetWithLeft, startRound } from "./rounds";
import { line, setQuestionSchema } from "./setRules";
import { deleteSet, giveAgain, listSets, saveSet } from "./sets";
import {
  answerTry,
  dealTry,
  pretendTry,
  showTry,
  tryStateSchema,
} from "./tryOut";
import { clipLength } from "./wav";

interface Call {
  app: App;
  request: ApiRequest;
  /** The path's ids, already checked to be plain ones. */
  ids: string[];
}

type Run<C> = (call: C) => Promise<object | Buffer | void>;

/** Who may call a route is part of its type: only some are given a family. */
export type Route = { method: string; path: string } & (
  | { who: "anyone"; run: Run<Call> }
  | { who: "ipad" | "parent"; run: Run<Call & { home: Family }> }
);

const LONGEST_THINK_MS = 60 * 60 * 1000;

const answerQuery = z.object({
  turn: z.coerce.number().int().min(0).max(100_000),
  clientId: z.string().min(16).max(64).regex(PLAIN_ID),
  wording: z.enum(["0", "1"]).default("0"),
  // Never a reason to turn an answer away: without it, it just isn't counted.
  thinkMs: z.coerce
    .number()
    .int()
    .min(1)
    .max(LONGEST_THINK_MS)
    .nullable()
    .catch(null)
    .default(null),
});

const answerBody: z.ZodType<AnswerBody> = z.union([
  z.strictObject({
    typed: z
      .string()
      .max(MAX_TYPED)
      .refine((words) => words.trim() !== ""),
  }),
  z.strictObject({ tapped: z.string().max(10) }),
  z.strictObject({ dontKnow: z.literal(true) }),
  z.strictObject({ noMic: z.literal(true) }),
]);

const name = z
  .string()
  .trim()
  .min(1)
  .max(30)
  .transform((text) => text.toWellFormed());
const color = z.enum(KID_COLORS);
const level = levelSchema.nullable();
const levels: z.ZodType<Levels> = z.record(skillIdSchema, level) as never;
const someLevels = z.partialRecord(skillIdSchema as never, level);
const wakeBody = z.strictObject({ skill: skillIdSchema });
const napBody = z.strictObject({ skill: skillIdSchema, isAwake: z.boolean() });
const undoBody: z.ZodType<UndoMove> = z.strictObject({
  skill: skillIdSchema,
  at: z.number().int().min(0),
  from: levelSchema,
  to: levelSchema,
});
const askBody = z.strictObject({ skill: skillIdSchema });
const colorBody = z.strictObject({ color });
const newKid = z.strictObject({ name, color, levels });
const kidChange = z.strictObject({
  name: name.optional(),
  color: color.optional(),
  levels: (someLevels as z.ZodType<Partial<Levels>>).optional(),
  focus: z
    .array(skillIdSchema)
    .max(MAX_FOCUS)
    .refine((ids) => new Set(ids).size === ids.length)
    .optional(),
});

const dealBody = z.strictObject({
  kidId: z.string().regex(PLAIN_ID),
  not: z.array(z.string().max(60)).max(500),
  set: z.string().regex(PLAIN_ID).optional(),
});
const pretendBody = z.strictObject({
  state: tryStateSchema,
  as: z.enum(["right", "close", "wrong", "unclear"]),
});

/** It comes in the address, as the body may be a recording. */
const tryState = z
  .string()
  .max(6_000)
  .transform((text, context) => {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      context.addIssue({ code: "custom", message: "not JSON" });
      return z.NEVER;
    }
  })
  .pipe(tryStateSchema);

/** One line, as it is read out in one go. */
const cheer = z
  .string()
  .max(1_000)
  .transform((text) => text.toWellFormed().replace(/\s+/g, " ").trim())
  .pipe(z.string().min(1).max(MAX_CHEER))
  .optional();

const seenFlags = z.array(z.string().max(64).regex(PLAIN_ID)).max(200);
const seenBody: z.ZodType<LookedAt> = z.strictObject({ seenFlags });
const reviewBody: z.ZodType<Review> = z.strictObject({
  turn: z.number().int().min(0),
  results: z.record(z.string().max(60), z.enum(["knew", "learned", "not_yet"])),
  seenFlags,
  then: z.union([
    z.strictObject({ approve: z.literal(true), cheer }),
    z.strictObject({
      redo: z
        .array(z.string())
        .min(1)
        .max(8)
        .refine((ids) => new Set(ids).size === ids.length),
      cheer,
    }),
  ]),
});

const startBody = z.strictObject({
  set: z.string().regex(PLAIN_ID).optional(),
});

// ---- Sets ----

/** Made by the page. No "-", which is what ends it in a question's id. */
const SET_ID = /^[a-z0-9]{16,40}$/i;
/** Bigger than any other: a whole set, with all that counts as right. */
const MAX_SET_BYTES = 100_000;

/** Kept as it was typed, line ends and all. Only Claude ever reads it. */
const topic = z
  .string()
  .max(MAX_TOPIC)
  .transform((text) => text.toWellFormed().trim());
const newTopic = topic.refine((text) => text !== "");
const kidIds = z
  .array(z.string().regex(PLAIN_ID))
  .min(1)
  .max(20)
  .refine((ids) => new Set(ids).size === ids.length);
const draftBody = z.strictObject({
  id: z.string().regex(SET_ID),
  topic: newTopic,
  kidId: z.string().regex(PLAIN_ID),
  count: z.literal([...DRAFT_COUNTS] as DraftCount[]),
});
const anotherBody = z.strictObject({
  topic: newTopic,
  kidId: z.string().regex(PLAIN_ID),
  asked: z.array(line(LONGEST.say)).max(3 * MAX_SET_QUESTIONS),
});
const setBody = z.strictObject({
  version: z.number().int().min(0),
  title: line(MAX_TITLE),
  topic,
  kidIds,
  questions: z.array(setQuestionSchema).min(1).max(MAX_SET_QUESTIONS),
});
const againBody = z.strictObject({ kidIds });
const setId = (id: string) => parse(z.string().regex(SET_ID), id);

function given(request: ApiRequest): Given {
  if (/^audio\/(x-|vnd\.)?wave?\b/i.test(request.contentType ?? "")) {
    const clipMs = clipLength(request.body);
    return { by: "said", wav: request.body, clipMs };
  }
  const body = jsonBody(request, answerBody);
  if ("typed" in body) return { by: "typed", words: body.typed };
  if ("tapped" in body) return { by: "tapped", choiceId: body.tapped };
  return { by: "dontKnow" in body ? "dont_know" : "no_mic" };
}

export const ROUTES: Route[] = [
  {
    method: "POST",
    path: "/pair",
    who: "anyone",
    run: ({ app, request }) => {
      const body = z.strictObject({ code: z.string().regex(/^\d{6}$/) });
      return pair(app, jsonBody(request, body).code);
    },
  },

  // ---- The iPad ----
  {
    method: "GET",
    path: "/kids",
    who: "ipad",
    run: async ({ home }) => ({ kids: await listKids(home) }),
  },
  {
    // The ink they picked for Dunno. This, waking a skill that rests and asking
    // for one about a skill are all an iPad may change about a child.
    method: "POST",
    path: "/kids/:id/color",
    who: "ipad",
    run: ({ app, home, ids, request }) =>
      changeKid(app, home, ids[0], jsonBody(request, colorBody)),
  },
  {
    // Google stops an instance's processor when no request is open, so the
    // model would load in fits. The first screen holds this one open.
    method: "GET",
    path: "/warm",
    who: "ipad",
    run: ({ app }) => app.services.warm(),
  },
  {
    method: "GET",
    path: "/kids/:id/round",
    who: "ipad",
    run: ({ app, home, ids }) => currentRound(app, home, ids[0]),
  },
  {
    method: "POST",
    path: "/kids/:id/round",
    who: "ipad",
    run: async ({ app, home, ids, request }) => {
      const { set } =
        request.body.length === 0 ? {} : jsonBody(request, startBody);
      return { round: await startRound(app, home, ids[0], set) };
    },
  },
  {
    method: "POST",
    path: "/rounds/:id/answers",
    who: "ipad",
    run: async ({ app, home, ids, request }) => {
      const query = parse(answerQuery, request.query);
      const round = await answer(app, home, {
        roundId: ids[0],
        answerId: query.clientId,
        turn: query.turn,
        wording: query.wording === "1" ? 1 : 0,
        thinkMs: query.thinkMs,
        given: given(request),
      });
      return { round };
    },
  },
  {
    method: "GET",
    path: "/kids/:id/boat",
    who: "ipad",
    run: ({ app, home, ids, request }) =>
      readBoat(app, home, ids[0], parse(boatQuery, request.query).zone),
  },

  {
    // Wakes one that rests. Only a grown-up lets one rest again.
    method: "POST",
    path: "/kids/:id/wake",
    who: "ipad",
    run: ({ app, home, ids, request }) =>
      wakeSkill(app, home, ids[0], jsonBody(request, wakeBody).skill, true),
  },
  {
    method: "POST",
    path: "/kids/:id/ask",
    who: "ipad",
    run: ({ app, home, ids, request }) =>
      askNext(app, home, ids[0], jsonBody(request, askBody).skill),
  },

  // ---- The parent ----
  {
    method: "GET",
    path: "/parent/rounds",
    who: "parent",
    run: async ({ app, home, request }) => {
      const status = z
        .enum(["open", "waiting", "redo", "approved", "needs_look"])
        .default("waiting");
      return {
        rounds: await listRounds(
          app,
          home,
          parse(status, request.query.status)
        ),
      };
    },
  },
  {
    method: "GET",
    path: "/parent/rounds/:id",
    who: "parent",
    run: async ({ app, home, ids }) => ({
      round: await readRound(app, home, ids[0]),
    }),
  },
  {
    method: "DELETE",
    path: "/parent/rounds/:id",
    who: "parent",
    run: ({ app, home, ids }) => deleteRound(app, home, ids[0]),
  },
  {
    method: "POST",
    path: "/parent/rounds/:id/review",
    who: "parent",
    run: async ({ app, home, ids, request }) => {
      // Beside what they decided, which an older function reads to the letter.
      const { zone } = parse(boatQuery, request.query);
      await review(app, home, ids[0], jsonBody(request, reviewBody), zone);
      return { round: await readRound(app, home, ids[0]) };
    },
  },
  {
    method: "POST",
    path: "/parent/rounds/:id/seen",
    who: "parent",
    run: async ({ app, home, ids, request }) => {
      const body = jsonBody(request, seenBody);
      await markSeen(app, home, ids[0], body.seenFlags);
      return { round: await readRound(app, home, ids[0]) };
    },
  },
  {
    method: "GET",
    path: "/parent/audio/:id",
    who: "parent",
    run: ({ app, home, ids }) => readClip(app, home, ids[0]),
  },
  {
    method: "GET",
    path: "/parent/questions",
    who: "parent",
    run: async () => ({ questions: QUESTIONS }),
  },
  {
    method: "GET",
    path: "/parent/kids",
    who: "parent",
    run: async ({ home }) => ({ kids: await listForParent(home) }),
  },
  {
    method: "POST",
    path: "/parent/kids",
    who: "parent",
    run: ({ app, home, request }) =>
      addKid(app, home, jsonBody(request, newKid)),
  },
  {
    method: "PATCH",
    path: "/parent/kids/:id",
    who: "parent",
    run: ({ app, home, ids, request }) =>
      changeKid(app, home, ids[0], jsonBody(request, kidChange)),
  },
  {
    method: "DELETE",
    path: "/parent/kids/:id",
    who: "parent",
    run: ({ app, home, ids }) => deleteKid(app, home, ids[0]),
  },
  {
    method: "GET",
    path: "/parent/kids/:id/boat",
    who: "parent",
    run: ({ app, home, ids, request }) =>
      readGrownBoat(app, home, ids[0], parse(boatQuery, request.query).zone),
  },
  {
    method: "POST",
    path: "/parent/kids/:id/wake",
    who: "parent",
    run: ({ app, home, ids, request }) => {
      const { skill, isAwake } = jsonBody(request, napBody);
      return wakeSkill(app, home, ids[0], skill, isAwake);
    },
  },
  {
    method: "POST",
    path: "/parent/kids/:id/undo",
    who: "parent",
    run: ({ app, home, ids, request }) =>
      undoMove(app, home, ids[0], jsonBody(request, undoBody)),
  },
  // Sets. Drafting and looking over take most of a minute each.
  {
    method: "GET",
    path: "/parent/sets",
    who: "parent",
    run: async ({ home }) => ({ sets: await listSets(home) }),
  },
  {
    method: "GET",
    path: "/parent/sets/:id",
    who: "parent",
    run: async ({ app, home, ids }) => ({
      set: await readSetWithLeft(app, home, setId(ids[0])),
    }),
  },
  {
    method: "POST",
    path: "/parent/sets/draft",
    who: "parent",
    run: ({ app, home, request }) =>
      draftSet(app, home, jsonBody(request, draftBody)),
  },
  {
    method: "POST",
    path: "/parent/sets/another",
    who: "parent",
    run: ({ app, home, request }) =>
      anotherQuestion(app, home, jsonBody(request, anotherBody)),
  },
  {
    method: "POST",
    path: "/parent/sets/:id/check",
    who: "parent",
    run: ({ app, home, ids }) => checkSet(app, home, setId(ids[0])),
  },
  {
    method: "POST",
    path: "/parent/sets/:id/again",
    who: "parent",
    run: ({ app, home, ids, request }) => {
      const body = jsonBody(request, againBody);
      return giveAgain(app, home, setId(ids[0]), body.kidIds);
    },
  },
  {
    method: "POST",
    path: "/parent/sets/:id",
    who: "parent",
    run: async ({ app, home, ids, request }) => {
      const body = jsonBody(request, setBody, MAX_SET_BYTES);
      return { set: await saveSet(app, home, setId(ids[0]), body) };
    },
  },
  {
    method: "DELETE",
    path: "/parent/sets/:id",
    who: "parent",
    run: ({ app, home, ids }) => deleteSet(app, home, setId(ids[0])),
  },
  // Trying it out. None of these writes anything down, anywhere.
  {
    method: "GET",
    path: "/parent/try/warm",
    who: "parent",
    run: ({ app }) => app.services.warm(),
  },
  {
    method: "POST",
    path: "/parent/try/deal",
    who: "parent",
    run: ({ app, home, request }) => {
      const { kidId, not, set } = jsonBody(request, dealBody);
      return dealTry(app, home, kidId, not, set);
    },
  },
  {
    method: "POST",
    path: "/parent/try/show",
    who: "parent",
    run: ({ app, home, request }) =>
      showTry(app, home, jsonBody(request, tryStateSchema)),
  },
  {
    method: "POST",
    path: "/parent/try/pretend",
    who: "parent",
    run: ({ app, home, request }) => {
      const { state, as } = jsonBody(request, pretendBody);
      return pretendTry(app, home, state, as);
    },
  },
  {
    method: "POST",
    path: "/parent/try/answers",
    who: "parent",
    run: ({ app, home, request }) => {
      const query = parse(answerQuery, request.query);
      const state = parse(tryState, request.query.state);
      return answerTry(app, home, state, {
        roundId: state.id,
        answerId: query.clientId,
        turn: query.turn,
        wording: query.wording === "1" ? 1 : 0,
        thinkMs: query.thinkMs,
        given: given(request),
      });
    },
  },
  // What the parent has to say about the game.
  {
    method: "GET",
    path: "/parent/notes",
    who: "parent",
    run: async ({ home }) => ({ notes: await listNotes(home) }),
  },
  {
    method: "POST",
    path: "/parent/notes",
    who: "parent",
    run: ({ app, home, request }) =>
      addNote(app, home, jsonBody(request, noteBody)),
  },
  {
    method: "POST",
    path: "/parent/notes/:id/clip",
    who: "parent",
    run: ({ app, home, ids, request }) =>
      addNoteClip(app, home, ids[0], request.body),
  },
  {
    method: "GET",
    path: "/parent/notes/:id/clip",
    who: "parent",
    run: ({ app, home, ids }) => readNoteClip(app, home, ids[0]),
  },
  {
    method: "DELETE",
    path: "/parent/notes/:id",
    who: "parent",
    run: ({ app, home, ids }) => deleteNote(app, home, ids[0]),
  },
  {
    method: "POST",
    path: "/parent/pair-code",
    who: "parent",
    run: ({ app, home }) => createPairCode(app, home),
  },
  {
    method: "GET",
    path: "/parent/devices",
    who: "parent",
    run: async ({ home }) => ({ devices: await listDevices(home) }),
  },
  {
    method: "DELETE",
    path: "/parent/devices/:id",
    who: "parent",
    run: async ({ home, ids }) => {
      await home.devices.doc(ids[0]).delete();
    },
  },
];

export type { ApiResponse };
