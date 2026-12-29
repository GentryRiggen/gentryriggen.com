"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useStore } from "zustand";
import type { VoiceEngine } from "@/components/game-audio/primitives";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import {
  FILAMENTS,
  filamentOf,
  isFilament,
  type FilamentId,
} from "@/lib/shipwreck/bath/filaments";
import { gooOf, GOOS, nextGoo, type GooId } from "@/lib/shipwreck/bath/goo";
import { createBathGame } from "@/lib/shipwreck/bath/game";
import { MAX_POKES } from "@/lib/shipwreck/bath/run";
import {
  foundWords,
  hasAllSurprises,
  SURPRISES,
  surprisesFound,
  type SurpriseId,
} from "@/lib/shipwreck/bath/surprises";
import { endWords, TROUBLE_WORDS } from "@/lib/shipwreck/bath/words";
import { getShip } from "@/lib/shipwreck/ships";
import { shortNameOf } from "@/lib/shipwreck/ships/names";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import type { ShipStyle } from "@/lib/shipwreck/style";
import type { ShipwreckBathHooks } from "@/lib/shipwreck/testHooks";
import Icon, { type IconName } from "../ui/Icon";
import { PICKER_ORDER } from "../ui/ShipPicker";
import ShipThumb from "../ui/ShipThumb";
import ShipwreckErrorBoundary from "../ui/ShipwreckErrorBoundary";
import type { BathRenderInfo } from "./BathScene";
import Swatch from "./Swatch";
import { useBathSound } from "./useBathSound";

const BathScene = dynamic(() => import("./BathScene"), { ssr: false });
const FlatScene = dynamic(() => import("./flat/FlatScene"), { ssr: false });

interface BathTimeProps {
  /** The ship on the start screen: the first toy in the bath. */
  ship: ShipId;
  /** Another toy picked: hers is the start screen's ship too. */
  onShip: (ship: ShipId) => void;
  /** The filament the save remembers. */
  filament?: string;
  onFilament: (id: FilamentId) => void;
  /** The bathroom's surprises found so far (saved). */
  surprises?: readonly string[];
  onSurprise: (id: SurpriseId) => void;
  liveries?: Partial<Record<ShipId, string>>;
  styles?: Partial<Record<ShipId, ShipStyle>>;
  /** Played side on, in chunky pixels (1.95). */
  isFlat: boolean;
  onFlat: (isFlat: boolean) => void;
  isSoundOn: boolean;
  onSound: () => void;
  /** The game's audio, null while it can't play. */
  engine: () => VoiceEngine | null;
  onBack: () => void;
}

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500";
/** White like the bath, so nothing here looks like the night at sea. */
const CARD =
  "rounded-3xl border border-white bg-white/90 text-slate-900 shadow-xl shadow-cyan-950/25 dark:border-slate-600 dark:bg-slate-900/90 dark:text-slate-50";
const ROUND_BUTTON = `pointer-events-auto grid size-14 shrink-0 touch-manipulation place-items-center rounded-full border border-white bg-white/90 text-slate-900 shadow-lg shadow-cyan-950/25 active:scale-95 sm:size-16 short:size-12 dark:border-slate-600 dark:bg-slate-900/90 dark:text-slate-50 ${FOCUS}`;
const PILL = `pointer-events-auto inline-flex min-h-14 touch-manipulation items-center justify-center gap-2 rounded-full px-5 text-lg font-bold active:scale-95 disabled:opacity-40 sm:text-xl short:min-h-12 short:text-base ${FOCUS}`;
const MAIN = `${PILL} bg-sky-600 text-white hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400`;
const OTHER = `${PILL} bg-slate-200 text-slate-900 hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-50 dark:hover:bg-slate-600`;

const NONE: readonly string[] = [];
/** How long a surprise's words stay up (ms). */
const TOAST_MS = 3200;

const TROUBLE_TILES = [
  { id: "ice", icon: "ice-cube", look: "bg-sky-200 hover:bg-sky-100" },
  { id: "duck", icon: "duck", look: "bg-yellow-300 hover:bg-yellow-200" },
  { id: "splash", icon: "wave-big", look: "bg-teal-300 hover:bg-teal-200" },
  { id: "holes", icon: "holes", look: "bg-pink-300 hover:bg-pink-200" },
] as const satisfies readonly {
  id: keyof typeof TROUBLE_WORDS;
  icon: IconName;
  look: string;
}[];

/**
 * Bath time (1.70): any ship as a 3D-printed toy in a bathtub, made for
 * children who own printed ships. Pick a toy and its plastic, then an ice cube,
 * the rubber duck, a big splash or your own holes sink her with the game's
 * real sim. Its own screen and its own 3D (one WebGL context at a time).
 */
export default function BathTime({
  ship: firstShip,
  onShip,
  filament: savedFilament,
  onFilament,
  surprises: found = NONE,
  onSurprise,
  liveries,
  styles,
  isFlat,
  onFlat,
  isSoundOn,
  onSound,
  engine,
  onBack,
}: BathTimeProps) {
  const [game] = useState(() =>
    createBathGame(
      firstShip,
      isFilament(savedFilament) ? savedFilament : FILAMENTS[0].id
    )
  );
  const ship = useStore(game, (s) => s.ship);
  const filament = useStore(game, (s) => s.filament);
  const phase = useStore(game, (s) => s.phase);
  const trouble = useStore(game, (s) => s.trouble);
  const pokes = useStore(game, (s) => s.pokes.length);
  const words = useStore(game, (s) => s.words);
  const sank = useStore(game, (s) => s.sank);
  const isFast = useStore(game, (s) => s.isFast);
  const isPaused = useStore(game, (s) => s.isPaused);
  const act = game.getState;

  /** The ship whose model has been drawn. */
  const [drawn, setDrawn] = useState<string | null>(null);
  const [isPicking, setPicking] = useState(false);
  const [isLooking, setLooking] = useState(false);
  const [toast, setToast] = useState("");
  /** What the 2D tub is full of. */
  const [gooId, setGooId] = useState<GooId>(GOOS[0].id);
  const goo = gooOf(gooId);
  const isReducedMotion = usePrefersReducedMotion();
  const play = useBathSound(engine, isSoundOn);

  // (A ref: two quick taps must count as two.)
  const foundRef = useRef(found);
  useEffect(() => {
    foundRef.current = found;
  }, [found]);
  const toastTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  const say = useCallback((words: string, ms = TOAST_MS) => {
    setToast(words);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), ms);
  }, []);
  const surprise = useCallback(
    (id: SurpriseId) => {
      const isNew = !foundRef.current.includes(id);
      if (isNew) {
        foundRef.current = [...foundRef.current, id];
        onSurprise(id);
      }
      const isAll = isNew && hasAllSurprises(foundRef.current);
      if (isAll) play("fanfare");
      say(
        isNew
          ? foundWords(id, surprisesFound(foundRef.current))
          : (SURPRISES.find((s) => s.id === id)?.words ?? ""),
        isAll ? TOAST_MS * 2 : TOAST_MS
      );
    },
    [onSurprise, play, say]
  );
  const infoRef = useRef<(() => BathRenderInfo) | null>(null);

  // The scene keeps her in the part of the screen over the panel.
  const panel = useRef<HTMLDivElement>(null);
  const panelPx = useRef(0);
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    const measure = () => {
      panelPx.current = el.offsetHeight;
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const name = shortNameOf(getShip(ship));
  const isPrinting = drawn !== ship;

  const pick = useCallback(
    (id: ShipId) => {
      setPicking(false);
      if (id === game.getState().ship) return;
      setDrawn(null);
      game.getState().setShip(id);
      onShip(id);
    },
    [game, onShip]
  );

  /** The same toy in the other bath: a fresh one, as nothing drawn in one
   *  is in the other. */
  const swap = () => {
    setLooking(false);
    setToast("");
    setDrawn(null);
    act().setShip(ship);
    onFlat(!isFlat);
  };
  const pour = () => {
    const next = nextGoo(gooId);
    setGooId(next);
    play("gulp");
    say(gooOf(next).words);
  };

  useEffect(
    () =>
      createTestHooks<ShipwreckBathHooks>("__shipwreckBath", {
        info: () => {
          const s = game.getState();
          const scene = infoRef.current?.();
          return {
            ship: s.ship,
            phase: s.phase,
            trouble: s.trouble,
            filament: s.filament,
            surprises: surprisesFound(foundRef.current),
            clock: s.clock,
            total: s.pace?.total ?? null,
            words: s.words,
            sank: s.sank,
            pokes: s.pokes.length,
            level: s.level,
            isReady: scene?.isReady ?? false,
            isFlat,
            goo: gooId,
            calls: scene?.calls ?? 0,
            triangles: scene?.triangles ?? 0,
            shipAt: scene?.shipAt ?? null,
          };
        },
        skip: (seconds) => {
          for (let left = seconds; left > 0; left -= 0.05)
            game.getState().step(0.05);
        },
        spot: (id) => infoRef.current?.().spotOf(id) ?? null,
      }),
    [game, isFlat, gooId]
  );

  const end =
    phase === "done" && trouble
      ? endWords(ship, name, trouble, sank, pokes)
      : null;
  const isMoving = phase === "coming" || phase === "sinking";
  const isPoking = phase === "poke";
  const said = toast || (isMoving ? words : "");
  const count = surprisesFound(found);
  const scene = {
    game,
    livery: liveries?.[ship],
    style: styles?.[ship],
    isReducedMotion,
    panelPx,
    hasHat: hasAllSurprises(found),
    onSurprise: surprise,
    onSound: play,
    onReady: setDrawn,
    infoRef,
  };

  return (
    <div
      data-testid="shipwreck-bath"
      className="absolute inset-0 select-none overflow-hidden bg-[#9fd3d6] dark:bg-[#33636a]"
    >
      <div className="absolute inset-0">
        <ShipwreckErrorBoundary>
          {isFlat ? (
            <FlatScene {...scene} goo={goo} />
          ) : (
            <BathScene {...scene} isLooking={isLooking} />
          )}
        </ShipwreckErrorBoundary>
      </div>

      {isPrinting && (
        <div
          role="status"
          data-testid="shipwreck-bath-printing"
          className="pointer-events-none absolute inset-0 grid place-items-center"
        >
          <p className={`${CARD} px-7 py-4 text-2xl font-bold`}>
            Printing {name}…
          </p>
        </div>
      )}

      {/* The top: out, what is happening, sound. */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <button
          type="button"
          aria-label="Back to the ships"
          data-testid="shipwreck-bath-back"
          onClick={onBack}
          className={ROUND_BUTTON}
        >
          <Icon name="back" className="size-7" />
        </button>
        <p
          aria-live="polite"
          data-testid="shipwreck-bath-words"
          className={`mt-1 min-w-0 text-balance text-center text-xl font-extrabold sm:text-3xl short:text-xl ${
            said ? `${CARD} px-5 py-2.5` : ""
          }`}
        >
          {said}
        </p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-label={isSoundOn ? "Turn sound off" : "Turn sound on"}
            data-testid="shipwreck-bath-sound"
            onClick={onSound}
            className={ROUND_BUTTON}
          >
            <Icon name={isSoundOn ? "sound" : "mute"} className="size-7" />
          </button>
          {/* 2D or 3D: says where it goes. */}
          <button
            type="button"
            aria-label={
              isFlat ? "Play in 3D" : "Play in 2D, like an old video game"
            }
            data-testid="shipwreck-bath-flip"
            onClick={swap}
            className={`${ROUND_BUTTON} font-mono text-xl font-black sm:text-2xl`}
          >
            <span aria-hidden="true">{isFlat ? "3D" : "2D"}</span>
          </button>
          {isFlat && (
            <button
              type="button"
              aria-label={`The tub is full of: ${goo.name}. Change it`}
              data-testid="shipwreck-bath-goo"
              onClick={pour}
              className={ROUND_BUTTON}
            >
              <span aria-hidden="true" className="text-3xl leading-none">
                {gooOf(nextGoo(gooId)).picture}
              </span>
            </button>
          )}
          {!isPoking && !isFlat && (
            <button
              type="button"
              aria-label={
                isLooking ? "Back to the ship" : "Look round the bathroom"
              }
              data-testid="shipwreck-bath-look"
              onClick={() => setLooking((v) => !v)}
              className={ROUND_BUTTON}
            >
              <Icon name={isLooking ? "close" : "orbit"} className="size-7" />
            </button>
          )}
        </div>
      </div>

      {/* The bottom: what to do next. */}
      <div
        ref={panel}
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex justify-center ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        {isLooking && (
          <SurpriseList
            found={found}
            count={count}
            onClose={() => setLooking(false)}
          />
        )}
        {!isLooking && phase === "float" && (
          <div
            className={`${CARD} pointer-events-auto w-full max-w-3xl space-y-3 p-3 sm:p-4 short:space-y-2 short:p-2`}
          >
            <div
              role="group"
              aria-label="What happens to her?"
              className="grid grid-cols-4 gap-2 sm:gap-3"
            >
              {TROUBLE_TILES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  disabled={isPrinting}
                  data-testid={`shipwreck-bath-${t.id}`}
                  onClick={() =>
                    t.id === "holes" ? act().startPoking() : act().start(t.id)
                  }
                  className={`flex min-h-20 touch-manipulation flex-col items-center justify-center gap-1 rounded-2xl px-1 text-center text-sm font-bold leading-tight text-slate-950 active:scale-95 disabled:opacity-50 sm:min-h-24 sm:text-lg short:min-h-14 short:flex-row short:gap-2 short:text-sm ${t.look} ${FOCUS}`}
                >
                  <Icon
                    name={t.icon}
                    className="size-9 shrink-0 sm:size-11 short:size-7"
                  />
                  {TROUBLE_WORDS[t.id].name}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 sm:gap-3">
              <button
                type="button"
                data-testid="shipwreck-bath-toys"
                aria-label={`Toy: ${name}. Pick another`}
                onClick={() => setPicking(true)}
                className={`flex min-h-14 shrink-0 touch-manipulation items-center gap-2 rounded-2xl bg-slate-200 p-1.5 pr-3 text-left text-sm font-bold leading-tight text-slate-900 active:scale-95 sm:text-base short:min-h-12 dark:bg-slate-700 dark:text-slate-50 ${FOCUS}`}
              >
                <ShipThumb ship={ship} className="h-11 w-auto rounded-xl" />
                <span className="hidden max-w-32 sm:block">{name}</span>
                <span className="sm:hidden">Toys</span>
              </button>
              <div
                role="radiogroup"
                aria-label="Print her in"
                className="flex gap-1 overflow-x-auto overscroll-contain px-1 py-1 sm:gap-2"
              >
                {FILAMENTS.map((f) => (
                  <Swatch
                    key={f.id}
                    filament={f}
                    isChosen={f.id === filamentOf(filament).id}
                    onChoose={() => {
                      act().setFilament(f.id);
                      onFilament(f.id);
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {isPoking && (
          <div
            className={`${CARD} pointer-events-auto flex flex-wrap items-center justify-center gap-3 p-4 short:p-2`}
          >
            <p className="w-full text-center text-xl font-bold short:w-auto">
              {pokes === 0
                ? `Tap ${name} to poke holes in her!`
                : pokes >= MAX_POKES
                  ? "That's a lot of holes!"
                  : `${pokes} ${pokes === 1 ? "hole" : "holes"}`}
            </p>
            <button
              type="button"
              data-testid="shipwreck-bath-poke-back"
              onClick={() => act().stopPoking()}
              className={OTHER}
            >
              Never mind
            </button>
            <button
              type="button"
              data-testid="shipwreck-bath-water"
              disabled={pokes === 0}
              onClick={() => act().letWaterIn()}
              className={MAIN}
            >
              <Icon name="sinks" className="size-7" />
              Let the water in!
            </button>
          </div>
        )}

        {!isLooking && isMoving && (
          <div className="flex gap-3">
            <button
              type="button"
              aria-label={isPaused ? "Play" : "Pause"}
              data-testid="shipwreck-bath-pause"
              onClick={() => act().setPaused(!isPaused)}
              className={ROUND_BUTTON}
            >
              <Icon name={isPaused ? "play" : "pause"} className="size-7" />
            </button>
            <button
              type="button"
              aria-pressed={isFast}
              data-testid="shipwreck-bath-fast"
              onClick={() => act().setFast(!isFast)}
              className={`${isFast ? MAIN : OTHER} shadow-lg shadow-cyan-950/25`}
            >
              <Icon name="fast" className="size-7" />
              Faster
            </button>
          </div>
        )}

        {!isLooking && end && (
          <div
            data-testid="shipwreck-bath-end"
            className={`${CARD} sw-pop-in pointer-events-auto w-full max-w-2xl space-y-3 p-4 text-center short:space-y-2 short:p-3`}
          >
            <h2 className="text-3xl font-extrabold short:text-xl">
              {end.title}
            </h2>
            <p className="text-balance text-lg font-medium short:text-sm">
              {end.line}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {trouble === "holes" && !sank && (
                <button
                  type="button"
                  data-testid="shipwreck-bath-more-holes"
                  onClick={() => act().pokeMore()}
                  className={MAIN}
                >
                  <Icon name="holes" className="size-7" />
                  More holes
                </button>
              )}
              <button
                type="button"
                data-testid="shipwreck-bath-again"
                onClick={() => act().again()}
                className={trouble === "holes" && !sank ? OTHER : MAIN}
              >
                <Icon name="replay" className="size-7" />
                Again!
              </button>
              <button
                type="button"
                data-testid="shipwreck-bath-plug"
                onClick={() => act().pullPlug()}
                className={OTHER}
              >
                <Icon name="plug" className="size-7" />
                Pull the plug
              </button>
            </div>
          </div>
        )}

        {!isLooking && phase === "empty" && (
          <button
            type="button"
            data-testid="shipwreck-bath-fill"
            onClick={() => act().again()}
            className={`${MAIN} shadow-lg shadow-cyan-950/25`}
          >
            <Icon name="bath" className="size-7" />
            Fill the bath again
          </button>
        )}
      </div>

      {isPicking && (
        <ToyBox ship={ship} onPick={pick} onClose={() => setPicking(false)} />
      )}
    </div>
  );
}

interface SurpriseListProps {
  found: readonly string[];
  count: number;
  onClose: () => void;
}

/** The whole bathroom in view: what is hiding in it, and what is found. */
function SurpriseList({ found, count, onClose }: SurpriseListProps) {
  return (
    <div
      data-testid="shipwreck-bath-surprises"
      className={`${CARD} pointer-events-auto flex w-full max-w-3xl flex-wrap items-center justify-center gap-x-4 gap-y-3 p-3 sm:p-4 short:gap-y-1.5 short:p-2`}
    >
      <ul className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
        {SURPRISES.map((s) => {
          const isFound = found.includes(s.id);
          return (
            <li
              key={s.id}
              className={`grid size-10 place-items-center rounded-xl text-2xl font-extrabold short:size-8 short:text-xl ${
                isFound
                  ? "bg-yellow-200 dark:bg-yellow-500/40"
                  : "bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-300"
              }`}
            >
              <span aria-hidden="true">{isFound ? s.picture : "?"}</span>
              <span className="sr-only">
                {isFound ? s.name : "Not found yet"}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-balance text-center text-lg font-bold sm:text-xl short:text-base">
        {count >= SURPRISES.length
          ? "You found all 12! Look who has a hat."
          : `Tap things! ${count} of ${SURPRISES.length} surprises found`}
      </p>
      <button
        type="button"
        data-testid="shipwreck-bath-look-back"
        onClick={onClose}
        className={`${MAIN} short:hidden`}
      >
        <Icon name="back" className="size-7" />
        Back to the ship
      </button>
    </div>
  );
}

interface ToyBoxProps {
  ship: ShipId;
  onPick: (ship: ShipId) => void;
  onClose: () => void;
}

/** Every ship as a toy to put in the bath. */
function ToyBox({ ship, onPick, onClose }: ToyBoxProps) {
  const chosen = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const before = document.activeElement;
    chosen.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (before instanceof HTMLElement && before.isConnected) before.focus();
    };
  }, [onClose]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="The toy box"
      data-testid="shipwreck-bath-toybox"
      className={`absolute inset-0 z-10 flex flex-col bg-cyan-50/95 text-slate-900 dark:bg-slate-950/95 dark:text-slate-50 ${SAFE_TOP} ${SAFE_SIDES}`}
    >
      <div className="flex items-center justify-between gap-3 pb-3">
        <h2 className="text-3xl font-extrabold short:text-xl">The toy box</h2>
        <button
          type="button"
          aria-label="Close the toy box"
          data-testid="shipwreck-bath-toybox-close"
          onClick={onClose}
          className={ROUND_BUTTON}
        >
          <Icon name="close" className="size-7" />
        </button>
      </div>
      <ul
        className={`grid min-h-0 flex-1 grid-cols-2 content-start gap-3 overflow-y-auto overscroll-contain p-1 sm:grid-cols-3 lg:grid-cols-4 ${SAFE_BOTTOM}`}
      >
        {PICKER_ORDER.map((id) => (
          <li key={id}>
            <button
              type="button"
              ref={id === ship ? chosen : undefined}
              aria-current={id === ship}
              data-testid={`shipwreck-bath-toy-${id}`}
              onClick={() => onPick(id)}
              className={`w-full touch-manipulation overflow-hidden rounded-2xl border-4 bg-white text-left text-base font-bold active:scale-95 sm:text-lg dark:bg-slate-800 ${
                id === ship
                  ? "border-sky-600 dark:border-sky-400"
                  : "border-white dark:border-slate-700"
              } ${FOCUS}`}
            >
              <ShipThumb ship={id} className="w-full" />
              <span className="block truncate px-3 py-2">
                {shortNameOf(getShip(id))}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
