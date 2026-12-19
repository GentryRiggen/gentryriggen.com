"use client";

import { useSyncExternalStore } from "react";
import {
  type Bundle,
  type CloudGame,
  gameFingerprint,
  parseBundle,
  bundleText,
} from "@/lib/account/cloudGame";
import {
  newWriteId,
  readCloudSave,
  withWrite,
  writeCloudSave,
} from "@/lib/account/cloudSave";
import { decide } from "@/lib/account/decide";
import { adoptOnDevice, backUp, readDevice } from "@/lib/account/deviceSave";
import { syncKey, PLAYER_AUTH_KEY } from "@/lib/account/keys";
import type { CloudSlug } from "@/lib/account/games";
import { hasOwn } from "@/lib/game-kit/compat";
import { type AuthSession, dropCachedToken } from "@/lib/leaderboard/auth";
import {
  accountDeps,
  currentAccount,
  getPlayerSession,
  isAccountOnline,
} from "./accountStore";

/**
 * Keeps one game's save on this device and in the account the same (every
 * game but Hardpoint, which has its own). The game's keys are read straight
 * from storage, so a game needs no change to how it saves: it registers its
 * keys (`CloudGame`) and mounts `useCloudSave`. The account's game replaces
 * this device's through `adoptOnDevice` and a reload. Nothing here throws.
 */

export type CloudStatus =
  | "idle"
  | "saving"
  | "saved"
  | "offline"
  /** The account's game is from a newer build: update this one first. */
  | "update"
  /** Bigger than the account takes: kept on this device only. */
  | "tooBig";

/** What this device last had in common with the account, per game. */
export interface SyncRecord {
  uid: string;
  rev: number;
  /** `gameFingerprint` of the game at `rev`. */
  base: string | null;
  /** The account's list of writes at `rev`. */
  wrote: string;
  /** The last write sent and not yet heard about. */
  sent: { base: string; rev: number; id: string } | null;
  /** When the game was last the same here and online. */
  savedAt: number | null;
  /** When the game here was first seen to differ from `base`. */
  changedAt: number | null;
  /** Started over here, and not yet online. */
  hasStartedOver: boolean;
}

const freshRecord = (uid: string): SyncRecord => ({
  uid,
  rev: 0,
  base: null,
  wrote: "",
  sent: null,
  savedAt: null,
  changedAt: null,
  hasStartedOver: false,
});

const isRev = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0;

export function parseRecord(raw: string | null): SyncRecord | null {
  try {
    const v: unknown = JSON.parse(raw ?? "null");
    if (typeof v !== "object" || v === null) return null;
    const of = (key: string): unknown =>
      hasOwn(v, key) ? (v as Record<string, unknown>)[key] : undefined;
    const uid = of("uid");
    if (typeof uid !== "string" || !uid) return null;
    const base = of("base");
    const rev = of("rev");
    const sent = of("sent") as Record<string, unknown> | undefined;
    const num = (key: string) =>
      typeof of(key) === "number" ? (of(key) as number) : null;
    return {
      uid,
      rev: isRev(rev) && typeof base === "string" ? rev : 0,
      base: typeof base === "string" ? base : null,
      wrote: typeof of("wrote") === "string" ? (of("wrote") as string) : "",
      sent:
        sent &&
        typeof sent.base === "string" &&
        isRev(sent.rev) &&
        typeof sent.id === "string"
          ? { base: sent.base, rev: sent.rev, id: sent.id }
          : null,
      savedAt: num("savedAt"),
      changedAt: num("changedAt"),
      hasStartedOver: of("hasStartedOver") === true,
    };
  } catch {
    return null;
  }
}

function readRecord(slug: CloudSlug, uid: string): SyncRecord {
  try {
    const kept = parseRecord(window.localStorage.getItem(syncKey(slug)));
    return kept && kept.uid === uid ? kept : freshRecord(uid);
  } catch {
    return freshRecord(uid);
  }
}

function writeRecord(slug: CloudSlug, record: SyncRecord): void {
  try {
    window.localStorage.setItem(syncKey(slug), JSON.stringify(record));
  } catch {
    // Full storage: the next look works it out again from the account.
  }
}

/** When each game was last saved to the account on this device. */
export function savedAtHere(slug: CloudSlug, uid: string): number | null {
  return readRecord(slug, uid).savedAt;
}

interface Engine {
  game: CloudGame;
  status: CloudStatus;
  /** Null while this tab may not speak for the device (another tab plays). */
  isPlaying: () => boolean;
  /** Replaces the game being played with what storage now holds. */
  reload: () => void;
  /** One thing at a time, in order. */
  line: Promise<unknown>;
  isLookOwed: boolean;
  /** The last text read and its fingerprint: an unchanged game isn't read again. */
  seen: { text: string; print: string } | null;
}

const engines = new Map<CloudSlug, Engine>();
const listeners = new Set<() => void>();
const statuses = new Map<CloudSlug, CloudStatus>();

function setStatus(engine: Engine, status: CloudStatus): void {
  if (engine.status === status) return;
  engine.status = status;
  statuses.set(engine.game.slug, status);
  listeners.forEach((listener) => listener());
}

export const cloudStatus = (slug: string): CloudStatus =>
  statuses.get(slug as CloudSlug) ?? "idle";

/** How saving goes for a game on this page ("idle" for one without a cloud save). */
export function useCloudStatus(slug: string): CloudStatus {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => cloudStatus(slug),
    () => "idle" as CloudStatus
  );
}

export interface CloudSyncOptions {
  isPlaying?: () => boolean;
  reload?: () => void;
}

/** The game's page says it is here. Returns the way to leave. */
export function startCloudSync(
  game: CloudGame,
  options: CloudSyncOptions = {}
): () => void {
  const engine: Engine = {
    game,
    status: cloudStatus(game.slug),
    isPlaying: options.isPlaying ?? (() => true),
    reload: options.reload ?? (() => window.location.reload()),
    line: Promise.resolve(),
    isLookOwed: true,
    seen: null,
  };
  engines.set(game.slug, engine);
  return () => {
    if (engines.get(game.slug) === engine) engines.delete(game.slug);
  };
}

/**
 * - "open": the game opened, came back to the screen or signed in; another
 *   device may have played, so look first.
 * - "change": played here. The next revision goes straight up; if another
 *   device got there first it is refused, and then we look.
 * - "leave": the same, as the page is being hidden.
 */
export type SyncReason = "open" | "change" | "leave";

export function syncCloud(slug: CloudSlug, reason: SyncReason): Promise<void> {
  const engine = engines.get(slug);
  if (!engine) return Promise.resolve();
  const next = engine.line
    .then(() => run(engine, reason))
    .catch(() => undefined);
  engine.line = next;
  return next;
}

/** Every game on this page, before signing out. */
export function flushCloudSaves(): Promise<void> {
  return Promise.all(
    Array.from(engines.keys(), (slug) => syncCloud(slug, "change"))
  ).then(() => undefined);
}

/** The player is starting over: the empty game is meant. */
export function noteCloudStartedOver(slug: CloudSlug): void {
  const uid = currentAccount().session?.uid;
  if (!uid) return;
  writeRecord(slug, { ...readRecord(slug, uid), hasStartedOver: true });
}

/** Test seam: everything asked for so far has been tried. */
export const cloudSettled = (slug: CloudSlug) =>
  engines.get(slug)?.line ?? Promise.resolve();

async function run(engine: Engine, reason: SyncReason): Promise<void> {
  const { session } = currentAccount();
  const { game } = engine;
  if (!session || session.isLeaving || !isAccountOnline()) return;
  if (!engine.isPlaying()) return;
  if (reason === "open") engine.isLookOwed = true;
  if (reason !== "open" && engine.status === "update") return;
  const mine = readDevice(game);
  if (!mine) return;
  let record = readRecord(game.slug, session.uid);
  const now = fingerprintOf(engine, mine);
  if (record.base !== null && now !== record.base && !record.changedAt) {
    record = { ...record, changedAt: Date.now() };
    writeRecord(game.slug, record);
  }
  // Nothing new here and nothing to look for: no request at all.
  if (
    !engine.isLookOwed &&
    record.base !== null &&
    !record.sent &&
    now === record.base &&
    engine.status !== "offline"
  )
    return;
  const auth = await getPlayerSession();
  if (auth === "gone") return;
  if (!auth || auth.uid !== session.uid) {
    setStatus(engine, "offline");
    return;
  }
  // Played here: wait a little between writes, unless the page is going.
  const sinceSaved = Date.now() - (record.savedAt ?? 0);
  if (
    reason === "change" &&
    !engine.isLookOwed &&
    record.base !== null &&
    now !== record.base &&
    engine.status === "saved" &&
    sinceSaved >= 0 &&
    sinceSaved < (game.minWriteMs ?? MIN_WRITE_MS)
  )
    return;
  if (
    !engine.isLookOwed &&
    record.base !== null &&
    !record.sent &&
    now !== record.base
  ) {
    if (await put(engine, auth, mine, record.rev + 1, record.wrote, reason))
      return;
  }
  if (await settle(engine, auth)) engine.isLookOwed = false;
  else if (engine.status !== "tooBig") setStatus(engine, "offline");
}

/** The least time between writes while playing (`CloudGame.minWriteMs`). */
export const MIN_WRITE_MS = 30_000;

/** `gameFingerprint`, without reading the game again when its text is the same. */
function fingerprintOf(engine: Engine, bundle: Bundle): string {
  const text = bundleText(engine.game, bundle);
  if (engine.seen?.text === text) return engine.seen.print;
  const print = gameFingerprint(engine.game, bundle);
  engine.seen = { text, print };
  return print;
}

/**
 * Puts `mine` up as `rev`, after the writes in `before`. False when the
 * account has moved on (read it again).
 */
async function put(
  engine: Engine,
  session: AuthSession,
  mine: Bundle,
  rev: number,
  before: string,
  reason: SyncReason
): Promise<boolean> {
  const { game } = engine;
  const id = newWriteId();
  const wrote = withWrite(before, id);
  const base = fingerprintOf(engine, mine);
  const record = readRecord(game.slug, session.uid);
  writeRecord(game.slug, { ...record, sent: { base, rev, id } });
  setStatus(engine, "saving");
  const result = await writeCloudSave(
    session,
    game.slug,
    { data: bundleText(game, mine), rev, build: game.build, wrote },
    accountDeps(reason === "leave"),
    reason === "leave"
  );
  if (currentAccount().session?.uid !== session.uid) return true;
  if (result === "refused") return false;
  if (result === "tooBig") {
    writeRecord(game.slug, {
      ...readRecord(game.slug, session.uid),
      sent: null,
    });
    setStatus(engine, "tooBig");
    return true;
  }
  if (result === "ok") {
    const latest = readRecord(game.slug, session.uid);
    writeRecord(game.slug, {
      ...latest,
      rev,
      base,
      wrote,
      sent: null,
      savedAt: Date.now(),
      changedAt: null,
      hasStartedOver: false,
    });
  }
  setStatus(engine, result === "ok" ? "saved" : "offline");
  return true;
}

/** Replaces the game here with `theirs` (the page reloads). */
function take(
  engine: Engine,
  uid: string,
  theirs: Bundle,
  rev: number,
  wrote: string
): boolean {
  const { game } = engine;
  if (!adoptOnDevice(game, theirs, Date.now())) return false;
  writeRecord(game.slug, {
    ...readRecord(game.slug, uid),
    rev,
    base: gameFingerprint(game, theirs),
    wrote,
    sent: null,
    savedAt: Date.now(),
    changedAt: null,
    hasStartedOver: false,
  });
  setStatus(engine, "saved");
  engine.reload();
  return true;
}

/** Reads the account's game and does what `decide` says. False: try again. */
async function settle(engine: Engine, session: AuthSession): Promise<boolean> {
  const { game } = engine;
  // Twice at most: a write refused in between means reading once more.
  for (let tries = 0; tries < 2; tries += 1) {
    const cloud = await readCloudSave(session, game.slug, accountDeps());
    if (currentAccount().session?.uid !== session.uid) return true;
    if (!engine.isPlaying()) return true;
    const mine = readDevice(game);
    if (!cloud || !mine) return false;
    let record = readRecord(game.slug, session.uid);
    if (
      cloud !== "none" &&
      record.sent &&
      cloud.wrote.split(" ").includes(record.sent.id)
    ) {
      // It arrived, whatever other devices have written since.
      record = {
        ...record,
        rev: record.sent.rev,
        base: record.sent.base,
        wrote: cloud.wrote,
        sent: null,
      };
      writeRecord(game.slug, record);
    }
    const theirs = cloud === "none" ? null : parseBundle(game, cloud.data);
    const next = decide(
      game,
      mine,
      cloud === "none" ? "none" : { bundle: theirs, save: cloud },
      record
    );
    const nowMs = Date.now();
    switch (next.to) {
      case "rest":
        writeRecord(game.slug, {
          ...record,
          sent: null,
          savedAt: cloud === "none" ? record.savedAt : nowMs,
        });
        setStatus(engine, cloud === "none" ? "idle" : "saved");
        return true;
      case "gone": {
        // Deleted from another device (then the sign-in is gone too), or
        // only the save: start again from this device's game.
        dropCachedToken(PLAYER_AUTH_KEY);
        if ((await getPlayerSession()) === "gone") return true;
        writeRecord(game.slug, freshRecord(session.uid));
        setStatus(engine, "idle");
        return true;
      }
      case "update":
        setStatus(engine, "update");
        return true;
      case "take": {
        if (cloud === "none" || !theirs) return true;
        if (next.backUp && !backUp(game, mine, nowMs)) return false;
        return take(engine, session.uid, theirs, cloud.rev, cloud.wrote);
      }
      case "merge": {
        if (cloud === "none" || !backUp(game, mine, nowMs)) return false;
        const id = newWriteId();
        const wrote = withWrite(cloud.wrote, id);
        setStatus(engine, "saving");
        const result = await writeCloudSave(
          session,
          game.slug,
          {
            data: bundleText(game, next.merged),
            rev: next.rev,
            build: game.build,
            wrote,
          },
          accountDeps()
        );
        if (result === "refused") continue;
        if (result === "tooBig") setStatus(engine, "tooBig");
        if (result !== "ok") return false;
        return take(engine, session.uid, next.merged, next.rev, wrote);
      }
      case "put": {
        if (next.backUp && theirs && !backUp(game, theirs, nowMs)) return false;
        const isDone = await put(
          engine,
          session,
          mine,
          next.rev,
          cloud === "none" ? "" : cloud.wrote,
          "open"
        );
        if (isDone) return engine.status !== "offline";
      }
    }
  }
  return false;
}

/** Test hook: every game forgotten. */
export function resetCloudSync(): void {
  engines.clear();
  statuses.clear();
  listeners.forEach((listener) => listener());
}
