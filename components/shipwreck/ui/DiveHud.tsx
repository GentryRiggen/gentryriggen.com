"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useStore } from "zustand";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import {
  SUB_SPEED_MS,
  arrival,
  diveInput,
  TREASURE_ID,
  findsFor,
  treasureFor,
  nearestUnfound,
  partArrivals,
  resetDiveInput,
  sightStop,
  type DiveSight,
  type DiveStop,
  type PlacedSight,
  type V3,
} from "@/lib/shipwreck/dive";
import { SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { stageSpec, type PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import {
  pingDiveSonar,
  requestDivePlace,
  type DiveRuntime,
  type SceneRuntime,
} from "@/components/shipwreck/scene/runtime";
import DiveRim from "./DiveRim";
import FindCard from "./FindCard";
import PhotoButton from "@/components/shipwreck/photo/PhotoButton";
import Icon from "./Icon";
import TreasureMap from "./TreasureMap";
import WalkJoystick from "./WalkJoystick";
import WalkLookLayer from "./WalkLookLayer";
import { FOCUS, PANEL, ROUND, ROUND_ON } from "./styles";

/** The sonar's arrow and distance show this long (ms, R22). */
export const SONAR_MS = 4000;
/** The Go line ("About 13 minutes at full speed.") shows this long (ms). */
export const TRIP_MS = 5000;
/** A find card goes once the sub has moved on this far (m, R21). */
export const CARD_MOVE_M = 20;
/** A sight's words stay this long once the sub looks away (ms). */
const SIGHT_LINGER_MS = 1500;
/** A keyboard press on up or down holds it this long (ms). */
const KEY_RISE_MS = 600;

type PartId = "bow" | "stern" | "debris" | "wreck";

/** The parts' names in the found list (R31). */
export const PART_LABEL: Record<PartId, string> = {
  bow: "Bow",
  stern: "Stern",
  debris: "Debris field",
  wreck: "Wreck",
};

/** How far a find is, in plain metres ("40 m"): whole up to 10, then fives. */
export function metresText(distanceM: number): string {
  const d = Number.isFinite(distanceM) ? Math.max(0, distanceM) : 0;
  return d < 10
    ? `${Math.max(1, Math.round(d))} m`
    : `${Math.round(d / 5) * 5} m`;
}

/** How long a drive there would really take at full speed (R31). */
export function tripText(distanceM: number): string {
  const d = Number.isFinite(distanceM) ? Math.max(0, distanceM) : 0;
  const minutes = d / SUB_SPEED_MS / 60;
  if (minutes < 0.75) return "Less than a minute at full speed.";
  if (minutes < 1.5) return "About a minute at full speed.";
  return `About ${Math.round(minutes)} minutes at full speed.`;
}

/** The found count's words: "★ 2 of 6" (only finds this wreck can show). */
export function foundCountText(found: number, total: number): string {
  return `★ ${found} of ${total}`;
}

interface Feel {
  /** The dive being shown (its object), or null before DiveRunner builds it. */
  dive: DiveRuntime | null;
  /** The depth, whole metres. */
  depthM: number;
}

function readFeel(rt: SceneRuntime): Feel {
  const dive = rt.dive;
  return {
    dive,
    depthM: dive && Number.isFinite(dive.depthM) ? Math.round(dive.depthM) : 0,
  };
}

/** One sonar ping on show: where it points and what it says. */
interface Sonar {
  n: number;
  text: string;
  /** Pointing at a find (an arrow on the rim), or a message only. */
  arrow: boolean;
}

interface DiveHudProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  /** The ship diving (her finds' names and facts). */
  ship: ShipId;
  /** Back up: the game returns to where the dive began (R25). */
  onLeave: () => void;
  /** "Snap a photo" (1.59): the camera, over the sonar. */
  onPhoto?: () => void;
}

/**
 * The dive's controls over the window (spec R23): Back up top left, the
 * depth gauge top centre, the found count top right (tap for the list of
 * finds and the places to go, R31), the stick bottom left and drag
 * anywhere to look, the sonar and the up and down buttons bottom right
 * (64 px). The way down shows the real trip's time (tap to skip, R10); a
 * find slides up its card (R21). Reads the scene's dive from the runtime
 * once a frame, re-rendering only when what it shows changes.
 */
export default function DiveHud({
  store,
  runtime,
  ship,
  onLeave,
  onPhoto,
}: DiveHudProps) {
  const phase = useStore(store, (s) => s.dive.phase);
  const seq = useStore(store, (s) => s.dive.seq);
  const found = useStore(store, (s) => s.dive.found);
  const lastFound = useStore(store, (s) => s.dive.lastFound);
  const spec = useStore(store, (s) => stageSpec(s));
  const reduced = usePrefersReducedMotion();
  const on = phase !== "off";

  const [feel, setFeel] = useState<Feel>(() => readFeel(runtime));
  const [listOpen, setListOpen] = useState(false);
  const [parts, setParts] = useState<ReturnType<typeof partArrivals>>([]);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [sonar, setSonar] = useState<Sonar | null>(null);
  const [trip, setTrip] = useState<{ n: number; text: string } | null>(null);
  const [goN, setGoN] = useState(0);
  /** The place's other sight the sub is by (the lake's bus). */
  const [sight, setSight] = useState<DiveSight | null>(null);
  // The card shown is the latest find, until tapped away or moved on from.
  const [dismissed, setDismissed] = useState<string | null>(null);
  const cardKey = lastFound ? `${seq}:${lastFound.n}` : null;

  const arrowRef = useRef<HTMLDivElement>(null);
  const live = useRef({
    /** The sonar's arrow is on show (the frame loop aims it). */
    sonarOn: false,
    /** The arrow's turn when the ping came (set before its first paint). */
    sonarTurn: "",
    /** The latest ping (its timer clears only its own). */
    sonarN: 0,
    cardKey: null as string | null,
    /** Where the sub was when the card `cardAtKey` came. */
    cardAtKey: null as string | null,
    cardAt: null as V3 | null,
    /** When a sight was last in view (ms). */
    sightMs: 0,
  });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    live.current.cardKey = cardKey;
  }, [cardKey]);
  // A new card covers the found list's lower rows in portrait: close it
  // (adjusted while rendering, React's way for state that follows a prop).
  const [listCardKey, setListCardKey] = useState(cardKey);
  if (listCardKey !== cardKey) {
    setListCardKey(cardKey);
    if (cardKey !== null) setListOpen(false);
  }

  // A ping's arrow is turned toward its find before it is first painted
  // (the frame loop only aims it from the next frame on).
  const sonarN = sonar?.arrow ? sonar.n : 0;
  useLayoutEffect(() => {
    if (sonarN > 0 && arrowRef.current)
      arrowRef.current.style.transform = live.current.sonarTurn;
  }, [sonarN]);

  // Reduced motion: no sinking lead-in, a quick fade straight there (R29).
  useEffect(() => {
    if (reduced && phase === "down") store.getState().skipDiveDown();
  }, [reduced, phase, store]);

  // Once a frame: the depth, the dive's targets, the sonar's arrow, and
  // whether the sub has moved on from the find card.
  useEffect(() => {
    if (!on) return;
    let raf = 0;
    const loop = () => {
      const next = readFeel(runtime);
      setFeel((f) =>
        f.dive === next.dive && f.depthM === next.depthM ? f : next
      );
      const d = runtime.dive;
      const l = live.current;
      const by = d?.sight?.sight ?? null;
      const now = performance.now();
      if (by) l.sightMs = now;
      if (by || now - l.sightMs > SIGHT_LINGER_MS) setSight(by);
      if (d) {
        const sub = d.sub;
        // The card: where the sub was when it came, gone 20 m on.
        if (l.cardAtKey !== l.cardKey) {
          l.cardAtKey = l.cardKey;
          l.cardAt = l.cardKey === null ? null : [sub.x, sub.y, sub.z];
        } else if (
          l.cardAt !== null &&
          Math.hypot(
            sub.x - l.cardAt[0],
            sub.y - l.cardAt[1],
            sub.z - l.cardAt[2]
          ) >= CARD_MOVE_M
        ) {
          l.cardAt = null;
          const key = l.cardKey;
          setDismissed(key);
        }
        // The sonar's arrow follows the nearest unfound find as she turns.
        const arrow = arrowRef.current;
        if (arrow && l.sonarOn) {
          const near = nearestUnfound(
            [sub.x, sub.y, sub.z],
            d.targets,
            d.found
          );
          if (near) {
            arrow.style.transform = arrowTurn(near.bearing, sub.yaw);
            const text = metresText(near.distanceM);
            setSonar((s) =>
              s && s.arrow && s.text !== text ? { ...s, text } : s
            );
          }
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [runtime, on]);

  // Gone (Back up, a seek, a new run): the timers stop and nobody keeps
  // rising.
  useEffect(
    () => () => {
      for (const t of timers.current) clearTimeout(t);
      timers.current = [];
      stopRise();
      resetDiveInput();
    },
    []
  );

  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };

  if (!on) return null;

  const targets = (feel.dive?.targets ?? []).filter(
    (t) => t.id !== TREASURE_ID
  );
  const total = targets.length;
  const foundHere = targets.filter((t) => found.includes(t.id)).length;
  const finds = findsFor(ship);
  const treasure = treasureFor(ship);
  const mapTarget = feel.dive?.targets.find((t) => t.id === TREASURE_ID);
  const card =
    lastFound && cardKey !== dismissed
      ? ((lastFound.id === TREASURE_ID
          ? treasure
          : finds.find((f) => f.id === lastFound.id)) ?? null)
      : null;
  const site = feel.dive?.site ?? null;

  const ping = () => {
    const d = runtime.dive;
    if (!d) return;
    pingDiveSonar(runtime);
    const sub = d.sub;
    const near = nearestUnfound([sub.x, sub.y, sub.z], d.targets, d.found);
    const n = live.current.sonarN + 1;
    live.current.sonarN = n;
    live.current.sonarOn = near !== null;
    if (near) live.current.sonarTurn = arrowTurn(near.bearing, sub.yaw);
    setSonar({
      n,
      arrow: near !== null,
      text: near
        ? metresText(near.distanceM)
        : d.targets.length > 0
          ? "You found them all!"
          : "Nothing to find here.",
    });
    later(() => {
      if (live.current.sonarN !== n) return;
      live.current.sonarOn = false;
      setSonar(null);
    }, SONAR_MS);
  };

  const openList = () => {
    if (listOpen) {
      setListOpen(false);
      return;
    }
    const d = runtime.dive;
    setParts(d ? partArrivals(d.lie, spec, d.site.water.visibilityM) : []);
    setListOpen(true);
  };

  const goToSight = (p: PlacedSight) => {
    const lie = runtime.dive?.lie;
    if (lie) goTo(sightStop(p, lie.centre));
  };

  const goTo = (part: DiveStop) => {
    const d = runtime.dive;
    if (!d) return;
    // On the way down the runner ignores a place until the sub arrives (and
    // would then snap to the arrival): be there first, then go. The trip is
    // measured from there (the sub is still on its way down this frame).
    let from: readonly number[] = [d.sub.x, d.sub.y, d.sub.z];
    if (store.getState().dive.phase === "down") {
      from = arrival(d.lie, spec, d.site.water.visibilityM).to;
      store.getState().skipDiveDown();
    }
    const distance = Math.hypot(
      part.to[0] - from[0],
      part.to[1] - from[1],
      part.to[2] - from[2]
    );
    // The screen is dark at once (the fade's first half), so the sub is
    // simply there when it clears.
    requestDivePlace(
      runtime,
      part.to[0],
      part.to[1],
      part.to[2],
      part.yaw,
      part.pitch
    );
    const n = goN + 1;
    setGoN(n);
    setTrip({ n, text: tripText(distance) });
    later(() => setTrip((t) => (t && t.n === n ? null : t)), TRIP_MS);
    setListOpen(false);
  };

  return (
    <div
      data-testid="shipwreck-dive-hud"
      data-phase={phase}
      className="pointer-events-none absolute inset-0 z-20"
    >
      <DiveRim rov={site?.rov === true} />
      {phase === "on" && <WalkLookLayer />}

      {/* The way down: tap anywhere to be there now. */}
      {phase === "down" && (
        <button
          type="button"
          aria-label="Skip the way down"
          data-testid="shipwreck-dive-skip"
          onClick={() => store.getState().skipDiveDown()}
          className="pointer-events-auto absolute inset-0 cursor-pointer touch-manipulation focus-visible:outline-none"
        />
      )}

      {/* Reduced motion: the way down is a quick fade (R29). */}
      {reduced && (
        <div
          key={`in-${seq}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 animate-[shipwreck-lift_400ms_ease-in-out_both] bg-black"
        />
      )}

      {/* A Go: the screen goes dark and clears (quicker with reduced motion). */}
      {goN > 0 && (
        <div
          key={`go-${goN}`}
          aria-hidden="true"
          data-testid="shipwreck-dive-go-fade"
          className="pointer-events-none absolute inset-0 animate-[shipwreck-lift_900ms_ease-in-out_both] bg-black motion-reduce:animate-[shipwreck-lift_300ms_ease-in-out_both]"
        />
      )}

      {/* The sonar's arrow on the window rim, toward the nearest find. */}
      {sonar?.arrow && (
        // safe-area-ok: a picture at the middle of the screen, no pointer events
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 size-0"
        >
          <div
            ref={arrowRef}
            data-testid="shipwreck-dive-sonar-arrow"
            className="absolute left-0 top-0 size-0"
          >
            {/* The rim's radius stays below the top bar (Back up, the
                gauge and the sonar's words) in landscape; at least 4rem
                (never flipped through the middle on a short window) and
                at most half the screen less the circle's half (2rem), so
                it never runs off a 390 px phone's side. */}
            <div className="absolute left-0 top-0 grid size-16 -translate-x-1/2 -translate-y-[max(4rem,min(calc(min(44vh,44vw,50vh_-_9.5rem_-_max(0.75rem,env(safe-area-inset-top)))_+_2rem),50vw_-_2rem,50vh_-_2rem))] place-items-center rounded-full border-2 border-cyan-300 bg-slate-950/70 text-cyan-200 shadow-lg shadow-black/50 dark:bg-slate-950/70">
              <Icon name="up" className="size-10" />
            </div>
          </div>
        </div>
      )}

      {/* Top bar: Back up, the depth gauge, the found count. */}
      <div
        className={`absolute inset-x-0 top-0 flex items-start justify-between gap-3 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <button
          type="button"
          aria-label="Back up"
          data-testid="shipwreck-dive-leave"
          onClick={onLeave}
          className={ROUND}
        >
          <Icon name="surface" className="size-8" />
        </button>

        <div className="flex min-w-0 flex-col items-center gap-2">
          <div
            className={`${PANEL} flex items-center gap-2 px-4 py-1.5`}
            aria-live="off"
          >
            <Icon name="dive" className="size-6 text-cyan-200" />
            <span
              data-testid="shipwreck-dive-depth"
              className="text-3xl font-semibold tabular-nums leading-tight text-white sm:text-4xl"
            >
              {feel.depthM} m
            </span>
          </div>
          {phase === "down" && site && (
            <p
              data-testid="shipwreck-dive-lead-in"
              className={`${PANEL} max-w-sm px-4 py-2 text-center text-base leading-snug text-slate-100 sm:text-lg`}
            >
              <span className="block">{site.intro}</span>
              <span className="mt-1 block text-slate-300">
                The real trip down takes {site.realTripDown}.
              </span>
              <span className="mt-1 block text-sm text-cyan-200">
                Tap to skip.
              </span>
            </p>
          )}
          {sonar && (
            <p
              role="status"
              data-testid="shipwreck-dive-arrow"
              data-pointing={sonar.arrow || undefined}
              className={`${PANEL} px-4 py-1.5 text-xl font-semibold text-cyan-100`}
            >
              {sonar.text}
            </p>
          )}
          {trip && (
            <p
              role="status"
              data-testid="shipwreck-dive-trip"
              className={`${PANEL} max-w-xs px-4 py-1.5 text-center text-base text-slate-100`}
            >
              {trip.text}
            </p>
          )}
        </div>

        <div className="flex flex-col items-end gap-2">
          <button
            type="button"
            aria-label={
              total > 0
                ? `Found ${foundHere} of ${total}: the list and places to go`
                : "Places to go"
            }
            aria-expanded={listOpen}
            data-testid="shipwreck-dive-found"
            onClick={openList}
            className={`pointer-events-auto inline-flex min-h-16 min-w-16 touch-manipulation items-center justify-center gap-2 rounded-full px-5 text-xl font-semibold shadow-lg shadow-black/40 active:scale-95 ${
              listOpen
                ? "border border-sky-300 bg-sky-500/85 text-white"
                : "border border-white/15 bg-slate-950/70 text-amber-200 backdrop-blur-md dark:bg-slate-950/70"
            } ${FOCUS}`}
          >
            {total > 0 ? (
              foundCountText(foundHere, total)
            ) : (
              <Icon name="places" className="size-8" />
            )}
          </button>

          {listOpen && (
            <div
              data-testid="shipwreck-dive-list"
              className={`${PANEL} pointer-events-auto flex max-h-[calc(100dvh-16rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-72 max-w-[calc(100vw-2rem)] flex-col gap-2 overflow-y-auto overscroll-contain p-3`}
            >
              {total > 0 && (
                <>
                  <h2 className="text-lg font-semibold text-white landscape:text-base">
                    Things to find
                  </h2>
                  {/* Shorter rows in landscape, so every place to go
                      shows without scrolling (the Go rows keep 64 px). */}
                  <ul className="flex flex-col gap-1 landscape:gap-0">
                    {targets.map((t) => {
                      const f = finds.find((x) => x.id === t.id);
                      const isFound = found.includes(t.id);
                      return (
                        <li
                          key={t.id}
                          data-testid={`shipwreck-dive-item-${t.id}`}
                          className={`flex min-h-10 items-center gap-2 rounded-lg px-2 text-base landscape:min-h-7 ${
                            isFound ? "text-amber-100" : "text-slate-400"
                          }`}
                        >
                          <Icon
                            name="star"
                            className={`size-5 shrink-0 ${
                              isFound ? "text-amber-300" : "text-slate-600"
                            }`}
                          />
                          {isFound && f ? f.name : "?"}
                        </li>
                      );
                    })}
                  </ul>
                  {treasure && (
                    <p
                      data-testid="shipwreck-dive-treasure"
                      className="flex min-h-10 items-center gap-2 rounded-lg bg-fuchsia-400/15 px-2 text-base text-fuchsia-100 landscape:min-h-7"
                    >
                      <Icon
                        name="chest"
                        className="size-5 shrink-0 text-fuchsia-200"
                      />
                      {lastFound?.id === TREASURE_ID
                        ? treasure.name
                        : "And one pretend surprise…"}
                    </p>
                  )}
                </>
              )}
              {parts.length > 0 && (
                <>
                  <h2 className="mt-1 text-lg font-semibold text-white landscape:text-base">
                    Places to go
                  </h2>
                  {parts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-label={`Go to the ${PART_LABEL[p.id].toLowerCase()}`}
                      data-testid={`shipwreck-dive-go-${p.id}`}
                      onClick={() => goTo(p)}
                      className={`flex min-h-16 touch-manipulation items-center gap-3 rounded-xl px-3 text-left text-lg font-semibold text-slate-100 hover:bg-white/10 ${FOCUS}`}
                    >
                      <Icon
                        name={
                          p.id === "bow"
                            ? "bow"
                            : p.id === "stern"
                              ? "stern"
                              : "wreck"
                        }
                        className="size-7 shrink-0"
                      />
                      {PART_LABEL[p.id]}
                      <span className="ml-auto rounded-full bg-sky-500 px-3 py-1 text-base text-white">
                        Go
                      </span>
                    </button>
                  ))}
                  {/* The place's other sights (a buoy is only looked up at). */}
                  {(feel.dive?.sights ?? [])
                    .filter((p) => p.sight.look !== "buoy")
                    .map((p) => (
                      <button
                        key={p.sight.id}
                        type="button"
                        aria-label={`Go to ${p.sight.name.toLowerCase()}`}
                        data-testid={`shipwreck-dive-go-${p.sight.id}`}
                        onClick={() => goToSight(p)}
                        className={`flex min-h-16 touch-manipulation items-center gap-3 rounded-xl px-3 text-left text-lg font-semibold text-slate-100 hover:bg-white/10 ${FOCUS}`}
                      >
                        <Icon name="places" className="size-7 shrink-0" />
                        {p.sight.name}
                        <span className="ml-auto rounded-full bg-sky-500 px-3 py-1 text-base text-white">
                          Go
                        </span>
                      </button>
                    ))}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* A find: its card, above the controls. */}
      {card && (
        <div
          className={`absolute inset-x-0 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+10rem)] flex justify-center ${SAFE_SIDES}`}
        >
          <FindCard
            key={cardKey ?? card.id}
            find={card}
            onClose={() => setDismissed(cardKey)}
          />
        </div>
      )}

      {/* By one of the place's other sights: what it is. */}
      {phase === "on" && !card && sight && (
        <div
          className={`absolute inset-x-0 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+10rem)] flex justify-center landscape:bottom-[max(1rem,env(safe-area-inset-bottom))] ${SAFE_SIDES}`}
        >
          <p
            role="status"
            data-testid="shipwreck-dive-sight"
            data-sight={sight.id}
            className={`${PANEL} flex w-full max-w-sm flex-col px-4 py-3 motion-safe:animate-[sw-pop-in_0.35s_ease-out_both]`}
          >
            <span className="text-xl font-semibold text-white">
              {sight.name}
            </span>
            <span className="text-lg leading-snug text-slate-100">
              {sight.line}
            </span>
          </p>
        </div>
      )}

      {phase === "on" && isMapOpen && !card && mapTarget && (
        <TreasureMap runtime={runtime} spec={spec} target={mapTarget} />
      )}

      {phase === "on" && (
        <>
          {/* The stick, bottom left. */}
          <div className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))]">
            <WalkJoystick />
          </div>

          {/* The sonar (the camera over it), and up and down, bottom
              right (64 px). */}
          <div className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] flex items-end gap-3">
            <div className="flex flex-col gap-3">
              {onPhoto && (
                <PhotoButton onSnap={onPhoto} testId="shipwreck-dive-photo" />
              )}
              <button
                type="button"
                aria-label="Sonar: which way to the nearest find?"
                data-testid="shipwreck-dive-sonar"
                onClick={ping}
                className={sonar ? ROUND_ON : ROUND}
              >
                <Icon name="sonar" className="size-8" />
              </button>
            </div>
            <div className="flex flex-col gap-3">
              {treasure && mapTarget && (
                <button
                  type="button"
                  aria-label="Our pretend treasure map"
                  aria-expanded={isMapOpen}
                  data-testid="shipwreck-dive-map"
                  onClick={() => setIsMapOpen((v) => !v)}
                  className={isMapOpen ? ROUND_ON : ROUND}
                >
                  <Icon name="treasure-map" className="size-8" />
                </button>
              )}
              <RiseButton dir={1} />
              <RiseButton dir={-1} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/**
 * The sonar arrow's CSS turn toward a find at `bearing` while the sub faces
 * `yaw`. Yaw + turns to port (left): an arrow pointing up (ahead) turns the
 * other way on screen.
 */
export function arrowTurn(bearing: number, yaw: number): string {
  return `rotate(${(-(bearing - yaw) * 180) / Math.PI}deg)`;
}

/** Stops the hold or nudge driving `diveInput.rise`, if any. */
let stopCurrentRise: (() => void) | null = null;

/** Lets go of up or down: the sub stops rising or sinking. */
function stopRise() {
  const stop = stopCurrentRise;
  stopCurrentRise = null;
  stop?.();
}

/**
 * Holds `diveInput.rise` until the pointer that pressed lifts or is
 * cancelled, anywhere on the page (another finger on the stick lifting does
 * not stop it), or the page loses focus or is hidden (no lift ever comes).
 */
function holdRise(rise: number, pointerId: number) {
  stopRise();
  diveInput.rise = rise;
  const onEnd = (e: PointerEvent) => {
    if (e.pointerId === pointerId) stopRise();
  };
  const onVisibility = () => {
    if (document.visibilityState === "hidden") stopRise();
  };
  window.addEventListener("pointerup", onEnd);
  window.addEventListener("pointercancel", onEnd);
  window.addEventListener("blur", stopRise);
  document.addEventListener("visibilitychange", onVisibility);
  stopCurrentRise = () => {
    diveInput.rise = 0;
    window.removeEventListener("pointerup", onEnd);
    window.removeEventListener("pointercancel", onEnd);
    window.removeEventListener("blur", stopRise);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

/** A keyboard press (Enter) on up or down: a short push that way. */
function nudgeRise(rise: number) {
  stopRise();
  diveInput.rise = rise;
  const timer = setTimeout(stopRise, KEY_RISE_MS);
  stopCurrentRise = () => {
    clearTimeout(timer);
    diveInput.rise = 0;
  };
}

/**
 * Up or down (64 px): held, the sub rises or sinks (`diveInput.rise`);
 * lift that finger anywhere and it stops.
 */
function RiseButton({ dir }: { dir: 1 | -1 }) {
  return (
    <button
      type="button"
      aria-label={dir > 0 ? "Go up" : "Go down"}
      data-testid={dir > 0 ? "shipwreck-dive-up" : "shipwreck-dive-down"}
      onPointerDown={(e) => {
        // A mouse's right or middle button does nothing (a touch or pen
        // reports button 0 too).
        if (e.pointerType !== "touch" && e.button !== 0) return;
        e.preventDefault();
        holdRise(dir, e.pointerId);
      }}
      onClick={(e) => {
        if (e.detail === 0) nudgeRise(dir);
      }}
      className={ROUND}
    >
      <Icon name={dir > 0 ? "up" : "down"} className="size-8" />
    </button>
  );
}
