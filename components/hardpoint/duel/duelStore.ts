"use client";

import { useSyncExternalStore } from "react";
import {
  type DuelDeps,
  collectResults,
  findFoes,
  forgetAccount,
  leaveResult,
  ownDeckId,
  shareDeck,
  unshareDeck,
} from "@/lib/hardpoint/duel/client";
import {
  type DuelFoe,
  fieldsOf,
  sharedDeckOf,
} from "@/lib/hardpoint/duel/deck";
import { houseFoes } from "@/lib/hardpoint/duel/house";
import type { DuelResult, FinishedDuel } from "@/lib/hardpoint/duel/match";
import { resultOf } from "@/lib/hardpoint/duel/match";
import {
  DUELS_KEY,
  type Duels,
  NO_DUELS,
  duelsText,
  parseDuels,
  renamed,
  startSharing,
  startedOver,
  stopSharing,
  withNews,
} from "@/lib/hardpoint/duel/record";
import { shuffle } from "@/lib/hardpoint/battle/rng";
import type { SaveData } from "@/lib/hardpoint/save";

/**
 * Duels on this device: the local key, the queue of opponents and the calls
 * that keep your shared deck in step with it. Every network call may fail
 * and nothing waits on one but the look for opponents, which house decks
 * answer. Only the tab that plays calls any of this (the save's tab lock).
 */
interface DuelsState {
  duels: Duels;
  /** Who is up next; null before the first look. */
  foe: DuelFoe | null;
  isLooking: boolean;
  /** The last look couldn't reach the other players' decks. */
  isOffline: boolean;
  /** Your deck was refused (too many changes today). */
  isRefused: boolean;
  /** The duel just fought, until you leave the screen. */
  last: DuelResult | null;
}

const INITIAL: DuelsState = {
  duels: NO_DUELS,
  foe: null,
  isLooking: false,
  isOffline: false,
  isRefused: false,
  last: null,
};

/** Don't ask for results more often than this. */
const COLLECT_EVERY_MS = 60_000;

let state = INITIAL;
let isLoaded = false;
let queue: DuelFoe[] = [];
/** Bumped per look, so a slow answer to an old one is dropped. */
let looks = 0;
let collectedAt = -COLLECT_EVERY_MS;
/** A deck the rules refused: not tried again until it changes. */
let refused: string | null = null;
/** One write at a time, in order. */
let line: Promise<unknown> = Promise.resolve();
let deps: DuelDeps = {};
const listeners = new Set<() => void>();

function set(patch: Partial<DuelsState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function stored(): string | null {
  try {
    return window.localStorage.getItem(DUELS_KEY);
  } catch {
    return null;
  }
}

/**
 * Changes what is kept, from what storage holds now. False when it couldn't
 * be written: then nothing changed, or a deck could go up that this device
 * would forget to take down.
 */
function update(change: (duels: Duels) => Duels): boolean {
  const next = change(parseDuels(stored()));
  try {
    window.localStorage.setItem(DUELS_KEY, duelsText(next));
  } catch {
    return false;
  }
  set({ duels: next });
  return true;
}

export function loadDuels(): void {
  if (isLoaded) return;
  isLoaded = true;
  set({ duels: parseDuels(stored()) });
}

export const currentDuels = (): Duels => state.duels;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useDuels(): DuelsState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL
  );
}

// --- Your own deck ---

/** Answers the question (or the switch). False when it can't be kept. */
export function setSharing(isOn: boolean): boolean {
  refused = null;
  set({ isRefused: false });
  return update((d) => (isOn ? startSharing(d, Math.random) : stopSharing(d)));
}

export function newCallsign(): void {
  update((d) => renamed(d, Math.random));
}

/** Start over: everything here too, and what is online comes down. */
export function startDuelsOver(): void {
  queue = [];
  looks += 1;
  refused = null;
  set({ foe: null, isLooking: false, isRefused: false, last: null });
  update(startedOver);
}

/**
 * Makes what is online match this device: takes down a deck that shouldn't
 * be there, puts up the one that should if it changed. What fails is tried
 * again on the next call.
 */
async function sync(save: SaveData): Promise<void> {
  const before = state.duels;
  if (before.isUp && (before.isLeaving || !before.isSharing)) {
    if ((await unshareDeck(deps)) !== "ok") return;
    update((d) => ({ ...d, isUp: false, isLeaving: false, pushed: null }));
    if (before.isLeaving && !deps.getSession) forgetAccount();
  }
  const now = state.duels;
  if (!now.isSharing || now.callsign === null) return;
  const deck = sharedDeckOf(save, now.callsign);
  if (!deck) return;
  const text = JSON.stringify(fieldsOf(deck));
  if (text === now.pushed || text === refused) return;
  if (!update((d) => ({ ...d, isUp: true }))) return;
  const result = await shareDeck(deck, now.roll, deps);
  if (result === "ok") update((d) => ({ ...d, pushed: text }));
  if (result === "refused") refused = text;
  set({ isRefused: result === "refused" });
}

/** Has anything to say to the service, so a player who never shares won't. */
export const needsSync = (duels: Duels) => duels.isUp || duels.isSharing;

export function requestSync(save: SaveData): void {
  if (!needsSync(state.duels)) return;
  line = line.then(() => sync(save)).catch(() => undefined);
}

/** Picks up how your shared deck has done since last time. */
export function collectNews(): void {
  const { isSharing, pushed } = state.duels;
  if (!isSharing || !pushed) return;
  if (performance.now() - collectedAt < COLLECT_EVERY_MS) return;
  collectedAt = performance.now();
  line = line
    .then(async () => {
      const more = await collectResults(deps);
      if (more && more.held + more.lost > 0) update((d) => withNews(d, more));
    })
    .catch(() => undefined);
}

/** Left the Duels screen: what it said has been read. */
export function markNewsSeen(): void {
  const { news } = state.duels;
  if (state.last) set({ last: null });
  if (news.held + news.lost > 0) update((d) => ({ ...d, news: NO_DUELS.news }));
}

// --- Opponents ---

/**
 * Looks for decks near `rank`: other players' you haven't just fought
 * first, then house decks with the ones you have mixed in.
 */
async function look(rank: number): Promise<void> {
  const n = ++looks;
  set({ isLooking: true });
  const found = await findFoes(rank, Math.random, deps);
  // Only somebody who shares has an id to leave out.
  const mine =
    found && found.length > 0 && state.duels.isUp
      ? await ownDeckId(deps)
      : null;
  if (n !== looks) return;
  const { fought } = state.duels;
  const isFought = (foe: DuelFoe) => foe.id !== null && fought.includes(foe.id);
  const others = (found ?? []).filter((foe) => foe.id !== mine);
  queue = [
    ...shuffle(
      others.filter((foe) => !isFought(foe)),
      Math.random
    ),
    ...shuffle(
      [...others.filter(isFought), ...houseFoes(rank, Math.random)],
      Math.random
    ),
  ];
  set({ foe: queue[0] ?? null, isLooking: false, isOffline: found === null });
}

/** Opened the screen: somebody to fight, kept if one is waiting. */
export function wantFoe(rank: number): void {
  if (state.isLooking) return;
  if (!state.foe || Math.abs(state.foe.rank - rank) > 1) void look(rank);
}

/** Someone else. */
export function someoneElse(rank: number): void {
  if (state.isLooking) return;
  queue = queue.slice(1);
  if (queue.length > 0) set({ foe: queue[0], last: null });
  else void look(rank);
}

// --- A duel ---

/** `update`, kept for this visit at least when storage is full or blocked. */
function updateAnyway(change: (duels: Duels) => Duels) {
  if (!update(change)) set({ duels: change(state.duels) });
}

/** Remembers who the battle with this seed is against. */
export function beginDuel(seed: number, foe: DuelFoe): void {
  set({ last: null });
  updateAnyway((d) => ({ ...d, foe: { seed, foe } }));
}

/** Left the matchup without fighting. */
export function cancelDuel(): void {
  updateAnyway((d) => ({ ...d, foe: null }));
}

/** Keeps how a duel went, and tells the deck's owner if you share too. */
export function endDuel(done: FinishedDuel): void {
  const { foe, isWin } = done;
  updateAnyway(() => done.duels);
  queue = queue.filter((f) => f !== foe && (f.id === null || f.id !== foe.id));
  if (queue[0]?.callsign === foe.callsign) queue = queue.slice(1);
  set({ foe: queue[0] ?? null, last: resultOf(done) });
  const { isSharing, pushed } = state.duels;
  if (foe.id && isSharing && pushed) void leaveResult(foe.id, !isWin, deps);
}

/** Test hooks: another service (the emulator), and everything forgotten. */
export function setDuelDeps(next: DuelDeps): void {
  deps = next;
  queue = [];
  looks += 1;
  collectedAt = -COLLECT_EVERY_MS;
  set({ foe: null, isLooking: false });
}

export function resetDuelStore(): void {
  isLoaded = false;
  refused = null;
  line = Promise.resolve();
  setDuelDeps({});
  set(INITIAL);
}

/** Test seam: every write so far has been tried. */
export const duelsSettled = () => line;
