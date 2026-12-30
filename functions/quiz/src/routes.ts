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
import { levelSchema, skillIdSchema, type Levels } from "@/lib/quiz/types";
import { answer } from "./answers";
import { boatQuery, readBoat, readGrownBoat } from "./boat";
import type { App, Family } from "./db";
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
import { currentRound, startRound } from "./rounds";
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
    // The ink they picked for Dunno. The only thing about a child that an iPad
    // may change.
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
    run: async ({ app, home, ids }) => ({
      round: await startRound(app, home, ids[0]),
    }),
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
      await review(app, home, ids[0], jsonBody(request, reviewBody));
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
      const { kidId, not } = jsonBody(request, dealBody);
      return dealTry(app, home, kidId, not);
    },
  },
  {
    method: "POST",
    path: "/parent/try/show",
    who: "parent",
    run: async ({ app, request }) =>
      showTry(app, jsonBody(request, tryStateSchema)),
  },
  {
    method: "POST",
    path: "/parent/try/pretend",
    who: "parent",
    run: async ({ app, request }) => {
      const { state, as } = jsonBody(request, pretendBody);
      return pretendTry(app, state, as);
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
