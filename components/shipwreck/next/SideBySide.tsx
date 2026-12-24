"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  createPlaybackStore,
  type PlaybackStore,
} from "@/lib/shipwreck/playback";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import { sampleTrack } from "@/lib/shipwreck/sim/track";
import { SHIPWRECK_VERSION } from "@/lib/shipwreck/version";
import { FILM_S, SHOTS, filmAt, shotStart } from "./film";
import type { Night } from "./Night";

const OldNight = dynamic(() => import("./OldNight"), { ssr: false });

type Layout = "side" | "wipe" | "new";

declare global {
  interface Window {
    /** Drives the page for checks and recordings. */
    __sideBySide?: {
      seek(film: number): void;
      play(on: boolean): void;
      layout(l: Layout): void;
      ready(): boolean;
      film(): number;
      frameMs(): number;
      canvas(): HTMLCanvasElement | null;
    };
  }
}

interface Clock {
  film: number;
  isPlaying: boolean;
  /** Set by a scrub: the old scene is told to jump, not run. */
  jump: boolean;
}

/** The old scene's store, its clock taken from the film's. */
function createFilmStore(clock: Clock): PlaybackStore {
  const store = createPlaybackStore();
  let last = -1;
  store.setState({
    tick() {
      const s = store.getState();
      if (!s.track || !s.done) return;
      const m = filmAt(clock.film);
      if (s.playing !== clock.isPlaying)
        store.setState({ playing: clock.isPlaying });
      if (m.index !== last || clock.jump || m.t < s.t) {
        clock.jump = false;
        last = m.index;
        s.seek(m.t);
        return;
      }
      if (m.t !== s.t)
        store.setState({ t: m.t, realT: sampleTrack(s.track, m.t).realT });
    },
  });
  store.getState().setQuality("high");
  store.getState().start(titanic, titanic.realNight, {});
  store.getState().setCamera("cinematic");
  return store;
}

const HAS_HOOKS =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_E2E === "1";

const pill =
  "rounded-full px-3 py-2.5 text-xs font-medium transition-colors sm:text-sm";
const on = "bg-amber-200 text-slate-950";
const off = "bg-white/10 text-slate-200 hover:bg-white/20";

/**
 * The Titanic's sinking twice, on one clock: the game's scene as it ships,
 * and the same ship and the same simulation drawn by a new renderer.
 */
export default function SideBySide() {
  const clock = useRef<Clock>({ film: 0, isPlaying: true, jump: true });
  const night = useRef<Night | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const newPane = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLInputElement>(null);
  const isShared = useRef(true);
  const [store, setStore] = useState<PlaybackStore | null>(null);
  const [status, setStatus] = useState("Working out the night…");
  const [layout, setLayout] = useState<Layout>("side");
  const [split, setSplit] = useState(50);
  const [sharesCamera, setSharesCamera] = useState(true);
  const [isPlaying, setPlaying] = useState(true);
  const [isOrbit, setOrbit] = useState(false);
  const [shot, setShot] = useState(0);
  const frameMs = useRef(0);

  useEffect(() => {
    isShared.current = sharesCamera || layout === "wipe";
  }, [sharesCamera, layout]);

  const play = useCallback((next: boolean) => {
    if (next && clock.current.film >= FILM_S - 0.1) {
      clock.current.film = 0;
      clock.current.jump = true;
    }
    clock.current.isPlaying = next;
    setPlaying(next);
  }, []);
  const seek = useCallback((film: number) => {
    clock.current.film = Math.max(0, Math.min(FILM_S - 0.01, film));
    clock.current.jump = true;
  }, []);

  // The run is worked out once; both nights read the same track.
  useEffect(() => {
    const s = createFilmStore(clock.current);
    // With less motion asked for, the film waits for Play.
    // (past the opening fade, so there is something to see).
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      clock.current.isPlaying = false;
      clock.current.film = 5;
    }
    let raf = 0;
    let stopped = false;
    let made: Night | null = null;
    let last = 0;
    let slow = 0;
    let dpr = Math.min(1.5, window.devicePixelRatio || 1);
    let size = "";
    const fit = () => {
      const box = newPane.current;
      if (!box || !made) return;
      const key = `${box.clientWidth}x${box.clientHeight}@${dpr}`;
      if (key === size || box.clientWidth < 2) return;
      size = key;
      made.resize(box.clientWidth, box.clientHeight, dpr);
    };
    const loop = (now: number) => {
      if (stopped || !made) return;
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000 || 0.016);
      last = now;
      const c = clock.current;
      if (c.isPlaying) {
        c.film += dt;
        if (c.film >= FILM_S - 0.02) {
          c.film = FILM_S - 0.02;
          c.isPlaying = false;
          setPlaying(false);
        }
      }
      fit();
      made.render(c.film, dt, c.isPlaying);
      frameMs.current += (dt * 1000 - frameMs.current) * 0.05;
      // A machine that can't keep up draws fewer pixels.
      slow = frameMs.current > 27 ? slow + dt : 0;
      if (slow > 4 && dpr > 1) {
        dpr = Math.max(1, dpr - 0.25);
        slow = 0;
      }
      setShot(made.moment.index);
      if (bar.current && document.activeElement !== bar.current)
        bar.current.value = String(c.film);
      else if (bar.current && c.isPlaying) bar.current.value = String(c.film);
    };
    const work = () => {
      if (stopped) return;
      const st = s.getState();
      if (!st.done) {
        st.pump(40);
        setStatus(`Working out the night… ${Math.round(st.progress * 100)}%`);
        setTimeout(work, 0);
        return;
      }
      setStatus("Building the ship…");
      import("./Night")
        .then(({ Night: N }) => {
          const track = s.getState().track;
          if (stopped || !canvas.current || !track) return;
          made = new N(canvas.current, track);
          night.current = made;
          s.getState().play();
          setStore(s);
          setStatus("");
          setPlaying(clock.current.isPlaying);
          last = performance.now();
          raf = requestAnimationFrame(loop);
        })
        .catch(() => {
          if (!stopped)
            setStatus("This device can't draw it. Try it on a computer.");
        });
    };
    work();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      night.current = null;
      made?.dispose();
      s.getState().reset();
    };
  }, []);

  useEffect(() => {
    if (!HAS_HOOKS) return;
    window.__sideBySide = {
      seek,
      play,
      layout: setLayout,
      ready: () => night.current !== null,
      film: () => clock.current.film,
      frameMs: () => frameMs.current,
      canvas: () => canvas.current,
    };
    return () => {
      delete window.__sideBySide;
    };
  }, [seek, play]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        play(!clock.current.isPlaying);
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        if (e.target instanceof HTMLInputElement) return;
        const i = filmAt(clock.current.film).index;
        seek(shotStart(Math.max(0, i + (e.key === "ArrowRight" ? 1 : -1))));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [play, seek]);

  const drag = useRef<{ x: number; y: number; isWipe: boolean } | null>(null);
  const onDown = (e: ReactPointerEvent, isWipe: boolean) => {
    if (e.target instanceof HTMLButtonElement) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, isWipe };
  };
  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (d.isWipe) {
      const r = stage.current?.getBoundingClientRect();
      if (r)
        setSplit(
          Math.max(2, Math.min(98, ((e.clientX - r.left) / r.width) * 100))
        );
      return;
    }
    const n = night.current;
    if (!n) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!n.orbit) {
      if (Math.hypot(dx, dy) < 5) return;
      n.orbit = n.orbitFromView();
      setOrbit(true);
    }
    d.x = e.clientX;
    d.y = e.clientY;
    n.orbit.yaw += dx * 0.005;
    n.orbit.pitch = Math.max(-1.2, Math.min(1.4, n.orbit.pitch + dy * 0.004));
  };
  const onUp = () => {
    drag.current = null;
  };
  const onWheel = (e: React.WheelEvent) => {
    const o = night.current?.orbit;
    if (o)
      o.dist = Math.max(12, Math.min(900, o.dist * Math.exp(e.deltaY * 0.001)));
  };

  const now = SHOTS[shot];
  const oldBox =
    layout === "side"
      ? "inset-x-0 top-0 h-1/2 landscape:inset-y-0 landscape:right-auto landscape:h-full landscape:w-1/2"
      : "inset-0";
  const newBox =
    layout === "side"
      ? "inset-x-0 bottom-0 h-1/2 landscape:inset-y-0 landscape:left-auto landscape:h-full landscape:w-1/2"
      : "inset-0";
  return (
    <main className="fixed inset-0 flex touch-none flex-col overflow-hidden bg-slate-950 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] text-slate-100 select-none">
      <div
        ref={stage}
        className="relative min-h-0 flex-1 cursor-grab overflow-hidden active:cursor-grabbing"
        onPointerDown={(e) => onDown(e, false)}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onWheel={onWheel}
      >
        {layout !== "new" && (
          <div className={`pointer-events-none absolute ${oldBox}`}>
            {store && (
              <OldNight
                store={store}
                getCamera={() =>
                  isShared.current ? (night.current?.camera ?? null) : null
                }
              />
            )}
          </div>
        )}
        <div
          ref={newPane}
          className={`pointer-events-none absolute overflow-hidden ${newBox} ${layout === "wipe" ? "[clip-path:inset(0_0_0_var(--split))]" : ""}`}
          style={{ "--split": `${split}%` } as React.CSSProperties}
        >
          <canvas ref={canvas} className="block h-full w-full" />
        </div>
        {layout === "side" && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-0.5 bg-slate-950 landscape:inset-x-auto landscape:inset-y-0 landscape:left-1/2 landscape:h-full landscape:w-0.5" />
        )}
        {layout === "wipe" && (
          <div
            role="slider"
            aria-label="Slide between the two versions"
            aria-valuenow={Math.round(split)}
            tabIndex={0}
            className="absolute inset-y-0 left-[var(--split)] flex w-11 -translate-x-1/2 cursor-ew-resize items-center justify-center"
            style={{ "--split": `${split}%` } as React.CSSProperties}
            onKeyDown={(e) => {
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              e.stopPropagation();
              e.nativeEvent.stopImmediatePropagation();
              const by = e.key === "ArrowRight" ? 4 : -4;
              setSplit((v) => Math.max(2, Math.min(98, v + by)));
            }}
            onPointerDown={(e) => onDown(e, true)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <span className="absolute inset-y-0 w-0.5 bg-white/70" />
            <span className="relative grid size-10 place-items-center rounded-full bg-white text-base text-slate-900">
              ↔
            </span>
          </div>
        )}
        {layout !== "new" && (
          <p className="pointer-events-none absolute top-3 left-3 rounded-md bg-slate-950/60 px-2.5 py-1 text-xs font-medium sm:text-sm">
            In the game now ({SHIPWRECK_VERSION})
          </p>
        )}
        <p
          className={`pointer-events-none absolute rounded-md bg-amber-200 px-2.5 py-1 text-xs font-medium text-slate-950 sm:text-sm ${layout === "side" ? "top-[calc(50%+0.75rem)] left-3 landscape:top-3 landscape:left-[calc(50%+0.75rem)]" : "top-3 right-3"}`}
        >
          Opus 5.6
        </p>
        {status && (
          <p className="absolute inset-0 grid place-items-center bg-slate-950 text-sm text-slate-300">
            {status}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2 px-4 py-3">
        <div className="flex items-baseline gap-3">
          <span className="text-sm text-amber-200 tabular-nums">
            {now.clock}
          </span>
          <span className="truncate text-sm font-medium sm:text-base">
            {now.title}
          </span>
        </div>
        <input
          ref={bar}
          type="range"
          min={0}
          max={FILM_S}
          step={0.05}
          defaultValue={0}
          aria-label="Place in the film"
          className="h-6 w-full touch-none accent-amber-200"
          onChange={(e) => seek(Number(e.target.value))}
          onPointerUp={(e) => e.currentTarget.blur()}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={`${pill} ${on} min-w-16`}
            onClick={() => play(!isPlaying)}
          >
            {isPlaying ? "Pause" : "Play"}
          </button>
          {(
            [
              ["side", "Side by side"],
              ["wipe", "Slider"],
              ["new", "New only"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={layout === id}
              className={`${pill} ${layout === id ? on : off}`}
              onClick={() => setLayout(id)}
            >
              {label}
            </button>
          ))}
          {layout === "side" && (
            <button
              type="button"
              aria-pressed={!sharesCamera}
              className={`${pill} ${sharesCamera ? off : on}`}
              onClick={() => setSharesCamera((v) => !v)}
            >
              Game&apos;s own camera
            </button>
          )}
          {isOrbit && (
            <button
              type="button"
              className={`${pill} ${off}`}
              onClick={() => {
                if (night.current) night.current.orbit = null;
                setOrbit(false);
              }}
            >
              Back to the film&apos;s camera
            </button>
          )}
          <Link href="/shipwreck" className={`${pill} ${off} ml-auto`}>
            Back to Shipwreck
          </Link>
        </div>
      </div>
    </main>
  );
}
