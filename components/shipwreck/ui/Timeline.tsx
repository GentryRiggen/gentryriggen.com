"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { useStore } from "zustand";
import {
  lastShownT,
  stageSpec,
  type PlaybackStore,
} from "@/lib/shipwreck/playback";
import { barOf, RESCUE_BAR, timeOfBar } from "@/lib/shipwreck/people/rescue";
import { getShip } from "@/lib/shipwreck/ships";
import {
  storyClockText,
  MARK_PRIORITY,
  markRows,
  storyOf,
  timelineMarks,
  type MarkKind,
} from "@/lib/shipwreck/story";
import Icon, { type IconName } from "./Icon";
import { FOCUS } from "./styles";
import { SHORT, useMediaQuery } from "./useMediaQuery";
import { useThrottledStore, useTimelineEnd } from "./useTimelineEnd";

/** An event icon's width plus a small gap (px), for the row packing. */
const MARK_SPAN_PX = 50;

const MARK_ICON: Record<MarkKind, IconName> = {
  iceberg: "iceberg",
  aground: "wreck",
  rocket: "rocket",
  boat: "boat",
  lights: "lights",
  break: "break",
  sinks: "sinks",
  afloat: "afloat",
  hatch: "hatch",
  shelter: "afloat",
  torpedo: "torpedo",
  capsized: "wave",
  bomb: "plane",
  // The Île de France arriving to rescue (the Andrea Doria's night).
  rescue: "afloat",
  // The Queen Mary's giant wave.
  wave: "wave-big",
  // The Vasa's gusts, and the sea through her gunports.
  gust: "wind",
  sandbar: "sandbar",
  snag: "snag",
  icecream: "icecream",
  ports: "porthole",
  // The Lexington's first big blast, and the fire.
  fire: "fire",
};

interface TimelineProps {
  store: PlaybackStore;
  /**
   * The event icons above the bar (default on). Off: just the bar, with no
   * room above it (the movie's slim control bar).
   */
  marks?: boolean;
}

/**
 * The night from 11:40 PM (the afternoon from 2:10 PM, the storm from 3:30 PM) to the end: the computed part lit, the rest dim,
 * event icons above (tap to jump), drag anywhere to seek (within computed).
 */
export default function Timeline({
  store,
  marks: withMarks = true,
}: TimelineProps) {
  const end = useTimelineEnd(store);
  // A torpedo's run-in starts before the hit (negative time): the bar runs
  // from there.
  const start = useStore(store, (s) => s.minT);
  const rescue = useStore(store, (s) => s.rescue);
  // A rescue after the story has its own stretch at the bar's right end.
  const isAfter = rescue !== null && rescue.clockS !== null;
  const ship = stageSpec({
    ship: useStore(store, (s) => s.ship),
    wreck: useStore(store, (s) => s.wreck),
    ram: useStore(store, (s) => s.ram),
    // The river crash's "Steering works": the words say she steams past.
    steeringWorks: useStore(store, (s) => s.steeringWorks),
    // The Carnival Triumph's "The fire never starts": home on time.
    fireNeverStarts: useStore(store, (s) => s.fireNeverStarts),
    // The Endurance's "The ice lets go": out into open water.
    iceLetsGo: useStore(store, (s) => s.iceLetsGo),
    leaksPlugged: useStore(store, (s) => s.leaksPlugged),
    kraken: useStore(store, (s) => s.kraken),
  });
  // The runner stores a new track object every frame while it computes:
  // follow only the number of events (and a new run), not the object.
  const events = useStore(store, (s) => s.track?.events.length ?? -1);
  const runStart = useStore(store, (s) => s.track?.frames[0] ?? null);
  // Re-render on about a pixel of movement, not every frame.
  const tPermille = useStore(store, (s) =>
    Math.round(barOf(s.t, s.minT, end, s.rescue) * 1000)
  );
  const computedPermille = useThrottledStore(store, (s) =>
    Math.round(barOf(lastShownT(s), s.minT, end, s.rescue) * 1000)
  );
  // The clock's time (s) for the slider's words: by the minute, or every
  // 10 s for a story on a time-lapse (the Carnival Triumph's days).
  const clockT = useStore(store, (s) =>
    ship.clockLapse
      ? Math.floor(s.realT / 10) * 10
      : Math.floor(s.realT / 60) * 60
  );
  // Walking or swimming: no event marks (they sit under Look under and
  // Back on deck, an easy mis-tap); play, speeds and the bar stay.
  const walking = useStore(store, (s) => s.walk.phase !== "off");
  const barRef = useRef<HTMLDivElement>(null);
  const [barPx, setBarPx] = useState(320);
  useEffect(() => {
    const bar = barRef.current;
    if (!bar || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setBarPx(bar.clientWidth || 320));
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);

  const marks = useMemo(
    () => {
      const list = timelineMarks(store.getState().track, ship);
      if (!rescue) return list;
      const label = `The ${getShip(rescue.ship).name} comes for everybody`;
      return [
        ...list,
        { kind: "rescue" as const, t: rescue.from + 1, label },
      ].sort((a, b) => a.t - b.t);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- marks change only when events are added or a new run starts
    [store, events, runStart, ship, rescue]
  );
  // Only what happens within the story (a ship that floats still has
  // boats and rockets after her story ends): none pile up at the right end.
  // A tail run's bar starts late: nothing from before it either.
  const shown = marks.filter((m) => m.t <= end + 1 && m.t >= start - 1);
  const fractions = shown.map((m) =>
    // The rescue's own part of the bar has its mark in the middle.
    isAfter && m.t === rescue.from + 1
      ? 1 - RESCUE_BAR / 2
      : Math.min(1, Math.max(0, barOf(m.t, start, end, rescue)))
  );
  const rows = markRows(
    fractions,
    MARK_SPAN_PX / Math.max(1, barPx),
    shown.map((m) => MARK_PRIORITY[m.kind]),
    // A phone held sideways: one row, or they land on the rail's buttons.
    useMediaQuery(SHORT) ? 1 : 2
  );

  const seekTo = (clientX: number) => {
    const bar = barRef.current;
    if (!bar) return;
    const r = bar.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
    store.getState().seek(timeOfBar(f, start, end, rescue));
  };
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    seekTo(e.clientX);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.buttons === 0 && e.pointerType === "mouse") return;
    if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) return;
    seekTo(e.clientX);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const s = store.getState();
    if (e.key === "ArrowRight") s.seek(s.t + 60);
    else if (e.key === "ArrowLeft") s.seek(s.t - 60);
    else return;
    e.preventDefault();
  };

  const tPct = Math.min(100, tPermille / 10);
  const cPct = Math.min(100, computedPermille / 10);

  return (
    // Room above for two rows of event icons (the second row on a phone
    // would otherwise sit on the speed buttons).
    // The wrapper lets drags through to the 3D view; only the icons and the
    // bar take touches.
    <div
      className={`pointer-events-none relative min-w-0 flex-1 ${
        withMarks ? "mt-12 pt-12 sm:mt-0" : ""
      }`}
    >
      {shown.map((m, i) =>
        !withMarks || walking || rows[i] < 0 ? null : (
          <button
            key={`${m.kind}-${m.t}`}
            type="button"
            aria-label={`Jump to: ${m.label}`}
            title={m.label}
            data-testid={`shipwreck-mark-${m.kind}`}
            onClick={() => store.getState().seek(m.t)}
            className={`pointer-events-auto absolute grid size-11 -translate-x-1/2 touch-manipulation place-items-center rounded-full border border-amber-200/60 bg-slate-900/90 text-amber-200 shadow ${FOCUS}`}
            // Per-event position along the bar: a computed value, not a style.
            style={{
              // Kept a half icon in from each end, so none hangs off screen.
              left: `clamp(1.375rem, ${fractions[i] * 100}%, calc(100% - 1.375rem))`,
              top: rows[i] === 0 ? 0 : -48,
            }}
          >
            <Icon name={MARK_ICON[m.kind]} className="size-6" />
          </button>
        )
      )}
      <div
        ref={barRef}
        role="slider"
        tabIndex={0}
        aria-label={`Time in the ${storyOf(ship).period}`}
        aria-valuemin={Math.round(start)}
        aria-valuemax={Math.round(end)}
        aria-valuenow={Math.round(
          timeOfBar(tPermille / 1000, start, end, rescue)
        )}
        aria-valuetext={storyClockText(ship, clockT)}
        data-testid="shipwreck-timeline"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onKeyDown={onKey}
        className={`pointer-events-auto relative h-11 touch-none rounded-full ${FOCUS}`}
      >
        <div className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 overflow-hidden rounded-full bg-white/10">
          <div
            data-testid="shipwreck-computed"
            className="absolute inset-y-0 left-0 bg-sky-200/35"
            style={{ width: `${cPct}%` }}
          />
          <div
            className="absolute inset-y-0 left-0 bg-sky-400"
            style={{ width: `${tPct}%` }}
          />
          {isAfter && (
            // Where the story ends and the rescue begins.
            <div
              data-testid="shipwreck-rescue-part"
              className="absolute inset-y-0 right-0 border-l-2 border-amber-200/80 bg-amber-200/15"
              style={{ width: `${RESCUE_BAR * 100}%` }}
            />
          )}
        </div>
        <div
          className="absolute top-1/2 size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-sky-500 shadow-lg"
          style={{ left: `${tPct}%` }}
        />
      </div>
    </div>
  );
}
