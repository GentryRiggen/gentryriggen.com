import { createServer, type IncomingMessage } from "node:http";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { z } from "zod";
import type { Services } from "@/lib/quiz/api";
import { SKILLS } from "@/lib/quiz/curriculum";
import { LOCAL_PORT } from "@/lib/quiz/localPort";
import type { Level, Levels } from "@/lib/quiz/types";
import { ADMIN_UID, HOME } from "../src/auth";
import { DEADLINE_MS } from "../src/budget";
import { inTime, memoryClips } from "../src/clips";
import { family, type App } from "../src/db";
import { bodyOf, gated } from "../src/gate";
import { consoleLog } from "../src/log";
import { createPairCode } from "../src/pairing";
import { current } from "../src/play";
import { respond } from "../src/respond";
import { isSilent, samplesOf } from "../src/wav";

// npm run quiz:dev: the whole function at home, with everything outside it made
// up. It is never bundled into what runs at Google, it only starts beside an
// emulator on this machine, and only this machine can reach it.

const emulator = process.env.FIRESTORE_EMULATOR_HOST ?? "";
if (
  process.env.K_SERVICE ||
  !/^(127\.0\.0\.1|localhost|\[?::1\]?):\d+$/.test(emulator)
) {
  console.error("Only for this machine, with its emulator: npm run quiz:dev");
  process.exit(1);
}

const PORT = Number(process.env.QUIZ_DEV_PORT ?? LOCAL_PORT);
const ADMIN_TOKEN = "dev-admin";

const admin = initializeApp({ projectId: "demo-quiz" });
const db = getFirestore(admin, "quiz");
db.settings({ ignoreUndefinedProperties: true });
const home = family(db, HOME);

type Judged = Awaited<ReturnType<Services["judge"]>>;

/** What POST /dev/next takes. null: that machine fails. */
const script = z.strictObject({
  heard: z.array(z.string().nullable()).default([]),
  judged: z
    .array(
      z
        .strictObject({
          verdict: z.enum(["right", "close", "wrong", "unclear", "dont_know"]),
          reason: z.string().default("Scripted"),
          tellGrownUp: z.boolean().default(false),
        })
        .nullable()
    )
    .default([]),
});
let heard: (string | null)[] = [];
let judged: (Judged | null)[] = [];
/** Said when nothing is scripted: the right answer to what was last asked. */
let rightWords = "";

async function rightAnswer(roundId: string) {
  const round = (await home.rounds.doc(roundId).get()).data();
  const now = round && current(roundId, round);
  if (!now) return {};
  const { expected, choices, passage } = now.ask;
  switch (expected.kind) {
    case "tap":
      return {
        tapped: choices!.find(({ label }) => label === expected.answer)!.id,
      };
    case "readAloud":
      return { words: passage! };
    case "number":
      return { words: String(expected.value) };
    default:
      return { words: expected.accept[0] };
  }
}

/** Whatever the topic: five questions, and nothing against any of them. */
const written = [
  ["Why do ships need a lighthouse at night?", "The rocks are hard to see."],
  ["What could happen if the light went out?", "A ship could hit the rocks."],
  ["Why is the light up so high?", "Then ships far away can see it."],
  ["Why does each light blink its own way?", "Sailors can tell which it is."],
  ["Who kept the light going long ago?", "A keeper who lived there."],
].map(([say, answer]) => ({
  kind: "open",
  say,
  otherWay: `Tell me this. ${say}`,
  hint: "Think of a ship in the dark, close to the rocks.",
  answer,
  about: "lighthouses",
  page: answer,
  doodle: "boat",
  accept: [answer],
  mustInclude: `Means the same as: ${answer}`,
  commonMistakes: ["to look nice"],
  number: 0,
  choices: [],
  rightChoice: "",
}));
const byN = (one: object) => written.map((_, i) => ({ n: i + 1, ...one }));
/** One for each thing Claude is asked for. The schema says which it is. */
const CLAUDE: unknown[] = [
  { declined: "", title: "Lighthouses", questions: written },
  { answers: byN({ answer: "By quiz:dev", doubt: "" }) },
  { same: byN({ isSame: true }) },
];

const app: App = {
  db,
  clips: inTime(memoryClips()),
  services: {
    warm: async () => {},
    async transcribe(wav) {
      if (heard.length === 0) return isSilent(samplesOf(wav)) ? "" : rightWords;
      const words = heard.shift()!;
      if (words === null) throw new Error("Scripted");
      return words;
    },
    async judge() {
      const next = judged.shift();
      if (next === null) throw new Error("Scripted");
      // Code already knows every right answer that is said here.
      return (
        next ?? { verdict: "wrong", reason: "By quiz:dev", tellGrownUp: false }
      );
    },
  },
  async claude({ schema }) {
    for (const reply of CLAUDE) {
      const { success, data } = schema.safeParse(reply);
      if (success) return data;
    }
    throw new Error("Scripted");
  },
  async verifyToken(token) {
    if (token !== ADMIN_TOKEN) throw new Error("no");
    return {
      uid: ADMIN_UID,
      auth_time: Math.floor(Date.now() / 1000) - 60,
      firebase: { sign_in_provider: "password" },
    };
  },
  // Nobody: no key has an empty fingerprint.
  readerKeySha: "",
  now: Date.now,
  random: Math.random,
  log: consoleLog,
  deadlineMs: DEADLINE_MS,
  isLocal: true,
};

/** /dev/...: only here, never in the function. undefined: not one of ours. */
async function control(request: IncomingMessage) {
  const [, dev, what, id] = (request.url ?? "").split("?")[0].split("/");
  if (dev !== "dev") return undefined;
  if (request.method === "POST" && what === "next") {
    const next = script.parse(JSON.parse(bodyOf(request).toString() || "{}"));
    heard = next.heard;
    judged = next.judged;
    return {};
  }
  if (request.method === "GET" && what === "right" && id) {
    return rightAnswer(id);
  }
  throw new Error("POST /dev/next, or GET /dev/right/:roundId");
}

const server = createServer(
  gated({ isLocal: true, log: consoleLog }, async (request, response) => {
    const send = (status: number, body: object) =>
      response
        .writeHead(status, { "Content-Type": "application/json" })
        .end(JSON.stringify(body));
    try {
      const mine = await control(request);
      if (mine) return void send(200, mine);
      const roundId = /^\/rounds\/([\w-]+)\/answers/.exec(request.url ?? "");
      if (roundId) rightWords = (await rightAnswer(roundId[1])).words ?? "";
      await respond(app, request, response);
    } catch (error) {
      send(400, { error: String(error) });
    }
  })
);

const levelsAt = (level: Level) =>
  Object.fromEntries(
    Object.keys(SKILLS).map((skill) => [skill, level])
  ) as Levels;

async function main() {
  const createdAt = Date.now();
  await home.kids.doc("dev-robin").set({
    name: "Robin",
    color: "teal",
    levels: levelsAt(1),
    createdAt,
    roundId: null,
  });
  await home.kids.doc("dev-sky").set({
    name: "Sky",
    color: "purple",
    levels: levelsAt(5),
    createdAt: createdAt + 1,
    roundId: null,
  });
  const { code } = await createPairCode(app, home);
  server.listen(PORT, "127.0.0.1", () => {
    console.log(`
The quiz's function, all made up:  http://127.0.0.1:${PORT}
Pairing code (once, 10 minutes):   ${code}
The parent's token:                ${ADMIN_TOKEN}
Another code:   curl -X POST -H 'Authorization: Bearer ${ADMIN_TOKEN}' http://127.0.0.1:${PORT}/parent/pair-code
A recording with sound in it is heard as the right answer. To script the next:
  curl http://127.0.0.1:${PORT}/dev/next -d '{"heard":["a purple elephant"],"judged":[{"verdict":"close"}]}'
The right answer to what a round asks:  GET /dev/right/<roundId>
`);
  });
}
void main();
// However the emulator was stopped, this goes with it and frees the port.
setInterval(() => {
  fetch(`http://${emulator}`).catch(() => process.exit(0));
}, 2000).unref();
