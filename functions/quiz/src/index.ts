import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { onRequest } from "firebase-functions/v2/https";
import { READER_KEY_SHA } from "./auth";
import { DEADLINE_MS, MACHINE } from "./budget";
import { claudeJudge, claudeWriter } from "./claude";
import { bucketClips, inTime, memoryClips } from "./clips";
import type { App } from "./db";
import { installGate } from "./gate";
import { consoleLog } from "./log";
import { respond } from "./respond";
import { hearing } from "./transcribe";

// The web server around this is made after this file is read. In production it
// sends no stack traces.
process.env.NODE_ENV ??= "production";

const BUCKET = "gentryriggen-quiz-audio";

/** Cloud Run sets K_SERVICE, and nothing else does. */
const isAtGoogle = Boolean(process.env.K_SERVICE);
const isLocal = !isAtGoogle && Boolean(process.env.FIRESTORE_EMULATOR_HOST);
// An emulator believes any token. The real thing must never talk to one.
const emulators = Object.keys(process.env).filter(
  (name) => name.endsWith("_EMULATOR_HOST") && process.env[name]
);
if (isAtGoogle && emulators.length > 0) {
  throw new Error(`Not at Google with ${emulators.join(" and ")} set`);
}
installGate({ isLocal, log: consoleLog });

let app: App | undefined;

// Google's own token, for the transcriber that needs one.
const ears = hearing(async () => {
  if (!isAtGoogle) throw new Error("Only at Google");
  const { credential } = getApps()[0].options;
  return (await credential!.getAccessToken()).access_token;
});
// As soon as there is an instance, and once in its life. If it fails, the
// first recording tries again and says so in the log.
if (isAtGoogle) ears.warm().catch(() => undefined);

function connect(): App {
  // Anywhere else, only an emulator will do.
  if (!isAtGoogle && !isLocal) {
    throw new Error("Run this at Google, or with the emulators");
  }
  const projectId = isLocal ? "demo-quiz" : "gentryriggen";
  const admin = getApps()[0] ?? initializeApp({ projectId });
  const db = getFirestore(admin, "quiz");
  db.settings({ ignoreUndefinedProperties: true });
  return {
    db,
    // At home nothing is kept anywhere, and the real bucket isn't reached for.
    clips: isLocal
      ? memoryClips()
      : inTime(bucketClips(getStorage(admin).bucket(BUCKET))),
    services: {
      ...ears,
      judge: claudeJudge(process.env.QUIZ_OPENROUTER_KEY),
    },
    claude: claudeWriter(process.env.QUIZ_OPENROUTER_KEY),
    // Without the check for a revoked sign-in: that asks Firebase Auth about
    // the user, and quiz-api has no role there. The 12 hours stand in for it.
    verifyToken: (token) => getAuth(admin).verifyIdToken(token),
    readerKeySha: READER_KEY_SHA,
    now: Date.now,
    random: Math.random,
    log: consoleLog,
    deadlineMs: DEADLINE_MS,
    isLocal,
  };
}

/**
 * The quiz's one way in. scripts/quiz/deploy.sh sets these for real, as gcloud
 * doesn't read them: change both together.
 */
export const quiz = onRequest(
  {
    region: "us-central1",
    ...MACHINE,
    secrets: ["QUIZ_OPENROUTER_KEY"],
  },
  async (request, response) => {
    app ??= connect();
    await respond(app, request, response);
  }
);
