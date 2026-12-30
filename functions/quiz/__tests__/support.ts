import { deleteApp, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import type { RoundView, Services } from "@/lib/quiz/api";
import { questionById, SKILLS } from "@/lib/quiz/curriculum";
import type { Level, Levels, SkillId } from "@/lib/quiz/types";
import { handle } from "../src/app";
import { ADMIN_UID, HOME } from "../src/auth";
import type { AskIt } from "../src/claude";
import { inTime, type Clips } from "../src/clips";
import {
  family,
  sha256,
  type App,
  type Claims,
  type RoundDoc,
  type StoredItem,
} from "../src/db";
import { consoleLog } from "../src/log";
import { current } from "../src/play";

// A pretend project in the emulator, a pretend bucket, and pretend services.
// Names here are made up.

const HOST = process.env.FIRESTORE_EMULATOR_HOST;
if (!HOST) throw new Error("Run these with npm run test:quiz");
const PROJECT = "demo-quiz";
const admin = initializeApp({ projectId: PROJECT });
export const db = getFirestore(admin, "quiz");
db.settings({ ignoreUndefinedProperties: true });
export const home = family(db, HOME);
export const close = () => deleteApp(admin);

export const clearDb = () =>
  fetch(
    `http://${HOST}/emulator/v1/projects/${PROJECT}/databases/quiz/documents`,
    { method: "DELETE" }
  );

export class FakeClips implements Clips {
  files = new Map<string, Buffer>();
  save = async (path: string, wav: Buffer) => {
    this.files.set(path, wav);
  };
  read = async (path: string) => this.files.get(path) ?? null;
  remove = async (path: string) => {
    this.files.delete(path);
  };
  // Two at a time, as a bucket gives them page by page.
  list = async (prefix: string) =>
    Array.from(this.files.keys())
      .filter((path) => path.startsWith(prefix))
      .slice(0, 2);
}

/** A question of a round, not asked yet. */
export function newItem(
  questionId: string,
  change: Partial<StoredItem> = {}
): StoredItem {
  const question = questionById(questionId);
  return {
    questionId,
    wording: 0,
    stage: { at: "ask", tries: 0 },
    unclear: 0,
    failures: 0,
    listen: false,
    isRedo: false,
    skill: questionId.replace(/-\d.*/, "") as SkillId,
    answer: question?.answer ?? "It was explained.",
    ...change,
  };
}

/** How long the bucket gets, here. */
export const BUCKET_MS = 200;

export const ADMIN_TOKEN = "header.admin.signature";
export const READER = `reader.${"r".repeat(43)}`;
export const KID = "kid-one-00000001";
export const NAME = "Zebulon";

export const levelsAt = (level: Level | null) =>
  Object.fromEntries(
    Object.keys(SKILLS).map((skill) => [skill, level])
  ) as Levels;

export interface Reply {
  status: number;
  headers: Record<string, string>;
  // Tests look inside freely.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
}

/** One quiz to test against, with a clock that only moves when told. */
export class Bench {
  clips = new FakeClips();
  time = Date.UTC(2030, 0, 15, 12);
  transcribe = jest.fn<Promise<string>, [Buffer]>(async () => "three");
  judge = jest.fn<ReturnType<Services["judge"]>, Parameters<Services["judge"]>>(
    async () => ({ verdict: "right", reason: "Fine", tellGrownUp: false })
  );
  warm = jest.fn(async () => {});
  /** Claude, writing and checking sets. It fails until a test says what. */
  claude = jest.fn<Promise<unknown>, [Parameters<AskIt>[0]]>(async () => {
    throw new Error("no Claude here");
  });
  claims: Claims = {
    uid: ADMIN_UID,
    auth_time: this.time / 1000 - 60,
    firebase: { sign_in_provider: "password" },
  };
  app: App = {
    db,
    clips: inTime(this.clips, BUCKET_MS),
    services: {
      transcribe: this.transcribe,
      judge: this.judge,
      warm: this.warm,
    },
    claude: this.claude as AskIt,
    verifyToken: async (token) => {
      if (token !== ADMIN_TOKEN) throw new Error("no");
      return this.claims;
    },
    readerKeySha: sha256(READER),
    now: () => this.time,
    random: Math.random,
    log: consoleLog,
    deadlineMs: 5000,
    isLocal: false,
  };
  key = "";
  private sent = 0;

  /** Time goes by, and the parent signs in again. */
  pass(ms: number) {
    this.time += ms;
    this.claims.auth_time = this.time / 1000 - 60;
  }

  /** The iPad paired the real way, and one child. */
  async setUp() {
    const { body } = await this.parent("POST", "/parent/pair-code");
    const reply = await this.call("POST", "/pair", {
      json: { code: body.code },
    });
    this.key = reply.body.deviceKey;
    await home.kids.doc(KID).set({
      name: NAME,
      color: "teal",
      levels: levelsAt(1),
      createdAt: this.time,
      roundId: null,
    });
  }

  async call(
    method: string,
    path: string,
    more: {
      token?: string;
      json?: unknown;
      wav?: Buffer;
      contentType?: string;
      origin?: string;
    } = {}
  ): Promise<Reply> {
    const [pathname, search = ""] = path.split("?");
    const { token, json, wav, origin } = more;
    const reply = await handle(this.app, {
      method,
      path: pathname,
      query: Object.fromEntries(new URLSearchParams(search)),
      origin,
      authorization: token === undefined ? undefined : `Bearer ${token}`,
      contentType: more.contentType ?? (wav ? "audio/wav" : "application/json"),
      body: wav ?? Buffer.from(json === undefined ? "" : JSON.stringify(json)),
    });
    return reply as Reply;
  }

  parent = (method: string, path: string, json?: unknown) =>
    this.call(method, path, { token: ADMIN_TOKEN, json });

  ipad = (method: string, path: string, json?: unknown) =>
    this.call(method, path, { token: this.key, json });

  /**
   * A round with just these questions, ready to play. It ends with them, unless
   * `finale: undefined` lets Dunno show his own work after.
   */
  async openRound(
    ids: string[],
    change: Partial<RoundDoc> = {}
  ): Promise<RoundView> {
    const ref = home.rounds.doc();
    await ref.set({
      kidId: KID,
      status: "open",
      items: ids.map((questionId) => newItem(questionId)),
      playing: ids.map((_, place) => place),
      go: 0,
      turn: 0,
      lessons: 0,
      feedback: null,
      lead: null,
      asked: null,
      pending: null,
      changed: {},
      concerns: [],
      listens: [],
      seenFlags: [],
      createdAt: this.time,
      sentAt: null,
      approvedAt: null,
      finale: { questionId: "", at: "done" },
      ...change,
    });
    await home.kids.doc(KID).update({ roundId: ref.id });
    return this.view();
  }

  async view(): Promise<RoundView> {
    return (await this.ipad("GET", `/kids/${KID}/round`)).body.round;
  }

  answer(
    round: RoundView,
    given: object | Buffer | string,
    more: { clientId?: string; turn?: number; query?: string } = {}
  ): Promise<Reply> {
    this.sent += 1;
    const id = more.clientId ?? `client-id-${1_000_000 + this.sent}`;
    const turn = more.turn ?? round.turn;
    const path = `/rounds/${round.id}/answers?turn=${turn}&clientId=${id}&ms=900${more.query ?? "&wording=0&thinkMs=1500"}`;
    const body =
      typeof given === "string"
        ? { json: { typed: given } }
        : Buffer.isBuffer(given)
          ? { wav: given }
          : { json: given };
    return this.call("POST", path, { token: this.key, ...body });
  }

  /** Answers whatever is asked: by tap, or by typing or saying `words`. */
  async play(
    round: RoundView,
    how: "right" | "wrong" | { dontKnow: true }
  ): Promise<RoundView> {
    if (typeof how === "object") return this.ok(this.answer(round, how));
    if (round.ask!.isTap) {
      const id = await tapId(round, how === "right");
      return this.ok(this.answer(round, { tapped: id }));
    }
    this.judge.mockResolvedValue({
      verdict: how,
      reason: "Judged",
      tellGrownUp: false,
    });
    if (round.ask!.isReadAloud) {
      this.transcribe.mockResolvedValueOnce(
        how === "right" ? round.ask!.passage! : "bananas and custard for tea"
      );
      return this.ok(this.answer(round, wav(1)));
    }
    return this.ok(this.answer(round, "purple elephants everywhere"));
  }

  async ok(reply: Promise<Reply>): Promise<RoundView> {
    const { status, body } = await reply;
    if (status !== 200) throw new Error(`${status} ${body.error}`);
    return body.round;
  }
}

/** The id to tap to be right, or to be wrong, worked out from the database. */
export async function tapId(round: RoundView, isRight: boolean) {
  const doc = (await home.rounds.doc(round.id).get()).data()!;
  const { expected, choices } = current(round.id, doc)!.ask;
  if (expected.kind !== "tap") throw new Error("Not a tap");
  return choices!.find(({ label }) => (label === expected.answer) === isRight)!
    .id;
}

/** Quiet 16 kHz mono 16-bit sound, with a header that can be spoiled. */
export function wav(seconds: number, rate = 16_000, channels = 1): Buffer {
  const data = Buffer.alloc(Math.round(seconds * rate) * 2 * channels);
  const head = Buffer.alloc(44);
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(channels, 22);
  head.writeUInt32LE(rate, 24);
  head.writeUInt32LE(rate * 2 * channels, 28);
  head.writeUInt16LE(2 * channels, 32);
  head.writeUInt16LE(16, 34);
  head.write("data", 36);
  head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

/** The same with a hum in it: how loud, from 0 to 1, and for how long. */
export function tone(seconds: number, level: number, lasts = seconds): Buffer {
  const sound = wav(seconds);
  for (let i = 0; i < Math.round(lasts * 16_000); i += 1) {
    const value = Math.sin((i / 16_000) * 2 * Math.PI * 220) * level;
    sound.writeInt16LE(Math.round(value * 32_767), 44 + i * 2);
  }
  return sound;
}

/** Set up before each test, and quiet unless a test listens to the log. */
export function newBench(): { readonly bench: Bench; logged: () => string } {
  let bench: Bench;
  let lines: string[] = [];
  beforeEach(async () => {
    lines = [];
    for (const method of ["log", "info", "warn", "error"] as const) {
      jest.spyOn(console, method).mockImplementation((...args) => {
        lines.push(args.map(String).join(" "));
      });
    }
    await clearDb();
    bench = new Bench();
    await bench.setUp();
  });
  afterEach(() => jest.restoreAllMocks());
  afterAll(close);
  return {
    get bench() {
      return bench;
    },
    logged: () => lines.join("\n"),
  };
}
