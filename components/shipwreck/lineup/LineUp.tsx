"use client";

import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import {
  hitTest,
  layoutLineup,
  rowBounds,
  type LineupMode,
  type Placed,
} from "@/lib/shipwreck/lineup/layout";
import {
  clampView,
  fitView,
  metresPerPx,
  panBy,
  pinch,
  scaleBar,
  startView,
  toScreen,
  toWorld,
  zoomAt,
  type Point,
  type Size,
  type View,
} from "@/lib/shipwreck/lineup/view";
import { placeLabels } from "@/lib/shipwreck/lineup/labels";
import { cardWords } from "@/lib/shipwreck/lineup/words";
import type { ShipwreckLineupHooks } from "@/lib/shipwreck/testHooks";
import { getShip, SHIP_IDS } from "@/lib/shipwreck/ships";
import { resolveLivery, type ShipId } from "@/lib/shipwreck/ships/types";
import ShipwreckErrorBoundary from "../ui/ShipwreckErrorBoundary";
import Icon from "../ui/Icon";
import { PaintRows } from "../ui/LiveryButton";
import { FOCUS, PANEL, ROUND, SECONDARY } from "../ui/styles";
import type { LineUpRenderInfo } from "./LineUpScene";
import type { ShipStyle } from "@/lib/shipwreck/style";

const LineUpScene = dynamic(() => import("./LineUpScene"), { ssr: false });

interface LineUpProps {
  onBack: () => void;
  /** The paint the save gave each ship (missing, or one she does not
   *  have: her real paint). */
  liveries?: Partial<Record<ShipId, string>>;
  /** A ship repainted in her card: remember it (her paint in the game). */
  onLivery?: (ship: ShipId, id: string) => void;
  /** Each ship's own style (1.45, "Make her yours"). */
  styles?: Partial<Record<ShipId, ShipStyle>>;
}

/** Each ship's paint: the one asked for if it is hers, else her default. */
function resolveAll(
  asked: Partial<Record<ShipId, string>> | undefined
): Record<ShipId, string | null> {
  const out = {} as Record<ShipId, string | null>;
  for (const id of SHIP_IDS)
    out[id] = resolveLivery(getShip(id), asked?.[id] ?? null);
  return out;
}

/** A tap moves less than this, px. */
const TAP_PX = 10;
/** A finger's slop for small things, px. */
const FINGER_PX = 14;
/** The top bar's and the bottom dock's height, px. */
const TOP_BAR_PX = 92;
const BOTTOM_BAR_PX = 100;
/** How long the camera takes to frame a new row, ms. */
const FLY_MS = 900;

/** The `.dark` class on <html> (the site's theme), live. */
function subscribeDark(cb: () => void): () => void {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => obs.disconnect();
}
const readDark = () => document.documentElement.classList.contains("dark");

function outer(p: Placed) {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const b of p.boxes) {
    x0 = Math.min(x0, b.x0);
    x1 = Math.max(x1, b.x1);
    y0 = Math.min(y0, b.y0);
    y1 = Math.max(y1, b.y1);
  }
  return { x0, x1, y0, y1 };
}

/** Where an upright screen's first view starts: by the skyscraper. */
function startXOf(placed: Placed[]): number {
  const esb = placed.find((p) => p.item.id === "esb");
  return esb ? outer(esb).x0 - 20 : 0;
}

/** Where it reaches at least: past the first (longest) ship's bow. */
function endXOf(placed: Placed[]): number {
  const first = placed.find((p) => p.item.kind === "ship");
  return first ? outer(first).x1 + 20 : startXOf(placed);
}

function lerpView(a: View, b: View, t: number): View {
  return {
    cx: a.cx + (b.cx - a.cx) * t,
    cy: a.cy + (b.cy - a.cy) * t,
    halfW: Math.exp(
      Math.log(a.halfW) + (Math.log(b.halfW) - Math.log(a.halfW)) * t
    ),
  };
}

/**
 * Line them up: every ship and four landmarks at true scale, side by side
 * (the 3D in `LineUpScene`). Drag or pinch along the row, tap anything for
 * its size in words, stand the ships on their sterns.
 */
export default function LineUp({
  onBack,
  liveries,
  onLivery,
  styles,
}: LineUpProps) {
  const [mode, setMode] = useState<LineupMode>("lie");
  // Her paint in the row: the save's at the start (read once: nothing
  // else changes the save while the line-up is up), then each chip tapped.
  const [paints, setPaints] = useState(() => resolveAll(liveries));
  const repaint = useCallback(
    (ship: ShipId, id: string) => {
      if (paints[ship] === id) return;
      setPaints((p) => ({ ...p, [ship]: id }));
      onLivery?.(ship, id);
    },
    [paints, onLivery]
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [built, setBuilt] = useState({ built: 0, total: 0 });
  // The ships are standing up or lying down (labels and taps wait).
  const [turning, setTurning] = useState(false);
  const [size, setSize] = useState<Size | null>(null);
  const [view, setView] = useState<View | null>(null);
  const dark = useSyncExternalStore(subscribeDark, readDark, () => true);
  const reducedMotion = usePrefersReducedMotion();
  const placed = useMemo(() => layoutLineup(mode), [mode]);
  const bounds = useMemo(() => rowBounds(placed), [placed]);
  const stage = useRef<HTMLDivElement>(null);
  const infoRef = useRef<(() => LineUpRenderInfo) | null>(null);

  // The stage's size, live (rotation, split view).
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize({ w: r.width, h: r.height });
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const aspect = size ? size.w / size.h : 1;
  // The bars over the row: the row is framed between them.
  const pads = useMemo(
    () =>
      size
        ? { top: TOP_BAR_PX / size.h, bottom: BOTTOM_BAR_PX / size.h }
        : { top: 0, bottom: 0 },
    [size]
  );
  // Re-clamped to the row whenever the screen or the row changes.
  const fit = useMemo(
    () => fitView(bounds, aspect, pads),
    [bounds, aspect, pads]
  );
  const startOf = useCallback(
    (m: LineupMode, ps: Placed[]) =>
      startView(
        rowBounds(ps),
        startXOf(ps),
        m === "stand",
        aspect,
        pads,
        endXOf(ps)
      ),
    [aspect, pads]
  );
  const start = useMemo(() => startOf(mode, placed), [startOf, mode, placed]);
  // Until the first move: the start view.
  const shown = useMemo(
    () => (size ? clampView(view ?? start, bounds, aspect, pads) : null),
    [view, start, size, bounds, aspect, pads]
  );

  // The latest view, written as soon as a gesture moves it: two moves
  // before React commits must not lose the first.
  const live = useRef<View | null>(null);
  useEffect(() => {
    live.current = shown;
  }, [shown]);
  const commit = useCallback(
    (next: View) => {
      const v = clampView(next, bounds, aspect, pads);
      live.current = v;
      setView(v);
    },
    [bounds, aspect, pads]
  );

  // The camera's flight to a new framing (See them all, stand, lie).
  const flight = useRef(0);
  const flyTo = useCallback(
    (target: View) => {
      cancelAnimationFrame(flight.current);
      const from = live.current ?? shown;
      if (!from || reducedMotion) {
        live.current = target;
        setView(target);
        return;
      }
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / FLY_MS);
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const v = lerpView(from, target, e);
        live.current = v;
        setView(v);
        if (t < 1) flight.current = requestAnimationFrame(tick);
      };
      flight.current = requestAnimationFrame(tick);
    },
    [shown, reducedMotion]
  );
  useEffect(() => () => cancelAnimationFrame(flight.current), []);

  const changeMode = useCallback(
    (next: LineupMode) => {
      if (next === mode) return;
      setMode(next);
      setSelected(null);
      flyTo(startOf(next, layoutLineup(next)));
    },
    [mode, startOf, flyTo]
  );

  // Gestures: one finger drags, two pinch, a still tap picks.
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{ start: Point; tap: boolean } | null>(null);
  const local = (e: { clientX: number; clientY: number }): Point => {
    const r = stage.current?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  };
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    cancelAnimationFrame(flight.current);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    gesture.current =
      pointers.current.size === 1 ? { start: p, tap: true } : null;
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const prev = pointers.current.get(e.pointerId);
    const cur = live.current ?? shown;
    if (!prev || !size || !cur) return;
    const p = local(e);
    const g = gesture.current;
    if (g && Math.hypot(p.x - g.start.x, p.y - g.start.y) > TAP_PX)
      g.tap = false;
    if (pointers.current.size === 1) {
      commit(panBy(cur, size, p.x - prev.x, p.y - prev.y));
    } else if (pointers.current.size === 2) {
      const [idA, idB] = [...pointers.current.keys()];
      const otherId = e.pointerId === idA ? idB : idA;
      const other = pointers.current.get(otherId)!;
      const next =
        e.pointerId === idA
          ? pinch(cur, size, prev, other, p, other)
          : pinch(cur, size, other, prev, other, p);
      commit(next);
    }
    pointers.current.set(e.pointerId, p);
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const had = pointers.current.has(e.pointerId);
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (!had || !g) return;
    if (pointers.current.size === 0) gesture.current = null;
    const cur = live.current ?? shown;
    if (!g.tap || !size || !cur || e.type === "pointercancel") return;
    // Mid-turn the ships are between their poses: no picking until they
    // stand (or lie) where the layout says.
    if (turning) return;
    const p = local(e);
    const w = toWorld(cur, size, p.x, p.y);
    const hit = hitTest(placed, w.x, w.y, FINGER_PX * metresPerPx(cur, size));
    setSelected(hit ? hit.item.id : null);
  };
  const onWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    const cur = live.current ?? shown;
    if (!size || !cur) return;
    const p = local(e);
    commit(zoomAt(cur, size, p.x, p.y, Math.exp(-e.deltaY * 0.0015)));
  };

  const selectedItem = placed.find((p) => p.item.id === selected) ?? null;
  const words = selectedItem ? cardWords(selectedItem.item, mode) : null;
  const paintShip = selectedItem?.item.shipId ?? null;
  const paintNow = paintShip ? paints[paintShip] : null;
  const bar =
    shown && size ? scaleBar(metresPerPx(shown, size), size.w * 0.3) : null;

  // Test hooks (dev and e2e builds only).
  const hookState = useRef({ mode, selected, shown, size, placed, built });
  useEffect(() => {
    hookState.current = { mode, selected, shown, size, placed, built };
  });
  useEffect(
    () =>
      createTestHooks<ShipwreckLineupHooks>("__shipwreckLineup", {
        info: () => {
          const r = infoRef.current?.();
          const s = hookState.current;
          return {
            built: r?.built ?? s.built.built,
            total: r?.total ?? s.built.total,
            calls: r?.calls ?? 0,
            triangles: r?.triangles ?? 0,
            turning: r?.turning ?? false,
            liveries: r?.liveries ?? {},
            mode: s.mode,
            selected: s.selected,
          };
        },
        /** The centre of an item's box on screen, CSS px from the page's
         *  top left (for taps). */
        screenOf: (id: string) => {
          const s = hookState.current;
          const p = s.placed.find((q) => q.item.id === id);
          const r = stage.current?.getBoundingClientRect();
          if (!p || !s.shown || !s.size || !r) return null;
          const b = outer(p);
          const c = toScreen(
            s.shown,
            s.size,
            (b.x0 + b.x1) / 2,
            (b.y0 + b.y1) / 2
          );
          return { x: c.x + r.left, y: c.y + r.top };
        },
        view: () => hookState.current.shown,
      }),
    []
  );

  const onProgress = useCallback(
    (b: number, total: number) => setBuilt({ built: b, total }),
    []
  );

  return (
    <div
      data-testid="shipwreck-lineup"
      // safe-area-ok: the full-bleed stage; the bars above pad themselves
      className="absolute inset-0 overflow-hidden bg-[#bcd6ea] dark:bg-[#0b1530]"
    >
      <div ref={stage} className="absolute inset-0">
        {shown && (
          <ShipwreckErrorBoundary>
            <LineUpScene
              mode={mode}
              liveries={paints}
              styles={styles}
              view={shown}
              dark={dark}
              reducedMotion={reducedMotion}
              onProgress={onProgress}
              onTurning={setTurning}
              infoRef={infoRef}
            />
          </ShipwreckErrorBoundary>
        )}
      </div>

      {/* The names over anything big enough on screen to carry one. */}
      {shown && size && !turning && (
        <div
          aria-hidden="true"
          // safe-area-ok: labels only, nothing to touch
          className="pointer-events-none absolute inset-0"
        >
          {placeLabels(placed, shown, size, selected).map((l) => (
            <span
              key={l.id}
              data-testid={`shipwreck-lineup-label-${l.id}`}
              className={`absolute -translate-x-1/2 -translate-y-full whitespace-nowrap px-2 py-0.5 text-center text-xs font-semibold sm:text-sm ${
                l.sub ? "rounded-2xl" : "rounded-full"
              } ${
                l.on
                  ? "bg-sky-500 text-white shadow"
                  : "text-slate-900 drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)] dark:text-white dark:drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]"
              }`}
              style={{ left: l.x, top: l.y }}
            >
              {l.sub ? (
                <>
                  <span className="block">{l.text}</span>
                  <span
                    data-testid={`shipwreck-lineup-label-sub-${l.id}`}
                    className="block text-[11px] font-medium leading-3 sm:text-xs sm:leading-4"
                  >
                    {l.sub}
                  </span>
                </>
              ) : (
                l.text
              )}
            </span>
          ))}
        </div>
      )}

      {/* Drag, pinch and tap land here. */}
      <div
        data-testid="shipwreck-lineup-touch"
        // safe-area-ok: an invisible gesture layer, nothing drawn on it
        className="absolute inset-0 touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
      />

      {/* Top bar: back, the title, see them all; the card under it. */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center gap-2 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <div className="flex w-full items-start justify-between gap-3">
          <button
            type="button"
            aria-label="Back to the title"
            data-testid="shipwreck-lineup-back"
            onClick={onBack}
            className={ROUND}
          >
            <Icon name="back" className="size-8" />
          </button>
          <div className={`${PANEL} mt-2 px-4 py-1.5 text-center`}>
            <h2 className="text-lg font-semibold leading-tight sm:text-xl">
              Line them up
            </h2>
            <p className="text-xs text-slate-300 sm:text-sm">
              {built.total > 0 && built.built < built.total
                ? `Lining them up… ${built.built} of ${built.total}`
                : "Every ship at her real size"}
            </p>
          </div>
          <button
            type="button"
            aria-label="See them all"
            data-testid="shipwreck-lineup-fit"
            onClick={() => flyTo(fit)}
            className={ROUND}
          >
            <Icon name="see-all" className="size-8" />
          </button>
        </div>
        {/* The card under the top bar: the row sits low, so it never
            hides what was tapped. */}
        {words && selectedItem && (
          <div
            role="dialog"
            aria-label={words.title}
            data-testid="shipwreck-lineup-card"
            // Never taller than the gap between the top bar and the bottom
            // dock (about 12 rem together): past that her words scroll, the
            // cross stays put. On a short screen (a phone on its side) her
            // words and her paints sit side by side, so every paint shows.
            className={`${PANEL} pointer-events-auto relative flex max-h-[calc(100vh-12.5rem)] w-[30rem] max-w-full flex-col ${
              paintNow ? "short:w-[47rem]" : ""
            }`}
          >
            <div
              data-testid="shipwreck-lineup-card-body"
              className={`flex min-h-0 flex-col overflow-y-auto overscroll-contain py-3 pl-4 pr-4 ${
                paintNow ? "short:flex-row short:gap-4 short:pr-14" : ""
              }`}
            >
              <div className="pr-10 short:min-w-0 short:flex-1 short:pr-0">
                <h3 className="flex items-center gap-2 text-xl font-semibold">
                  {words.madeUp && (
                    <span role="img" aria-label="A made-up ship from a film">
                      <Icon name="film-strip" className="size-5" />
                    </span>
                  )}
                  {words.title}
                </h3>
                <ul className="mt-1 space-y-0.5 text-base leading-snug text-slate-200">
                  {words.lines.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </div>
              {/* Her paints, the game's paint tray: a tap repaints her in
                the row at once. */}
              {paintShip && paintNow && (
                <div
                  data-testid="shipwreck-lineup-paints"
                  className="mt-3 flex flex-col gap-2 border-t border-white/10 pt-3 short:mt-0 short:w-[28.5rem] short:shrink-0 short:border-l short:border-t-0 short:pl-4 short:pt-0"
                >
                  <PaintRows
                    // A new ship: her own words, not the last one's.
                    key={paintShip}
                    spec={getShip(paintShip)}
                    now={paintNow}
                    onChange={(id) => repaint(paintShip, id)}
                  />
                </div>
              )}
            </div>
            <button
              type="button"
              aria-label="Close"
              data-testid="shipwreck-lineup-card-close"
              onClick={() => setSelected(null)}
              className={`absolute right-1.5 top-1.5 grid size-12 touch-manipulation place-items-center rounded-full text-slate-200 hover:bg-white/10 ${FOCUS}`}
            >
              <Icon name="close" className="size-6" />
            </button>
          </div>
        )}
      </div>

      {/* Bottom: the scale bar and Stand them up. */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <div className="flex w-full items-end justify-between gap-3">
          <div
            data-testid="shipwreck-lineup-scale"
            className="flex min-w-24 flex-col items-start pb-2 text-xs font-semibold text-slate-900 dark:text-white"
          >
            {bar && (
              <>
                <span>{bar.label}</span>
                <span
                  className="mt-0.5 h-2 border-x-2 border-b-2 border-slate-900 dark:border-white"
                  style={{ width: bar.px }}
                />
              </>
            )}
          </div>
          <button
            type="button"
            aria-pressed={mode === "stand"}
            data-testid="shipwreck-lineup-stand"
            onClick={() => changeMode(mode === "stand" ? "lie" : "stand")}
            className={`${SECONDARY} shrink-0 px-5 sm:px-7`}
          >
            <Icon
              name={mode === "stand" ? "lie-down" : "stand-up"}
              className="size-7 sm:size-8"
            />
            {mode === "stand" ? "Lie them down" : "Stand them up"}
          </button>
          <div className="min-w-24" />
        </div>
      </div>
    </div>
  );
}
