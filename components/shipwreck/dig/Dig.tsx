"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { VoiceEngine } from "@/components/game-audio/primitives";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import {
  DECK_WORDS,
  DECOYS,
  digFind,
  digFinds,
  digVisit,
  DRY_WORDS,
  EMPTY_WORDS,
  holdHello,
  isDecoy,
  KNOCKS,
  knockWords,
  LOOSE_WORDS,
  OUT_WORDS,
  PICKLE,
  PIT_HELLO,
  PUMPS,
  SEARCH_HELLO,
  STUCK_WORDS,
  WARMTH_WORDS,
  WASH_WORDS,
  WATER_WORDS,
  wayTo,
  WHEEL_WORDS,
  type DigVisit,
} from "@/lib/shipwreck/dig/dig";
import {
  STRIKE_S,
  yearsAt,
  YEARS_S,
  yearsWords,
} from "@/lib/shipwreck/dig/years";
import type { ShipwreckDigHooks } from "@/lib/shipwreck/testHooks";
import FindShelf from "../ui/FindShelf";
import Icon from "../ui/Icon";
import ShipwreckErrorBoundary from "../ui/ShipwreckErrorBoundary";
import type { DigEvent, DigInfo, DigPointer, DigStage } from "./DigScene";
import { useDigSound, type DigHum } from "./useDigSound";

const DigScene = dynamic(() => import("./DigScene"), { ssr: false });

interface DigProps {
  isSoundOn: boolean;
  onSound: () => void;
  engine: () => VoiceEngine | null;
  /** Her treasures found so far, ever (the save's). */
  found: readonly string[];
  /** A treasure washed clean: saved. */
  onFound: (id: string) => void;
  onBack: () => void;
}

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500";
const CARD =
  "rounded-3xl border border-white/70 bg-white/90 text-slate-900 shadow-xl shadow-amber-950/25 dark:border-slate-600 dark:bg-slate-900/90 dark:text-slate-50";
const ROUND = `pointer-events-auto grid size-14 shrink-0 touch-manipulation place-items-center rounded-full border border-white/70 bg-white/90 text-slate-900 shadow-lg shadow-amber-950/25 active:scale-95 sm:size-16 short:size-12 dark:border-slate-600 dark:bg-slate-900/90 dark:text-slate-50 ${FOCUS}`;
const MAIN = `pointer-events-auto inline-flex min-h-14 touch-manipulation items-center justify-center gap-2 rounded-full bg-sky-600 px-6 text-lg font-bold text-white shadow-lg shadow-amber-950/25 hover:bg-sky-500 active:scale-95 sm:text-xl short:min-h-12 dark:bg-sky-500 dark:hover:bg-sky-400 ${FOCUS}`;
const OTHER = `pointer-events-auto inline-flex min-h-14 touch-manipulation items-center justify-center rounded-full bg-slate-200 px-6 text-lg font-bold text-slate-900 shadow-lg shadow-amber-950/25 hover:bg-slate-300 active:scale-95 sm:text-xl short:min-h-12 dark:bg-slate-700 dark:text-slate-50 dark:hover:bg-slate-600 ${FOCUS}`;

/** A finger that moves less than this is a tap. */
const TAP_PX = 12;
/** This much rubbing washes a treasure clean. */
const WASH_PX = 850;
/** Water comes in once this much of her is dug out; all of it is enough at. */
const FLOOD_AT = 0.3;
const OUT_AT = 0.88;
/** So long without a find, and a word of help comes (ms). */
const HELP_MS = 13000;

/** The last visit since the page loaded, so the next is never the same;
 *  and whether the river has been watched moving away. */
let lastVisit: DigVisit | null = null;
let hasSeenYears = false;

/**
 * The dig (the Arabia's): the river moves away and leaves her under a farm;
 * then find her with the detector, dig down to her with the crane, keep the
 * water out, and hunt through her holds by hand. Its own screen and its own
 * 3D (one WebGL context at a time). Nothing here can be lost or run out.
 */
export default function Dig({
  isSoundOn,
  onSound,
  engine,
  found,
  onFound,
  onBack,
}: DigProps) {
  const [visit, setVisit] = useState(() =>
    digVisit(Math.random(), found, lastVisit)
  );
  useEffect(() => {
    lastVisit = visit;
  }, [visit]);
  const [stage, setStage] = useState<DigStage>(() =>
    hasSeenYears ? "search" : "years"
  );
  const [yearsT, setYearsT] = useState(0);
  const [isPaused, setPaused] = useState(false);
  const clock = useRef<{ to: number | null; isHeld: boolean }>({
    to: null,
    isHeld: false,
  });
  /** Somebody is playing with time: the end waits for them. */
  const hasDragged = useRef(false);
  const [isFoundHer, setFoundHer] = useState(false);
  const [share, setShare] = useState(0);
  const [isFlooding, setFlooding] = useState(false);
  const [pumps, setPumps] = useState<readonly boolean[]>([]);
  const [isClearing, setClearing] = useState(false);
  const [isOut, setOut] = useState(false);
  const [hold, setHold] = useState(0);
  const [taken, setTaken] = useState<readonly string[]>([]);
  const [knocks, setKnocks] = useState<Record<string, number>>({});
  const [held, setHeld] = useState<string | null>(null);
  const [washed, setWashed] = useState(0);
  const [hasBitten, setBitten] = useState(false);
  const [isHoldDone, setHoldDone] = useState(false);
  const [isDone, setDone] = useState(false);
  const [isShelfOpen, setShelfOpen] = useState(false);
  const [said, setSaid] = useState(SEARCH_HELLO);
  const [isReady, setReady] = useState(false);
  const isReducedMotion = usePrefersReducedMotion();

  const kind: DigHum = !isReady
    ? "none"
    : stage === "hold"
      ? "hold"
      : stage === "pit"
        ? pumps.some(Boolean)
          ? "pumps"
          : "pit"
        : "field";
  const { play, beep } = useDigSound(engine, isSoundOn, kind);
  const pointer = useRef<DigPointer>({ isDown: false, u: 0, v: 0, tap: null });
  const keys = useRef({ x: 0, z: 0 });
  const infoRef = useRef<(() => DigInfo) | null>(null);
  const pictureRef = useRef<((id: string) => string | null) | null>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const shelfRef = useRef<HTMLButtonElement>(null);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    px: number;
  } | null>(null);
  const wash = useRef(0);
  const hits = useRef({ wheel: false, deck: false });
  const lastWord = useRef(0);
  const wordAt = useCallback((words: string) => {
    lastWord.current = Date.now();
    setSaid(words);
  }, []);

  const goSearch = () => {
    hasSeenYears = true;
    setStage("search");
    setFoundHer(false);
    wordAt(SEARCH_HELLO);
  };
  const goPit = () => {
    setStage("pit");
    wordAt(PIT_HELLO);
  };
  const goHold = (n: number) => {
    setClearing(false);
    setHold(n);
    setTaken([]);
    setKnocks({});
    setHoldDone(false);
    setStage("hold");
    wordAt(holdHello(visit.holds[n].id, n));
  };
  const again = (withYears: boolean) => {
    const next = withYears ? visit : digVisit(Math.random(), found, visit);
    setVisit(next);
    setShare(0);
    setFlooding(false);
    setPumps([]);
    setClearing(false);
    setOut(false);
    setHold(0);
    setTaken([]);
    setKnocks({});
    setHoldDone(false);
    setDone(false);
    setFoundHer(false);
    hits.current = { wheel: false, deck: false };
    if (withYears) {
      setYearsT(0);
      setPaused(false);
      clock.current = { to: 0, isHeld: false };
      hasDragged.current = false;
      setStage("years");
    } else {
      setStage("search");
      wordAt("Another field, and she's somewhere new. Off you go!");
    }
  };

  const pumpOn = (i: number) => {
    if (!isFlooding || pumps[i]) return;
    const next = Array.from({ length: PUMPS }, (_, k) => k === i || !!pumps[k]);
    setPumps(next);
    play("pump");
    const left = PUMPS - next.filter(Boolean).length;
    wordAt(
      left === 0
        ? DRY_WORDS
        : `Chug, chug, WHOOSH! ${left === 1 ? "One more pump" : `${left} more pumps`} to go.`
    );
  };

  const here = visit.holds[hold];
  const got = here ? here.finds.filter((id) => taken.includes(id)).length : 0;
  const total = visit.holds.reduce((n, h) => n + h.finds.length, 0);
  const before = visit.holds
    .slice(0, hold)
    .reduce((n, h) => n + h.finds.length, 0);
  const allGot = stage === "hold" ? before + got : 0;

  const pull = (id: string) => {
    if (held || taken.includes(id)) return;
    if (isDecoy(id)) {
      setTaken([...taken, id]);
      play("clonk");
      wordAt(DECOYS.find((d) => d.id === id)!.words);
      return;
    }
    play("loose");
    wash.current = 0;
    setWashed(0);
    setBitten(false);
    setHeld(id);
    wordAt(WASH_WORDS);
  };
  const rub = (by: number) => {
    if (!held || wash.current >= 1) return;
    wash.current = Math.min(1, wash.current + by);
    // Steps, so a rub is not sixty renders a second.
    const step = wash.current >= 1 ? 1 : Math.floor(wash.current * 12) / 12;
    if (step !== washed) {
      setWashed(step);
      play("wash");
    }
    if (wash.current >= 1) {
      play("find");
      onFound(held);
      wordAt("");
    }
  };
  const putAway = () => {
    if (!held) return;
    const all = [...taken, held];
    setTaken(all);
    setHeld(null);
    const left = here.finds.filter((id) => !all.includes(id)).length;
    if (left > 0) {
      wordAt(
        left === 1 ? "One more treasure in here!" : `${left} more in here!`
      );
      return;
    }
    play("all");
    setClearing(true);
    if (hold + 1 < visit.holds.length) setHoldDone(true);
    else setDone(true);
  };
  const hit = (hide: "barrel" | "crate") => {
    const n = (knocks[hide] ?? 0) + 1;
    if (n > KNOCKS) return;
    setKnocks({ ...knocks, [hide]: n });
    play(n >= KNOCKS ? "crack" : "knock");
    const inside = here.things.find((t) => t.hide === hide);
    if (n >= KNOCKS && inside?.id === "empty")
      wordAt(EMPTY_WORDS[(hold + visit.holds[0].things.length) % 2 ? 0 : 1]);
    else
      wordAt(
        n >= KNOCKS ? "Crack! There's something inside!" : knockWords(hide, n)
      );
  };

  const onEvent = (e: DigEvent) => {
    if (e.kind === "years") {
      setYearsT(e.t);
      if (yearsAt(e.t).year !== yearsAt(yearsT).year) play("tick");
      const isAt = (s: number) =>
        yearsT < s && e.t >= s && e.t < s + 1 && !clock.current.isHeld;
      if (isAt(STRIKE_S)) {
        play("thunk");
        play("crack");
      }
      if (isAt(STRIKE_S + 1.6)) play("water");
      if (e.t >= YEARS_S && stage === "years" && !hasDragged.current)
        goSearch();
    }
    if (e.kind === "beep") beep(e.heat);
    if (e.kind === "warmth") {
      wordAt(WARMTH_WORDS[e.warmth]);
      if (e.warmth === "found" && !isFoundHer) {
        setFoundHer(true);
        play("found");
      }
    }
    if (e.kind === "bite") play("scoop");
    if (e.kind === "scoop") play("hand");
    if (e.kind === "pump") pumpOn(e.i);
    if (e.kind === "hit") {
      if (e.hit === "wheel" && !hits.current.wheel) {
        hits.current.wheel = true;
        play("thunk");
        wordAt(WHEEL_WORDS);
      } else if (e.hit === "deck" && !hits.current.deck) {
        hits.current.deck = true;
        play("thunk");
        wordAt(DECK_WORDS);
      }
    }
    if (e.kind === "progress") {
      setShare(e.share);
      if (e.share >= FLOOD_AT && !isFlooding) {
        setFlooding(true);
        play("water");
        wordAt(WATER_WORDS);
      }
      if (e.share >= OUT_AT && !isClearing) {
        if (pumps.filter(Boolean).length < PUMPS)
          wordAt("Nearly! Switch on all the pumps, so we can see her.");
        else {
          setClearing(true);
          play("all");
          wordAt("");
          setOut(true);
        }
      }
    }
    if (e.kind === "stuck") {
      play("clonk");
      wordAt(STUCK_WORDS);
    }
    if (e.kind === "loose") {
      play("loose");
      wordAt(LOOSE_WORDS);
    }
    if (e.kind === "tap") pull(e.id);
    if (e.kind === "box") hit(e.hide);
  };

  // The pumps can be the last thing: she is out once they all run.
  const allPumps = pumps.filter(Boolean).length >= PUMPS;
  useEffect(() => {
    if (stage !== "pit" || isOut || !allPumps || share < OUT_AT) return;
    const timer = window.setTimeout(() => {
      setClearing(true);
      setOut(true);
      setSaid("");
      play("all");
    }, 700);
    return () => window.clearTimeout(timer);
  }, [stage, isOut, allPumps, share, play]);

  // Help, if nothing has happened for a while.
  useEffect(() => {
    if (!isReady || held || isDone || isHoldDone || isShelfOpen) return;
    const timer = window.setInterval(() => {
      if (document.hidden || Date.now() - lastWord.current < HELP_MS) return;
      if (stage === "hold") {
        const left = here.things.find(
          (t) => here.finds.includes(t.id) && !taken.includes(t.id)
        );
        if (!left) return;
        wordAt(
          left.hide !== "mud"
            ? `Have you tried knocking on the ${left.hide}?`
            : left.x < -0.6
              ? "There's still something on the left…"
              : left.x > 0.6
                ? "There's still something on the right…"
                : "There's still something in the middle…"
        );
      }
      if (stage === "pit" && isFlooding && !allPumps) wordAt(WATER_WORDS);
      else if (stage === "pit" && !isOut)
        wordAt("Keep digging! Look for the bits that still have earth on.");
      if (stage === "search" && !isFoundHer) {
        const s = infoRef.current?.().meAt;
        if (s) wordAt(wayTo(s, visit.spot));
      }
    }, 1500);
    return () => window.clearInterval(timer);
  });

  useEffect(() => {
    if (washed >= 1 || isDone || isHoldDone || isOut || isFoundHer)
      nextRef.current?.focus({ preventScroll: true });
  }, [washed, isDone, isHoldDone, isOut, isFoundHer]);

  // Arrow keys walk, and dig where they go.
  useEffect(() => {
    const down = new Set<string>();
    const set = () => {
      const on = (k: string) => (down.has(k) ? 1 : 0);
      keys.current = {
        x: on("ArrowRight") - on("ArrowLeft"),
        z: on("ArrowDown") - on("ArrowUp"),
      };
    };
    const press = (e: KeyboardEvent) => {
      if (!e.key.startsWith("Arrow")) return;
      e.preventDefault();
      down.add(e.key);
      set();
    };
    const lift = (e: KeyboardEvent) => {
      down.delete(e.key);
      set();
    };
    const clear = () => {
      down.clear();
      set();
    };
    window.addEventListener("keydown", press);
    window.addEventListener("keyup", lift);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", press);
      window.removeEventListener("keyup", lift);
      window.removeEventListener("blur", clear);
    };
  }, []);

  useEffect(() =>
    createTestHooks<ShipwreckDigHooks>("__shipwreckDig", {
      info: () => {
        const i = infoRef.current?.();
        return {
          isReady: i?.ready ?? false,
          calls: i?.calls ?? 0,
          triangles: i?.triangles ?? 0,
          stage: isDone ? "done" : stage,
          share: i?.share ?? 0,
          pumps: pumps.filter(Boolean).length,
          held,
          got: allGot,
          finds: visit.holds.map((h) => h.finds),
        };
      },
      spot: (id) => infoRef.current?.().spotOf(id) ?? null,
      go: (to) => {
        if (to === "search") goSearch();
        if (to === "pit") goPit();
        if (to === "hold") goHold(0);
      },
      pull,
      wash: () => rub(1),
    })
  );

  const at = (e: ReactPointerEvent<HTMLDivElement>): [number, number] => {
    const box = e.currentTarget.getBoundingClientRect();
    return [
      (e.clientX - box.left) / box.width,
      (e.clientY - box.top) / box.height,
    ];
  };
  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, px: 0 };
    const [u, v] = at(e);
    // The finger digs from the moment it is down; a tap also counts as one.
    pointer.current = { isDown: !held, u, v, tap: null };
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const by = Math.hypot(e.clientX - d.x, e.clientY - d.y);
    d.x = e.clientX;
    d.y = e.clientY;
    d.px += by;
    if (held) {
      rub(by / WASH_PX);
      return;
    }
    const [u, v] = at(e);
    pointer.current.u = u;
    pointer.current.v = v;
  };
  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    pointer.current.isDown = false;
    if (d.px <= TAP_PX) {
      if (held) rub(0.12);
      else pointer.current.tap = at(e);
    }
  };

  const now = yearsAt(yearsT);
  const find = washed >= 1 ? digFind(held) : undefined;
  const mine = digFinds().filter((f) => found.includes(f.id));
  const words =
    stage === "years"
      ? yearsWords(yearsT)
      : isDone || isHoldDone || (isOut && stage === "pit")
        ? ""
        : said;

  return (
    <div
      data-testid="shipwreck-dig"
      className="absolute inset-0 select-none overflow-hidden bg-[#8fb8da] dark:bg-[#8fb8da]"
    >
      <div
        className="absolute inset-0 touch-none"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          drag.current = null;
          pointer.current.isDown = false;
        }}
      >
        <ShipwreckErrorBoundary>
          <DigScene
            visit={visit}
            stage={stage}
            hold={hold}
            taken={taken}
            held={held}
            washed={washed}
            knocks={knocks}
            pumps={pumps}
            isFlooding={isFlooding}
            isClearing={isClearing}
            isFound={isFoundHer}
            isReducedMotion={isReducedMotion}
            pointer={pointer}
            keys={keys}
            clock={clock}
            infoRef={infoRef}
            pictureRef={pictureRef}
            onEvent={onEvent}
            onReady={() => setReady(true)}
          />
        </ShipwreckErrorBoundary>
      </div>
      {!isReady && (
        <div
          role="status"
          className="pointer-events-none absolute inset-0 grid place-items-center"
        >
          <p className={`${CARD} px-7 py-4 text-2xl font-bold`}>
            Getting the shovels…
          </p>
        </div>
      )}

      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <button
          type="button"
          aria-label="Back to the ship"
          data-testid="shipwreck-dig-back"
          onClick={onBack}
          className={ROUND}
        >
          <Icon name="back" className="size-7" />
        </button>
        <div className="flex min-w-0 flex-col items-center gap-2">
          {stage === "years" && isReady && (
            <p
              data-testid="shipwreck-dig-year"
              className={`${CARD} px-7 py-1 text-4xl font-black tabular-nums sm:text-6xl short:text-3xl`}
            >
              {now.year}
            </p>
          )}
          {stage === "pit" && (
            <div
              className={`${CARD} w-56 px-4 py-2 sm:w-72`}
              role="progressbar"
              aria-label="How much of her is dug out"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(
                (Math.min(share, OUT_AT) / OUT_AT) * 100
              )}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 100 8"
                preserveAspectRatio="none"
                className="block h-4 w-full overflow-hidden rounded-full"
              >
                <rect
                  width="100"
                  height="8"
                  className="fill-amber-950/25 dark:fill-slate-700"
                />
                <rect
                  width={100 * Math.min(1, share / OUT_AT)}
                  height="8"
                  className="fill-amber-500 dark:fill-amber-400"
                />
              </svg>
            </div>
          )}
          {stage === "hold" && (
            <p
              data-testid="shipwreck-dig-count"
              className={`${CARD} px-5 py-2 text-lg font-extrabold leading-tight tabular-nums sm:text-2xl`}
            >
              {allGot} of {total} treasures
            </p>
          )}
          <p
            aria-live="polite"
            data-testid="shipwreck-dig-words"
            className={`max-w-xl text-balance text-center text-base font-semibold sm:text-xl ${
              words && isReady ? `${CARD} px-4 py-2` : ""
            }`}
          >
            {isReady ? words : ""}
          </p>
        </div>
        <button
          type="button"
          aria-label={isSoundOn ? "Turn sound off" : "Turn sound on"}
          data-testid="shipwreck-dig-sound"
          onClick={onSound}
          className={ROUND}
        >
          <Icon name={isSoundOn ? "sound" : "mute"} className="size-7" />
        </button>
      </div>

      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-center gap-3 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        {isReady && stage === "years" && (
          <div className="flex w-full max-w-3xl flex-col items-center gap-3 short:flex-row">
            <div
              className={`${CARD} pointer-events-auto flex w-full items-center gap-3 px-3 py-1`}
            >
              <button
                type="button"
                aria-label={isPaused ? "Play" : "Pause"}
                data-testid="shipwreck-dig-pause"
                onClick={() => {
                  if (isPaused && yearsT >= YEARS_S) clock.current.to = 0;
                  clock.current.isHeld = !isPaused;
                  setPaused(!isPaused);
                }}
                className={`grid size-12 shrink-0 touch-manipulation place-items-center rounded-full bg-slate-200 text-slate-900 active:scale-95 dark:bg-slate-700 dark:text-slate-50 ${FOCUS}`}
              >
                <Icon name={isPaused ? "play" : "pause"} className="size-6" />
              </button>
              <div className="min-w-0 flex-1">
                <input
                  type="range"
                  min={0}
                  max={YEARS_S}
                  step={0.05}
                  value={yearsT}
                  aria-label="Drag the years back and forth"
                  aria-valuetext={String(now.year)}
                  data-testid="shipwreck-dig-time"
                  className="block h-12 w-full touch-none accent-sky-600 short:h-10 dark:accent-sky-400"
                  onPointerDown={() => {
                    clock.current.isHeld = true;
                    hasDragged.current = true;
                  }}
                  onPointerUp={() => {
                    clock.current.isHeld = isPaused;
                  }}
                  onPointerCancel={() => {
                    clock.current.isHeld = isPaused;
                  }}
                  onKeyDown={(e) => {
                    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
                    if (!by) return;
                    e.preventDefault();
                    hasDragged.current = true;
                    clock.current.to = yearsT + by;
                  }}
                  onChange={(e) => {
                    hasDragged.current = true;
                    clock.current.to = Number(e.target.value);
                  }}
                />
                <p className="-mt-2 pb-1 text-center text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Nobody knows just how fast the years did it. We guessed!
                </p>
              </div>
            </div>
            <button
              type="button"
              data-testid="shipwreck-dig-skip"
              onClick={goSearch}
              className={`${MAIN} shrink-0 whitespace-nowrap`}
            >
              {yearsT >= YEARS_S - 0.1
                ? "Go and find her"
                : "Skip to the digging"}
              <Icon name="go" className="size-6" />
            </button>
          </div>
        )}
        {isReady && stage === "search" && isFoundHer && (
          <button
            ref={nextRef}
            type="button"
            data-testid="shipwreck-dig-here"
            onClick={goPit}
            className={`${MAIN} sm:min-h-16 sm:px-9 sm:text-2xl`}
          >
            <Icon name="dig" className="size-7" />
            Dig here!
          </button>
        )}
        {isReady && stage === "search" && !isFoundHer && (
          <>
            <button
              type="button"
              data-testid="shipwreck-dig-years"
              onClick={() => again(true)}
              className={OTHER}
            >
              Watch what happened
            </button>
            <button
              ref={shelfRef}
              type="button"
              data-testid="shipwreck-dig-museum"
              onClick={() => setShelfOpen(true)}
              className={OTHER}
            >
              My museum
            </button>
          </>
        )}
        {stage === "pit" && isFlooding && !allPumps && (
          <button
            type="button"
            data-testid="shipwreck-dig-pump"
            onClick={() =>
              pumpOn(
                Array.from({ length: PUMPS }).findIndex((_, i) => !pumps[i])
              )
            }
            className={MAIN}
          >
            Switch on a pump! ({PUMPS - pumps.filter(Boolean).length} left)
          </button>
        )}
        {stage === "pit" && isOut && (
          <div
            role="dialog"
            aria-label="There she is"
            data-testid="shipwreck-dig-out"
            className={`${CARD} pointer-events-auto flex w-full max-w-xl flex-col items-center gap-2 p-4 text-center short:max-w-3xl short:flex-row short:p-2.5`}
          >
            <p className="text-lg font-semibold leading-snug sm:text-2xl">
              {OUT_WORDS}
            </p>
            <button
              ref={nextRef}
              type="button"
              data-testid="shipwreck-dig-in"
              onClick={() => goHold(0)}
              className={`${MAIN} mt-1 shrink-0`}
            >
              Climb in!
            </button>
          </div>
        )}
        {stage === "hold" && held && !find && (
          <button
            type="button"
            data-testid="shipwreck-dig-wash"
            onClick={() => rub(0.35)}
            className={MAIN}
          >
            Wash it!
          </button>
        )}
        {find && (
          <div
            role="dialog"
            aria-label={find.name}
            data-testid="shipwreck-dig-find"
            className={`${CARD} pointer-events-auto flex w-full max-w-xl flex-col items-center gap-2 p-4 text-center sm:p-5 short:max-w-3xl short:gap-1 short:p-2.5`}
          >
            <h2 className="text-2xl font-extrabold sm:text-3xl short:text-xl">
              {find.name}
            </h2>
            <p className="text-base sm:text-lg short:text-sm">{find.line}</p>
            <p
              aria-live="polite"
              className="text-lg font-semibold leading-snug sm:text-xl short:text-base"
            >
              {hasBitten ? PICKLE.words : find.fact}
            </p>
            <div className="mt-1 flex flex-wrap justify-center gap-3">
              {find.id === "pickles" && !hasBitten && (
                <button
                  type="button"
                  data-testid="shipwreck-dig-bite"
                  onClick={() => {
                    setBitten(true);
                    play("crunch");
                    nextRef.current?.focus({ preventScroll: true });
                  }}
                  className={OTHER}
                >
                  {PICKLE.ask}
                </button>
              )}
              <button
                ref={nextRef}
                type="button"
                data-testid="shipwreck-dig-next"
                onClick={putAway}
                className={MAIN}
              >
                Into my museum!
              </button>
            </div>
          </div>
        )}
        {isHoldDone && (
          <button
            ref={nextRef}
            type="button"
            data-testid="shipwreck-dig-hold"
            onClick={() => goHold(hold + 1)}
            className={`${MAIN} sm:min-h-16 sm:px-9 sm:text-2xl`}
          >
            All out! Climb to the next hold
          </button>
        )}
        {isDone && (
          <div
            role="dialog"
            aria-label="You dug up everything"
            data-testid="shipwreck-dig-done"
            className={`${CARD} pointer-events-auto flex w-full max-w-2xl flex-col items-center gap-2 p-5 text-center short:p-3`}
          >
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              {mine.length >= digFinds().length
                ? "Your museum is full!"
                : `${total} treasures out of the mud!`}
            </h2>
            <p className="text-lg leading-snug">
              {mine.length >= digFinds().length
                ? "You found one of everything. What a digger!"
                : "She still has more. She'll hide them somewhere new next time."}
            </p>
            <div className="mt-1 flex flex-wrap justify-center gap-3">
              <button
                ref={nextRef}
                type="button"
                data-testid="shipwreck-dig-again"
                onClick={() => again(false)}
                className={MAIN}
              >
                Dig again!
              </button>
              <button
                type="button"
                data-testid="shipwreck-dig-museum-done"
                onClick={() => setShelfOpen(true)}
                className={OTHER}
              >
                My museum
              </button>
              <button type="button" onClick={onBack} className={OTHER}>
                Back to the ship
              </button>
            </div>
          </div>
        )}
      </div>
      {isShelfOpen && (
        <FindShelf
          title="My museum"
          countLine={`${mine.length} of ${digFinds().length} treasures found`}
          closeLabel="Back to the dig"
          mine={mine}
          missing={digFinds().length - mine.length}
          testId="shipwreck-dig-shelf"
          pictureRef={pictureRef}
          onClose={() => {
            setShelfOpen(false);
            (shelfRef.current ?? nextRef.current)?.focus({
              preventScroll: true,
            });
          }}
        />
      )}
    </div>
  );
}
