"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Group } from "three";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import { layout } from "@/lib/wingworks/build/layout";
import type { Analysis } from "@/lib/wingworks/sim/verdict";
import { v3, type Vec3 } from "@/lib/wingworks/math";
import { centreOf, partCorners, planeBounds } from "../look/bounds";
import { TONE } from "../look/goldenHour";
import GroundShadow from "../look/GroundShadow";
import PlaneModel from "../look/PlaneModel";
import type { HangarBridge } from "./bridge";
import BuildController from "./BuildController";
import type { DragStore } from "./dragStore";
import HangarCamera, { type Inset } from "./HangarCamera";
import HangarScene from "./HangarScene";
import RenderInfoProbe from "./RenderInfoProbe";
import Markers, { liftLength, THRUST_GAP, thrustLength } from "./Markers";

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

/** The tips of the "why it flies" arrows, so the camera frames them too. */
function markerTips(analysis: Analysis | null): Vec3[] {
  const m = analysis?.markers;
  const out: Vec3[] = [];
  if (m?.col) out.push(v3(m.col.x, m.col.y + liftLength(m.liftSize), m.col.z));
  for (const t of m?.thrust ?? []) {
    const n = Math.hypot(t.dir.x, t.dir.y, t.dir.z) || 1;
    const k = (THRUST_GAP + thrustLength(t.size)) / n;
    out.push(
      v3(t.at.x + t.dir.x * k, t.at.y + t.dir.y * k, t.at.z + t.dir.z * k)
    );
  }
  return out;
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
  const rest = -bounds.min.y;
  const target = useMemo(
    () => ({ x: 0, y: 0.11 + (bounds.max.y - bounds.min.y) * 0.45, z: 0 }),
    [bounds]
  );
  const offset = useMemo(
    () => ({ x: -centre.x, z: -centre.z }),
    [centre.x, centre.z]
  );
  // What the camera frames, on the turntable (before its turn): every
  // part's corners and the arrows' tips, where Centred and the rest height
  // put them.
  const frame = useMemo(() => {
    const lift = 0.11 - bounds.min.y;
    return [...partCorners(parts), ...markerTips(analysis)].map((p) =>
      v3(p.x - centre.x, p.y + lift, p.z - centre.z)
    );
  }, [parts, bounds, analysis, centre.x, centre.z]);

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
          gl.toneMapping = TONE.mapping;
          gl.toneMappingExposure = TONE.exposure;
        }}
      >
        <RenderInfoProbe />
        <HangarCamera
          bridge={bridge}
          target={target}
          frame={frame}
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
            {showMarkers && analysis && <Markers markers={analysis.markers} />}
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
