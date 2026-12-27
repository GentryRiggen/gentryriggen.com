"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { VoiceEngine } from "@/components/game-audio/primitives";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { playCue } from "../audio/voices";
import Icon from "../ui/Icon";
import { PRIMARY, ROUND, ROUND_ON, SECONDARY } from "../ui/styles";
import { FILM_S, SHOTS, shotStart } from "./film";
import { createFilmStore, type FilmClock } from "./filmStore";
import type { Night } from "./Night";
import { createScorePlayer, type ScorePlayer } from "./scorePlayer";

interface TitanicFilmProps {
  isSoundOn: boolean;
  onSound: () => void;
  /** The crowd jumping from her rails (1.82). */
  isPeopleOn: boolean;
  onPeople: () => void;
  isMusicOn: boolean;
  onMusic: () => void;
  /** The game's audio, for the score (null until it may sound). */
  engine: () => VoiceEngine | null;
  /** Her run, for the game's sounds to follow (null: it has gone). */
  onRun: (run: PlaybackStore | null) => void;
  onBack: () => void;
}

declare global {
  interface Window {
    /** Drives the film for checks (dev and e2e builds only). */
    __titanicFilm?: {
      seek(film: number): void;
      play(on: boolean): void;
      isReady(): boolean;
      film(): number;
      frameMs(): number;
      pixels(): number;
    };
  }
}

const HAS_HOOKS =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_E2E === "1";

/** The controls go this long after the last touch (ms). */
const HIDE_AFTER_MS = 3500;
/** Sharpness: canvas pixels per CSS pixel. A tablet starts lower, and any
 *  device that can't keep up steps down to the least. */
const MOST_PIXELS = 1.5;
const TOUCH_PIXELS = 1.25;
const LEAST_PIXELS = 0.6;
/** The Carpathia's whistle as she comes in, and everybody safe (film s). */
const HEARD = [
  { at: shotStart(SHOTS.length - 1) + 2.5, cue: "whistle" },
  { at: FILM_S - 5, cue: "cheer" },
] as const;
/** How much of the crowd a tablet or a phone draws. */
const TOUCH_CROWD = 0.62;

/**
 * The Titanic's last night as a film (1.72): her model and her real run,
 * drawn by the renderer in `Night`, with the game's own sounds. Since 1.82
 * a great crowd jumps from her and the Carpathia takes every one of them aboard
 * (`leapers`), over music written for it (`score`); each has its switch. It takes the
 * stage's place, so there is one WebGL context at a time.
 */
export default function TitanicFilm({
  isSoundOn,
  onSound,
  isPeopleOn,
  onPeople,
  isMusicOn,
  onMusic,
  engine,
  onRun,
  onBack,
}: TitanicFilmProps) {
  const clock = useRef<FilmClock>({ film: 0, isPlaying: true, jump: true });
  const night = useRef<Night | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLInputElement>(null);
  const frameMs = useRef(16);
  const pixels = useRef(MOST_PIXELS);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">(
    "loading"
  );
  const [progress, setProgress] = useState(0);
  const [isPlaying, setPlaying] = useState(true);
  const [isOver, setOver] = useState(false);
  const [isOrbit, setOrbit] = useState(false);
  const [shot, setShot] = useState(0);
  const [isShown, setShown] = useState(true);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // What the frame loop reads: it outlives every render.
  const wants = useRef({ isSoundOn, isPeopleOn, isMusicOn, engine });
  useEffect(() => {
    wants.current = { isSoundOn, isPeopleOn, isMusicOn, engine };
    night.current?.setPeople(isPeopleOn);
  }, [isSoundOn, isPeopleOn, isMusicOn, engine]);

  /** Shows the controls, and puts them away again after a while. */
  const wake = useCallback(() => {
    setShown(true);
    if (hideTimer.current !== null) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setShown(false), HIDE_AFTER_MS);
  }, []);
  useEffect(
    () => () => {
      if (hideTimer.current !== null) clearTimeout(hideTimer.current);
    },
    []
  );

  const seek = useCallback((film: number) => {
    clock.current.film = Math.max(0, Math.min(FILM_S - 0.01, film));
    clock.current.jump = true;
    setOver(false);
  }, []);
  const play = useCallback(
    (next: boolean) => {
      if (next && clock.current.film >= FILM_S - 0.1) seek(0);
      clock.current.isPlaying = next;
      setPlaying(next);
    },
    [seek]
  );

  useEffect(() => {
    const c = clock.current;
    // With less motion asked for, the film waits for Play (past the opening
    // fade, so there is something to see).
    const isStill = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (isStill) {
      c.isPlaying = false;
      c.film = 5;
    }
    const run = createFilmStore(c);
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    pixels.current = Math.min(
      isTouch ? TOUCH_PIXELS : MOST_PIXELS,
      window.devicePixelRatio || 1
    );
    let raf = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let isStopped = false;
    let made: Night | null = null;
    let last = 0;
    let slow = 0;
    let score: { player: ScorePlayer; on: VoiceEngine } | null = null;
    const playScore = (isGoing: boolean) => {
      const w = wants.current;
      const e = w.isSoundOn ? w.engine() : null;
      if (score && e && score.on !== e) {
        score.player.dispose();
        score = null;
      }
      if (e && w.isMusicOn && isGoing)
        score = score ?? { player: createScorePlayer(e), on: e };
      score?.player.update(c.film, isGoing && !!e && w.isMusicOn);
    };
    let size = "";
    const element = canvas.current;
    const fail = () => {
      if (isStopped) return;
      cancelAnimationFrame(raf);
      onRun(null);
      setStatus("failed");
    };
    // The device took the picture's memory back: say so, with a way out.
    const onLost = (e: Event) => {
      e.preventDefault();
      fail();
    };
    element?.addEventListener("webglcontextlost", onLost);

    const loop = (now: number) => {
      if (isStopped || !made) return;
      raf = requestAnimationFrame(loop);
      const real = (now - last) / 1000 || 0.016;
      const dt = Math.min(0.1, real);
      last = now;
      if (c.isPlaying) {
        const was = c.film;
        c.film += dt;
        const w = wants.current;
        for (const h of w.isSoundOn && w.isPeopleOn ? HEARD : [])
          if (was < h.at && c.film >= h.at) {
            const e = w.engine();
            if (e) playCue(e, h.cue, 1);
          }
        if (c.film >= FILM_S - 0.02) {
          c.film = FILM_S - 0.02;
          c.isPlaying = false;
          setPlaying(false);
          setOver(true);
        }
      }
      const box = stage.current;
      if (box && box.clientWidth > 1) {
        const key = `${box.clientWidth}x${box.clientHeight}@${pixels.current}`;
        if (key !== size) {
          size = key;
          made.resize(box.clientWidth, box.clientHeight, pixels.current);
        }
      }
      made.render(c.film, dt, c.isPlaying);
      playScore(c.isPlaying);
      run.getState().tick(dt, now / 1000);
      // A gap (the app was away, a cut) says nothing about the speed.
      if (real < 0.25)
        frameMs.current += (real * 1000 - frameMs.current) * 0.05;
      slow = frameMs.current > 27 ? slow + dt : 0;
      if (slow > 1.5 && pixels.current > LEAST_PIXELS) {
        pixels.current = Math.max(LEAST_PIXELS, pixels.current - 0.2);
        slow = 0;
      }
      setShot(made.moment.index);
      if (bar.current) bar.current.value = String(c.film);
    };
    const work = () => {
      if (isStopped) return;
      const s = run.getState();
      if (!s.done) {
        s.pump(30);
        setProgress(s.progress);
        timer = setTimeout(work, 0);
        return;
      }
      setProgress(1);
      import("./Night")
        .then(({ Night: N }) => {
          const track = run.getState().track;
          if (isStopped || !element || !track) return;
          made = new N(element, track, isTouch ? TOUCH_CROWD : 1);
          made.setPeople(wants.current.isPeopleOn);
          made.onSplash = (far) => {
            const e = wants.current.isSoundOn ? wants.current.engine() : null;
            if (e && c.isPlaying) playCue(e, "plunk", 0.75 / (1 + far / 45));
          };
          night.current = made;
          run.getState().play();
          onRun(run);
          setPlaying(c.isPlaying);
          setStatus("ready");
          wake();
          last = performance.now();
          raf = requestAnimationFrame(loop);
        })
        .catch(fail);
    };
    timer = setTimeout(work, 0);
    return () => {
      isStopped = true;
      cancelAnimationFrame(raf);
      if (timer !== null) clearTimeout(timer);
      element?.removeEventListener("webglcontextlost", onLost);
      night.current = null;
      score?.player.dispose();
      onRun(null);
      made?.dispose(true);
      run.getState().reset();
    };
  }, [onRun, wake]);

  useEffect(() => {
    if (!HAS_HOOKS) return;
    window.__titanicFilm = {
      seek,
      play,
      isReady: () => night.current !== null,
      film: () => clock.current.film,
      frameMs: () => frameMs.current,
      pixels: () => pixels.current,
    };
    return () => {
      delete window.__titanicFilm;
    };
  }, [seek, play]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onBack();
      else if (e.key === " " && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        play(!clock.current.isPlaying);
      }
      wake();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onBack, play, wake]);

  // One finger looks round; two pinch nearer and further.
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);
  const orbit = () => {
    const n = night.current;
    if (!n) return null;
    if (!n.orbit) {
      n.orbit = n.orbitFromView();
      setOrbit(true);
    }
    return n.orbit;
  };
  const zoom = (by: number) => {
    const o = orbit();
    if (o) o.dist = Math.max(12, Math.min(900, o.dist * by));
  };
  const onDown = (e: ReactPointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    if (touches.current.size === 0) moved.current = 0;
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onMove = (e: ReactPointerEvent) => {
    const all = touches.current;
    const was = all.get(e.pointerId);
    if (!was || status !== "ready") return;
    const dx = e.clientX - was.x;
    const dy = e.clientY - was.y;
    if (all.size === 2) {
      const other = [...all].find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(was.x - other.x, was.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      moved.current += 10;
      if (before > 10 && after > 10) zoom(before / after);
    } else if (all.size === 1) {
      moved.current += Math.hypot(dx, dy);
      if (moved.current > 8) {
        const o = orbit();
        if (o) {
          o.yaw += dx * 0.005;
          o.pitch = Math.max(-1.2, Math.min(1.4, o.pitch + dy * 0.004));
        }
      }
    }
    all.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onUp = (e: ReactPointerEvent) => {
    if (!touches.current.delete(e.pointerId) || touches.current.size > 0)
      return;
    // A tap shows the controls, or puts them away.
    if (moved.current <= 8 && isShown && isPlaying) setShown(false);
    else wake();
  };

  const isUp = isShown || !isPlaying || isOver || status !== "ready";
  const fade = `transition-opacity duration-300 motion-reduce:transition-none ${
    isUp ? "opacity-100" : "invisible opacity-0"
  }`;
  const now = SHOTS[shot];
  return (
    <main
      data-testid="shipwreck-film"
      className="absolute inset-0 overflow-hidden bg-black text-slate-50 select-none"
    >
      <h1 className="sr-only">The Titanic&apos;s last night</h1>
      <div
        ref={stage}
        className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onWheel={(e) => zoom(Math.exp(e.deltaY * 0.001))}
      >
        <canvas ref={canvas} className="block h-full w-full" />
      </div>

      {status !== "ready" && (
        <div
          // safe-area-ok: words in the middle of the screen
          className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-slate-950 px-6 text-center"
        >
          {status === "loading" ? (
            <>
              <p role="status" className="text-2xl font-semibold">
                Getting the Titanic ready…
              </p>
              <div className="h-2 w-56 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full w-[var(--done)] rounded-full bg-sky-400"
                  style={
                    {
                      "--done": `${Math.round(10 + progress * 85)}%`,
                    } as React.CSSProperties
                  }
                />
              </div>
            </>
          ) : (
            <>
              <p role="alert" className="max-w-md text-2xl font-semibold">
                This film is too much for this device. You can still sink her in
                the game!
              </p>
              <button type="button" onClick={onBack} className={PRIMARY}>
                Back to the ships
              </button>
            </>
          )}
        </div>
      )}

      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 ${SAFE_TOP} ${SAFE_SIDES} ${fade}`}
      >
        <button
          type="button"
          aria-label="Back to the ships"
          data-testid="shipwreck-film-back"
          onClick={onBack}
          className={ROUND}
        >
          <Icon name="back" className="size-8" />
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="People jumping in"
            aria-pressed={isPeopleOn}
            data-testid="shipwreck-film-people"
            onClick={() => {
              onPeople();
              wake();
            }}
            className={isPeopleOn ? ROUND_ON : ROUND}
          >
            <Icon name="jump" className="size-8" />
          </button>
          <button
            type="button"
            aria-label="Music"
            aria-pressed={isMusicOn}
            data-testid="shipwreck-film-music"
            onClick={() => {
              onMusic();
              wake();
            }}
            className={isMusicOn ? ROUND_ON : ROUND}
          >
            <Icon name={isMusicOn ? "music" : "music-off"} className="size-8" />
          </button>
          <button
            type="button"
            aria-label={isSoundOn ? "Turn sound off" : "Turn sound on"}
            data-testid="shipwreck-film-sound"
            onClick={() => {
              onSound();
              wake();
            }}
            className={ROUND}
          >
            <Icon name={isSoundOn ? "sound" : "mute"} className="size-8" />
          </button>
        </div>
      </div>

      {status === "ready" && isOver && (
        <div
          // safe-area-ok: two buttons in the middle of the screen
          className="pointer-events-none absolute inset-0 flex flex-wrap content-center items-center justify-center gap-3 px-4"
        >
          <button
            type="button"
            onClick={onBack}
            data-testid="shipwreck-film-done"
            className={PRIMARY}
          >
            <Icon name="check" className="size-8" />
            Done
          </button>
          <button
            type="button"
            onClick={() => play(true)}
            className={SECONDARY}
          >
            <Icon name="replay" className="size-8" />
            Watch again
          </button>
        </div>
      )}

      {status === "ready" && (
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent pt-10 ${SAFE_BOTTOM} ${SAFE_SIDES} ${fade}`}
        >
          <div className="pointer-events-auto mx-auto flex w-full max-w-4xl flex-wrap items-center gap-x-4 gap-y-1">
            <button
              type="button"
              aria-label={isPlaying ? "Pause" : "Play"}
              data-testid="shipwreck-film-play"
              onClick={() => {
                play(!isPlaying);
                wake();
              }}
              className={ROUND}
            >
              <Icon name={isPlaying ? "pause" : "play"} className="size-8" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="flex flex-col font-semibold sm:flex-row sm:items-baseline sm:gap-3 sm:text-lg short:flex-row short:items-baseline short:gap-3">
                <span className="shrink-0 text-amber-200 tabular-nums">
                  {now.clock}
                </span>
                <span className="leading-tight">
                  {isPeopleOn ? now.title : (now.quiet ?? now.title)}
                </span>
              </p>
              <input
                ref={bar}
                type="range"
                min={0}
                max={FILM_S}
                step={0.05}
                defaultValue={0}
                aria-label="Place in the film"
                className="h-11 w-full touch-none accent-sky-400"
                onChange={(e) => {
                  seek(Number(e.target.value));
                  wake();
                }}
              />
            </div>
            {isOrbit && (
              <button
                type="button"
                aria-label="Back to the film's camera"
                data-testid="shipwreck-film-camera"
                onClick={() => {
                  if (night.current) night.current.orbit = null;
                  setOrbit(false);
                  wake();
                }}
                className={ROUND}
              >
                <Icon name="cinematic" className="size-8" />
              </button>
            )}
            <button
              type="button"
              aria-label="Next part"
              data-testid="shipwreck-film-next"
              disabled={shot >= SHOTS.length - 1}
              onClick={() => {
                seek(shotStart(shot + 1));
                wake();
              }}
              className={`${ROUND} disabled:opacity-40`}
            >
              <Icon name="fast" className="size-8" />
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
