"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import { layout } from "@/lib/wingworks/build/layout";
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
import SteerGuide from "./SteerGuide";
import { createHudStore, createTrack, type Ending } from "./track";
import useSteering from "./useSteering";

interface FlightProps {
  design: PlaneDesign;
  /** The page is hidden: the loop and drawing stop (no catch-up after). */
  paused: boolean;
  reducedMotion: boolean;
  onBack: () => void;
}

/**
 * Free flight round the home island: the plane from the hangar, flown by
 * the first finger on the sky (or the keys). Fly again starts over from
 * the runway; the design itself never changes.
 */
export default function Flight({
  design,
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
  const hud = useMemo(() => {
    void attempt;
    return createHudStore();
  }, [attempt]);

  const onEnd = useCallback(
    (e: Ending) => {
      // eslint-disable-next-line react-hooks/immutability -- the track is the frame loop's mutable scratch
      track.ended = true;
      steering.reset();
      setEnding(e);
    },
    [steering, track]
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
          />
          <ChaseCamera
            key={`cam${attempt}`}
            track={track}
            far={far}
            reducedMotion={reducedMotion}
          />
          <FlightScene track={track} reducedMotion={reducedMotion} />
        </Canvas>
        <SteerGuide steering={steering} paused={paused || ending !== null} />
      </div>
      <FlightHud
        hud={hud}
        far={far}
        ended={ending !== null}
        kinds={kinds}
        onClever={presses.press}
        onToggleFar={() => setFar((f) => !f)}
        onBack={onBack}
      />
      {ending && (
        <EndCard
          ending={ending}
          verdict={verdict}
          onHangar={onBack}
          onFlyAgain={flyAgain}
          onTakeOff={takeOff}
        />
      )}
    </div>
  );
}
