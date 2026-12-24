import { createStore, type StoreApi } from "zustand/vanilla";
import { getShip } from "../ships";
import type { ShipId } from "../ships/types";
import type { SimRunner } from "../sim/run";
import type { SimTrack } from "../sim/track";
import { FILAMENTS, type FilamentId } from "./filaments";
import { createPace, type Pace } from "./pace";
import { createBathRunner, MAX_POKES, type Poke, type Trouble } from "./run";
import { TUB } from "./tub";
import { beatsOf, TROUBLE_WORDS, type Beat } from "./words";

/**
 * Bath time's game: which toy is in the bath, what is happening to her and
 * how full the bath is. The scene calls `step` once a frame and reads the
 * rest with `getState()`; the buttons subscribe to what they show.
 */
export type BathPhase =
  /** Afloat, waiting for trouble. */
  | "float"
  /** Poking holes in her. */
  | "poke"
  /** Trouble on its way (her sinking is worked out meanwhile). */
  | "coming"
  | "sinking"
  /** It is over: on the bottom, or still afloat. */
  | "done"
  | "draining"
  /** The bath is empty and she lies in it. */
  | "empty"
  | "filling";

/** Seconds the trouble takes to reach her. */
export const COMING_S: Record<Trouble, number> = {
  ice: 4,
  duck: 4.2,
  splash: 3.4,
  holes: 0.8,
};
/** It waits here, just short of her, until her sinking is worked out. */
const HOLD_S = 0.25;
/** A pause after she lands before the end card. */
const REST_S = 1.6;
const DRAIN_S = 7;
const FILL_S = 2.6;
/** She drops into the bath from this high (cm), taking this long (s). */
export const DROP = { from: 16, s: 0.55 } as const;

export interface BathState {
  ship: ShipId;
  filament: FilamentId;
  phase: BathPhase;
  trouble: Trouble | null;
  pokes: readonly Poke[];
  /** Seconds since the hit (negative while it is on its way). */
  clock: number;
  /** Fast forward. */
  isFast: boolean;
  isPaused: boolean;
  /** The bath's level (cm; 0 full). */
  level: number;
  /** Seconds since she was dropped in. */
  sinceDrop: number;
  track: SimTrack | null;
  pace: Pace | null;
  beats: readonly Beat[];
  /** Beats said so far. */
  said: number;
  words: string;
  sank: boolean;
  setShip(ship: ShipId): void;
  setFilament(id: FilamentId): void;
  /** Ice cube, duck or splash; the holes go through `startPoking`. */
  start(trouble: Exclude<Trouble, "holes">): void;
  startPoking(): void;
  poke(p: Poke): void;
  /** Her holes stay; more can be poked. */
  pokeMore(): void;
  letWaterIn(): void;
  stopPoking(): void;
  setFast(on: boolean): void;
  setPaused(on: boolean): void;
  /** A fresh toy in the bath (the bath filled first when it is empty). */
  again(): void;
  pullPlug(): void;
  step(dt: number): void;
}

export type BathStore = StoreApi<BathState>;

type MakeRunner = (
  ship: ShipId,
  trouble: Trouble,
  pokes: readonly Poke[]
) => SimRunner;

/** Milliseconds of working out her sinking a frame. */
const BUDGET_MS = 9;

const FRESH = {
  phase: "float",
  trouble: null,
  pokes: [],
  clock: 0,
  isFast: false,
  isPaused: false,
  level: 0,
  sinceDrop: 0,
  track: null,
  pace: null,
  beats: [],
  said: 0,
  words: "",
  sank: false,
} as const satisfies Partial<BathState>;

export function createBathGame(
  ship: ShipId,
  filament: FilamentId = FILAMENTS[0].id,
  makeRunner: MakeRunner = createBathRunner
): BathStore {
  let runner: SimRunner | null = null;
  return createStore<BathState>()((set, get) => {
    const begin = (trouble: Trouble) => {
      const s = get();
      runner = makeRunner(s.ship, trouble, s.pokes);
      set({
        ...FRESH,
        sinceDrop: s.sinceDrop,
        pokes: s.pokes,
        trouble,
        phase: "coming",
        clock: -COMING_S[trouble],
        words: TROUBLE_WORDS[trouble].coming,
      });
    };
    const isIdle = () => {
      const { phase } = get();
      return phase === "float" || phase === "poke";
    };
    return {
      ship,
      filament,
      ...FRESH,
      setShip(next) {
        runner = null;
        set({ ...FRESH, ship: next });
      },
      setFilament(id) {
        set({ filament: id });
      },
      start(trouble) {
        if (!isIdle()) return;
        set({ pokes: [] });
        begin(trouble);
      },
      startPoking() {
        if (isIdle()) set({ phase: "poke", pokes: [] });
      },
      poke(p) {
        const s = get();
        if (s.phase !== "poke" || s.pokes.length >= MAX_POKES) return;
        set({ pokes: [...s.pokes, p] });
      },
      pokeMore() {
        const s = get();
        if (s.phase !== "done" || s.trouble !== "holes" || s.sank) return;
        runner = null;
        // Full: start her holes over.
        const pokes = s.pokes.length >= MAX_POKES ? [] : s.pokes;
        set({ ...FRESH, sinceDrop: 9, pokes, phase: "poke" });
      },
      letWaterIn() {
        const s = get();
        if (s.phase === "poke" && s.pokes.length > 0) begin("holes");
      },
      stopPoking() {
        if (get().phase === "poke") set({ phase: "float", pokes: [] });
      },
      setFast(isFast) {
        set({ isFast });
      },
      setPaused(isPaused) {
        set({ isPaused });
      },
      again() {
        runner = null;
        const { level } = get();
        if (level < 0) set({ ...FRESH, level, phase: "filling" });
        else set({ ...FRESH });
      },
      pullPlug() {
        if (get().phase === "done")
          set({ phase: "draining", isFast: false, words: "" });
      },
      step(dt) {
        const s = get();
        if (s.isPaused || !(dt > 0)) return;
        const sinceDrop = s.sinceDrop + dt;
        if (s.phase === "draining" || s.phase === "filling") {
          const isOut = s.phase === "draining";
          const level = isOut
            ? Math.max(-TUB.depth, s.level - (TUB.depth / DRAIN_S) * dt)
            : Math.min(0, s.level + (TUB.depth / FILL_S) * dt);
          set({
            level,
            sinceDrop: isOut ? sinceDrop : 0,
            ...(isOut && level <= -TUB.depth
              ? { phase: "empty" as const }
              : {}),
            ...(!isOut && level >= 0 ? { phase: "float" as const } : {}),
          });
          return;
        }
        if (s.phase === "coming") {
          let { track, pace, beats } = s;
          if (runner && !pace && runner.advance(BUDGET_MS)) {
            track = runner.track();
            pace = createPace(track, getShip(s.ship).loa);
            const { playAt } = pace;
            beats = beatsOf(track, s.trouble ?? "ice", playAt);
            runner = null;
          }
          const clock = Math.min(pace ? 0 : -HOLD_S, s.clock + dt);
          set({
            sinceDrop,
            clock,
            track,
            pace,
            beats,
            ...(pace && track && clock >= 0
              ? {
                  phase: "sinking" as const,
                  sank: track.outcome === "sank",
                }
              : {}),
          });
          return;
        }
        if (s.phase === "sinking" && s.pace) {
          const clock = s.clock + dt * (s.isFast ? 3 : 1);
          let { said, words } = s;
          while (said < s.beats.length && s.beats[said].at <= clock) {
            words = s.beats[said].words;
            said += 1;
          }
          const isOver = clock >= s.pace.total + REST_S;
          set({
            sinceDrop,
            clock,
            said,
            words,
            ...(isOver ? { phase: "done" as const, isFast: false } : {}),
          });
          return;
        }
        set({ sinceDrop });
      },
    };
  });
}
