"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import { layout } from "@/lib/wingworks/build/layout";
import type { Job, JobId } from "@/lib/wingworks/jobs/jobs";
import {
  createJobRun,
  timeLeft,
  twistState,
  type JobRun,
} from "@/lib/wingworks/jobs/run";
import type { DiscoveryId } from "@/lib/wingworks/progress/discovery";
import { cleverKinds } from "@/lib/wingworks/sim/clever";
import { planeBounds, radiusOf } from "../look/bounds";
import { TONE } from "../look/goldenHour";
import { analysisNow } from "../hangar/useAnalysis";
import { useSounds } from "../audio/SoundProvider";
import ChaseCamera from "./ChaseCamera";
import { createPresses } from "./cleverView";
import EndCard from "./EndCard";
import FlightHud from "./FlightHud";
import FlightRunner from "./FlightRunner";
import FlightScene from "./FlightScene";
import FoundToast from "./FoundToast";
import SteerGuide from "./SteerGuide";
import {
  createHudStore,
  createTrack,
  isDeliveryEnding,
  type Ending,
  type HudStore,
} from "./track";
import useSteering from "./useSteering";

/** A finished delivery's twists depend on the run alone. */
const SETTLED = { t: Infinity } as Parameters<typeof twistState>[2];

interface FlightProps {
  design: PlaneDesign;
  /** A delivery: start loaded on its pickup runway, land on its other one. */
  job?: Job | null;
  /** The job's best stars so far (a lower result is never recorded). */
  best?: number;
  /** Discoveries already made. */
  found?: readonly DiscoveryId[];
  /** Keeps a delivery's stars (called once per better result). */
  onRecordJob?: (id: JobId, stars: 0 | 1 | 2 | 3) => void;
  /** Keeps new discoveries. */
  onFound?: (ids: DiscoveryId[]) => void;
  /** The delivery card's Board button. */
  onBoard?: () => void;
  /** The page is hidden: the loop and drawing stop (no catch-up after). */
  paused: boolean;
  reducedMotion: boolean;
  onBack: () => void;
}

/** The job's twists and clock as they stand, onto the HUD. */
function showRun(hud: HudStore, run: JobRun): void {
  // Nothing has moved yet: the clock is full, nothing is lost.
  const still = { t: 0 } as Parameters<typeof timeLeft>[1];
  hud.setState({
    twist0: twistState(run, 0, still),
    twist1: twistState(run, 1, still),
    left: timeLeft(run, still),
    broken: run.broken,
  });
}

/**
 * Flight over the islands: the plane from the hangar, flown by the first
 * finger on the sky (or the keys). On a delivery it starts loaded on the
 * pickup runway with the job on the HUD, and landing on the destination's
 * runway ends it with stars. Fly again starts over from the start (a fresh
 * delivery: clock, twists and glass); the design itself never changes.
 */
export default function Flight({
  design,
  job = null,
  best = 0,
  found = [],
  onRecordJob,
  onFound,
  onBoard,
  paused,
  reducedMotion,
  onBack,
}: FlightProps) {
  const layer = useRef<HTMLDivElement>(null);
  const steering = useSteering(layer);
  const sounds = useSounds();
  const [attempt, setAttempt] = useState(0);
  const [takeOffKey, setTakeOffKey] = useState(0);
  const [presses] = useState(createPresses);
  const [ending, setEnding] = useState<Ending | null>(null);
  const [far, setFar] = useState(false);
  const parts = useMemo(() => layout(design.parts), [design]);
  const size = useMemo(() => radiusOf(planeBounds(parts)), [parts]);
  /** Its clever parts, one button a kind. */
  const kinds = useMemo(() => cleverKinds(parts), [parts]);
  // A fresh track and HUD for each attempt.
  const track = useMemo(() => {
    void attempt;
    return createTrack(size);
  }, [attempt, size]);
  // A fresh delivery for each attempt: clock, twists and glass start over.
  const run = useMemo(() => {
    void attempt;
    return job ? createJobRun(job, design) : null;
  }, [attempt, job, design]);
  const hud = useMemo(() => {
    void attempt;
    const h = createHudStore();
    if (run) showRun(h, run);
    return h;
  }, [attempt, run]);
  // What has been found, kept here too so nothing is found twice before
  // the save catches up.
  const [have] = useState(() => new Set<DiscoveryId>(found));
  useEffect(() => {
    for (const id of found) have.add(id);
  }, [found, have]);
  const [toasts, setToasts] = useState<DiscoveryId[]>([]);
  const onFind = useCallback(
    (ids: DiscoveryId[]) => {
      onFound?.(ids);
      setToasts((q) => [...q, ...ids]);
    },
    [onFound]
  );
  // The best kept so far: a worse run is never recorded.
  const bestRef = useRef(best);
  useEffect(() => {
    bestRef.current = Math.max(bestRef.current, best);
  }, [best]);

  const onEnd = useCallback(
    (e: Ending) => {
      // eslint-disable-next-line react-hooks/immutability -- the track is the frame loop's mutable scratch
      track.ended = true;
      steering.reset();
      setEnding(e);
      if (
        job &&
        e.kind === "delivered" &&
        e.stars > 0 &&
        e.stars > bestRef.current
      ) {
        bestRef.current = e.stars;
        onRecordJob?.(job.id, e.stars);
      }
    },
    [steering, track, job, onRecordJob]
  );
  // Why it never left the runway: cached from the hangar, worked out once
  // here if it wasn't, and only when that card is up.
  const verdict = useMemo(
    () =>
      ending && ending.kind === "stuck" && !ending.flew
        ? analysisNow(design).verdict.kind
        : null,
    [ending, design]
  );
  // A hidden page lets go of the steering: no stuck finger on return.
  useEffect(() => {
    if (paused) {
      steering.reset();
      sounds.hush();
    }
  }, [paused, steering, sounds]);
  const flyAgain = () => {
    steering.reset();
    presses.clear();
    setEnding(null);
    setAttempt((a) => a + 1);
  };
  const takeOff = () => {
    // eslint-disable-next-line react-hooks/immutability -- the track is the frame loop's mutable scratch
    track.ended = false;
    steering.reset();
    presses.clear();
    setEnding(null);
    setTakeOffKey((k) => k + 1);
  };

  return (
    <div data-testid="flight" className="absolute inset-0 overflow-hidden">
      <div
        ref={layer}
        data-testid="flight-canvas"
        role="img"
        aria-label="Your plane flying over the island"
        className="absolute inset-0 touch-none select-none"
      >
        <Canvas
          frameloop={paused ? "never" : "always"}
          shadows="percentage"
          dpr={[1, 2]}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          camera={{ fov: 52, near: 0.5, far: 7000, position: [0, 20, 0] }}
          onCreated={({ gl }) => {
            gl.toneMapping = TONE.mapping;
            gl.toneMappingExposure = TONE.exposure;
          }}
        >
          <FlightRunner
            key={attempt}
            design={design}
            steering={steering}
            track={track}
            hud={hud}
            sounds={sounds}
            presses={presses}
            takeOffKey={takeOffKey}
            onEnd={onEnd}
            job={job}
            run={run}
            found={have}
            onFound={onFind}
          />
          <ChaseCamera
            key={`cam${attempt}`}
            track={track}
            far={far}
            reducedMotion={reducedMotion}
          />
          <FlightScene
            track={track}
            reducedMotion={reducedMotion}
            destination={job?.to ?? null}
          />
        </Canvas>
        <SteerGuide steering={steering} paused={paused || ending !== null} />
      </div>
      <FlightHud
        hud={hud}
        job={job}
        far={far}
        ended={ending !== null}
        kinds={kinds}
        onClever={presses.press}
        onToggleFar={() => setFar((f) => !f)}
        onBack={onBack}
      />
      {toasts.length > 0 && (
        <FoundToast
          key={toasts[0]}
          id={toasts[0]}
          reducedMotion={reducedMotion}
          onDone={() => setToasts((q) => q.slice(1))}
        />
      )}
      {ending && (
        <EndCard
          ending={ending}
          verdict={verdict}
          job={job}
          held={
            run && isDeliveryEnding(ending)
              ? [
                  twistState(run, 0, SETTLED) === "ok",
                  twistState(run, 1, SETTLED) === "ok",
                ]
              : undefined
          }
          reducedMotion={reducedMotion}
          onHangar={onBack}
          onFlyAgain={flyAgain}
          onTakeOff={takeOff}
          onBoard={onBoard}
        />
      )}
    </div>
  );
}
