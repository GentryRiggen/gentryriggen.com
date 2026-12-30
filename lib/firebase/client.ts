import type { FirebaseApp } from "firebase/app";
import { parseGameEvent, type GameEvent } from "@/lib/analytics/gameEvents";
import type { PageviewDoc } from "@/lib/analytics/types";
import type { BattleRecord } from "@/lib/hardpoint/telemetry/record";
import type { DayStats } from "@/lib/hardpoint/telemetry/rollup";
import type { SeasonGame, SeasonInfo } from "@/lib/leaderboard/season";
import type { AdminBoardRow, AdminDuelDeck } from "./adminBoard";
import { browserEnv, isRealBrowser } from "./appCheck";
import { firebaseConfig } from "./config";
import { signInWithCode, type SignInResult } from "./mfa";

export type { SignInResult } from "./mfa";

/**
 * Only used by /admin and /dunno/parent; public pages talk to Firestore over REST instead.
 */

export interface AuthUser {
  uid: string;
  email: string | null;
}

/** Firestore rejects any query `limit` above 10,000, so that is the ceiling. */
export const FIRESTORE_MAX_LIMIT = 10_000;
export const MAX_DOCS = FIRESTORE_MAX_LIMIT;

let appPromise: Promise<FirebaseApp> | null = null;

/**
 * App Check for the SDK path (real browsers only: no dev, e2e, localhost or
 * automation). Failure must never block /admin, so errors are swallowed.
 */
async function initAppCheck(app: FirebaseApp): Promise<void> {
  const siteKey = firebaseConfig.recaptchaSiteKey;
  if (!siteKey || !isRealBrowser(browserEnv())) return;
  try {
    const { initializeAppCheck, ReCaptchaEnterpriseProvider } =
      await import("firebase/app-check");
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch {
    // Fail open: the admin dashboard works without App Check.
  }
}

function getApp(): Promise<FirebaseApp> {
  appPromise ??= import("firebase/app").then(async (appMod) => {
    const existing = appMod.getApps()[0];
    if (existing) return existing;
    const app = appMod.initializeApp(firebaseConfig);
    await initAppCheck(app);
    return app;
  });
  return appPromise;
}

async function authModule() {
  const [app, mod] = await Promise.all([getApp(), import("firebase/auth")]);
  return { mod, auth: mod.getAuth(app) };
}

/** Subscribes to auth changes; resolves to the unsubscribe function. */
export async function watchAuth(
  onChange: (user: AuthUser | null) => void
): Promise<() => void> {
  const { mod, auth } = await authModule();
  return mod.onAuthStateChanged(auth, (user) =>
    onChange(user ? { uid: user.uid, email: user.email } : null)
  );
}

/** Signs in; the result asks for an authenticator code when one is set up. */
export async function signInWithEmail(
  email: string,
  password: string
): Promise<SignInResult> {
  const { mod, auth } = await authModule();
  return signInWithCode(mod, auth, email, password);
}

export async function signOutUser(): Promise<void> {
  const { mod, auth } = await authModule();
  await mod.signOut(auth);
}

/**
 * The signed-in user's Firebase ID token, or null when nobody is signed in.
 * `force` skips the cached token.
 */
export async function getIdToken(force = false): Promise<string | null> {
  const { auth } = await authModule();
  await auth.authStateReady();
  const user = auth.currentUser;
  return user ? user.getIdToken(force) : null;
}

/**
 * The same token with the moment the password was last typed, for a server that
 * wants it fresh. null when nobody is signed in.
 */
export async function getSignedIn(): Promise<{
  token: string;
  signedInAt: number;
} | null> {
  const { auth } = await authModule();
  await auth.authStateReady();
  const result = await auth.currentUser?.getIdTokenResult();
  if (!result) return null;
  return { token: result.token, signedInAt: Date.parse(result.authTime) };
}

export interface PageviewsResult {
  docs: PageviewDoc[];
  /** True when the fetch hit MAX_DOCS, so the oldest views are missing. */
  truncated: boolean;
}

export async function fetchPageviews(
  sinceMs: number,
  max: number = MAX_DOCS
): Promise<PageviewsResult> {
  const [app, fs] = await Promise.all([getApp(), import("firebase/firestore")]);
  const db = fs.getFirestore(app);
  const snapshot = await fs.getDocs(
    fs.query(
      fs.collection(db, "pageviews"),
      fs.where("ts", ">=", fs.Timestamp.fromMillis(sinceMs)),
      fs.orderBy("ts", "desc"),
      fs.limit(max)
    )
  );
  const docs: PageviewDoc[] = [];
  for (const d of snapshot.docs) {
    const data = d.data();
    const strings = [
      data.site,
      data.path,
      data.ref,
      data.device,
      data.browser,
      data.os,
      data.screen,
      data.tz,
      data.vid,
    ];
    // Skip malformed docs instead of crashing the whole dashboard.
    if (
      !(data.ts instanceof fs.Timestamp) ||
      strings.some((v) => typeof v !== "string")
    ) {
      continue;
    }
    docs.push({
      site: data.site,
      path: data.path,
      ref: data.ref,
      device: data.device,
      browser: data.browser,
      os: data.os,
      screen: data.screen,
      tz: data.tz,
      vid: data.vid,
      ts: data.ts.toDate(),
    });
  }
  return { docs, truncated: snapshot.size >= max };
}

export interface GameEventsResult {
  events: GameEvent[];
  /** True when the fetch hit the cap, so the oldest events are missing. */
  truncated: boolean;
}

/** Days of gameplay events the dashboard loads unless told otherwise. */
export const GAME_EVENT_DAYS = 30;
/** Enough for a busy month; a warning shows if it is ever reached. */
export const GAME_EVENT_LIMIT = 5000;

/**
 * Gameplay events from the last `days` UTC days (today included), newest day
 * first. Queries by `day` only, so no other field needs an index. Malformed
 * docs are skipped.
 */
export async function fetchGameEvents(
  days: number = GAME_EVENT_DAYS,
  max: number = GAME_EVENT_LIMIT,
  now: Date = new Date()
): Promise<GameEventsResult> {
  const [app, fs] = await Promise.all([getApp(), import("firebase/firestore")]);
  const db = fs.getFirestore(app);
  const firstDay = new Date(now.getTime() - (days - 1) * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const snapshot = await fs.getDocs(
    fs.query(
      fs.collection(db, "gameEvents"),
      fs.where("day", ">=", firstDay),
      fs.orderBy("day", "desc"),
      fs.limit(Math.min(max, MAX_DOCS))
    )
  );
  const events: GameEvent[] = [];
  for (const d of snapshot.docs) {
    const event = parseGameEvent(d.data());
    if (event) events.push(event);
  }
  return { events, truncated: snapshot.size >= max };
}

export interface HardpointBattlesResult {
  records: BattleRecord[];
  /** Days that hit the per-day cap, newest first: some of their battles are missing. */
  cappedDays: string[];
  /** Docs skipped because they didn't parse. */
  skipped: number;
}

/**
 * The most battles read for one UTC day. Each day is its own query, so a
 * day flooded with forged records can't crowd the others out; 90 days at
 * the cap is 27,000 reads, a few cents, and a real day is far below it.
 */
export const HARDPOINT_BATTLES_PER_DAY = 300;

/** The last `days` UTC days up to `now`, newest first, as YYYY-MM-DD. */
export function recentDays(days: number, now: Date = new Date()): string[] {
  return Array.from({ length: Math.max(0, days) }, (_, i) =>
    new Date(now.getTime() - i * 86_400_000).toISOString().slice(0, 10)
  );
}

/**
 * Hardpoint battle records (0.81.0) from the last `days` UTC days, newest
 * day first: one query per day by `day` alone (its automatic index), at
 * most `perDay` each, all in parallel. Every doc goes through
 * `parseRecord` (stored docs are anyone's writes): what doesn't parse is
 * skipped.
 */
export async function fetchHardpointBattles(
  days: number = GAME_EVENT_DAYS,
  perDay: number = HARDPOINT_BATTLES_PER_DAY,
  now: Date = new Date()
): Promise<HardpointBattlesResult> {
  const [app, fs, { parseRecord }] = await Promise.all([
    getApp(),
    import("firebase/firestore"),
    import("@/lib/hardpoint/telemetry/record"),
  ]);
  const db = fs.getFirestore(app);
  const limit = Math.min(perDay, MAX_DOCS);
  const dayList = recentDays(days, now);
  const snapshots = await Promise.all(
    dayList.map((day) =>
      fs.getDocs(
        fs.query(
          fs.collection(db, "hpBattles"),
          fs.where("day", "==", day),
          fs.limit(limit)
        )
      )
    )
  );
  const records: BattleRecord[] = [];
  const cappedDays: string[] = [];
  let skipped = 0;
  snapshots.forEach((snapshot, i) => {
    if (snapshot.size >= limit) cappedDays.push(dayList[i]);
    for (const d of snapshot.docs) {
      const record = parseRecord(d.data());
      if (record) records.push(record);
      else skipped += 1;
    }
  });
  return { records, cappedDays, skipped };
}

export interface HardpointStatsResult {
  /** The days the nightly roll-up has written, newest first. */
  days: DayStats[];
  /** Docs that didn't parse (another roll-up version, or damaged). */
  skipped: number;
}

/**
 * The nightly roll-up's daily totals (`hpStats`, 0.83.0) for the last
 * `days` UTC days, newest first: one small doc a day, written only by the
 * roll-up job, each checked by `parseDayStats` all the same.
 */
export async function fetchHardpointStats(
  days: number = GAME_EVENT_DAYS,
  now: Date = new Date()
): Promise<HardpointStatsResult> {
  const [app, fs, { parseDayStats, STATS_COLLECTION }] = await Promise.all([
    getApp(),
    import("firebase/firestore"),
    import("@/lib/hardpoint/telemetry/rollup"),
  ]);
  const db = fs.getFirestore(app);
  const dayList = recentDays(days, now);
  const snapshot = await fs.getDocs(
    fs.query(
      fs.collection(db, STATS_COLLECTION),
      fs.where("day", ">=", dayList[dayList.length - 1] ?? "9999-12-31"),
      fs.orderBy("day", "desc"),
      fs.limit(Math.max(1, days + 1))
    )
  );
  const parsed: DayStats[] = [];
  let skipped = 0;
  for (const d of snapshot.docs) {
    const stats = parseDayStats(d.data());
    if (stats && stats.day === d.id) parsed.push(stats);
    else skipped += 1;
  }
  return { days: parsed, skipped };
}

export type { AdminBoardRow, AdminDuelDeck } from "./adminBoard";

/** Firestore plus the admin board operations, loaded on first use. */
async function adminBoard() {
  const [app, fs, ops] = await Promise.all([
    getApp(),
    import("firebase/firestore"),
    import("./adminBoard"),
  ]);
  return { db: fs.getFirestore(app), ops };
}

/** The game's current season (missing doc → season 1, no start date). */
export async function fetchAdminSeason(game: SeasonGame): Promise<SeasonInfo> {
  const { db, ops } = await adminBoard();
  return ops.readSeason(db, game);
}

/**
 * Transaction: reads seasons/{game}; if its number (1 when missing) is not
 * `expected` (the season the admin saw), throws without writing; else writes
 * expected + 1 with startedAt serverTimestamp. Returns the new number.
 */
export async function startNewSeason(
  game: SeasonGame,
  expected: number
): Promise<number> {
  const { db, ops } = await adminBoard();
  return ops.startSeason(db, game, expected);
}

/** Top 50 of a season: plane by score, ship by total stars. Show as text. */
export async function fetchAdminBoard(
  game: SeasonGame,
  season: number
): Promise<AdminBoardRow[]> {
  const { db, ops } = await adminBoard();
  return ops.readBoard(db, game, season);
}

export async function deleteBoardEntry(
  game: SeasonGame,
  season: number,
  uid: string
): Promise<void> {
  const { db, ops } = await adminBoard();
  await ops.deleteEntry(db, game, season, uid);
}

/**
 * One batch: ban doc + delete uid from every season 1..current of both games
 * + planeDaily from two days ago through tomorrow (UTC, by this browser's
 * clock). Deleting a missing doc is fine.
 */
export async function banAndDeleteEverywhere(uid: string): Promise<void> {
  const { db, ops } = await adminBoard();
  await ops.banEverywhere(db, uid);
}

/** updateDoc({ nickname, updatedAt }); the rules allow nothing else. */
export async function renameBoardEntry(
  game: SeasonGame,
  season: number,
  uid: string,
  nickname: string
): Promise<void> {
  const { db, ops } = await adminBoard();
  await ops.renameEntry(db, game, season, uid, nickname);
}

/** Whether the board is hidden from players (missing or bad doc → hidden). */
export async function fetchAdminBoardHidden(game: "plane"): Promise<boolean> {
  const { db, ops } = await adminBoard();
  return ops.readBoardHidden(db, game);
}

export async function setBoardHidden(
  game: "plane",
  hidden: boolean
): Promise<void> {
  const { db, ops } = await adminBoard();
  await ops.writeBoardHidden(db, game, hidden);
}

/** Decks shared for Hardpoint duels, the latest changed first. */
export async function fetchDuelDecks(): Promise<AdminDuelDeck[]> {
  const { db, ops } = await adminBoard();
  return ops.readDuelDecks(db);
}

export async function removeDuelDeck(
  id: string,
  isBanned: boolean
): Promise<void> {
  const { db, ops } = await adminBoard();
  await (isBanned ? ops.banDuelDeck(db, id) : ops.deleteDuelDeck(db, id));
}
