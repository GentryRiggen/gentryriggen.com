"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ACESFilmicToneMapping, type Group } from "three";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import { layout } from "@/lib/wingworks/build/layout";
import type { Analysis } from "@/lib/wingworks/sim/verdict";
import { centreOf, planeBounds, radiusOf } from "../look/bounds";
import GroundShadow from "../look/GroundShadow";
import PlaneModel from "../look/PlaneModel";
import type { HangarBridge } from "./bridge";
import BuildController from "./BuildController";
import type { DragStore } from "./dragStore";
import HangarCamera, { type Inset } from "./HangarCamera";
import HangarScene from "./HangarScene";
import Markers from "./Markers";

interface HangarViewProps {
  design: PlaneDesign;
  mirror: boolean;
  bridge: HangarBridge;
  drag: DragStore;
  selected: ReadonlySet<string>;
  analysis: Analysis | null;
  showMarkers: boolean;
  inset: Inset;
  /** A new plane on the turntable: frame it afresh. */
  frameKey: string;
  resetKey: number;
  /** The page is hidden: draw nothing. */
  paused: boolean;
  reducedMotion: boolean;
  onTap: (clientX: number, clientY: number) => void;
  onGrab: (event: PointerEvent) => boolean;
}

/** Slides the plane so its middle sits over the turntable's centre. */

/** Moves `g` part way to `offset` (all the way for an infinite step); true while moving. */
function dampToward(
  g: Group,
  offset: { x: number; z: number },
  delta: number
): boolean {
  const dx = offset.x - g.position.x;
  const dz = offset.z - g.position.z;
  if (Math.abs(dx) + Math.abs(dz) < 1e-3) return false;
  const k = Number.isFinite(delta)
    ? 1 - Math.exp(-8 * Math.min(delta, 0.1))
    : 1;
  g.position.x += dx * k;
  g.position.z += dz * k;
  return true;
}

function Centred({
  offset,
  children,
  plane,
}: {
  offset: { x: number; z: number };
  children: React.ReactNode;
  plane: React.RefObject<Group | null>;
}) {
  const first = useRef(true);
  useFrame(({ invalidate }, delta) => {
    const g = plane.current;
    if (!g) return;
    if (first.current) {
      first.current = false;
      dampToward(g, offset, Infinity);
      return;
    }
    if (dampToward(g, offset, delta)) invalidate();
  });
  return <group ref={plane}>{children}</group>;
}

/**
 * The hangar's 3D view: a canvas drawn on demand (only while something
 * moves), and not at all while the page is hidden.
 */
export default function HangarView({
  design,
  mirror,
  bridge,
  drag,
  selected,
  analysis,
  showMarkers,
  inset,
  frameKey,
  resetKey,
  paused,
  reducedMotion,
  onTap,
  onGrab,
}: HangarViewProps) {
  const plane = useRef<Group>(null);
  const parts = useMemo(() => layout(design.parts), [design.parts]);
  const bounds = useMemo(() => planeBounds(parts), [parts]);
  const centre = centreOf(bounds);
  // A little room past the plane for the thrust arrow at its nose.
  const radius = Math.max(2.5, radiusOf(bounds) + 0.5);
  const rest = -bounds.min.y;
  const target = useMemo(
    () => ({ x: 0, y: 0.11 + (bounds.max.y - bounds.min.y) * 0.45, z: 0 }),
    [bounds]
  );
  const offset = useMemo(
    () => ({ x: -centre.x, z: -centre.z }),
    [centre.x, centre.z]
  );

  return (
    <div
      data-testid="hangar-canvas"
      role="img"
      aria-label="Your plane in the hangar"
      className="absolute inset-0 touch-none select-none"
    >
      <Canvas
        frameloop={paused ? "never" : "demand"}
        shadows="percentage"
        dpr={[1, 2]}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        camera={{ fov: 40, near: 0.1, far: 4000, position: [8, 4, 12] }}
        onCreated={({ gl }) => {
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = 0.95;
        }}
      >
        <HangarCamera
          bridge={bridge}
          target={target}
          radius={radius}
          inset={inset}
          frameKey={frameKey}
          onTap={onTap}
          onGrab={onGrab}
        />
        <HangarScene
          bridge={bridge}
          restHeight={rest}
          resetKey={resetKey}
          reducedMotion={reducedMotion}
        >
          <Centred offset={offset} plane={plane}>
            <PlaneModel design={design} selected={selected} />
            <GroundShadow
              parts={parts}
              bounds={bounds}
              groundY={bounds.min.y}
            />
            {showMarkers && analysis && (
              <Markers markers={analysis.markers} top={bounds.max.y} />
            )}
            <BuildController
              design={design}
              mirror={mirror}
              bridge={bridge}
              drag={drag}
              plane={plane}
            />
          </Centred>
        </HangarScene>
      </Canvas>
    </div>
  );
}
