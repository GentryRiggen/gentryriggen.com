"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Color, Object3D, OctahedronGeometry, type InstancedMesh } from "three";
import { WORLD } from "@/lib/wingworks/world/archipelago";
import type { AirportId, Airport, World } from "@/lib/wingworks/world/world";

/** Lights round each ring. */
const PER_RING = 18;
/** The ring's radius, m: wide enough for any plane to fly through. */
const RADIUS = 13;
/** How far out past the runway's end the ring hangs, m. */
const OUT = 260;
/** And how high over the runway: a gentle glide down to the threshold. */
const UP = 24;

const WARM = new Color("#ffc66e");
/** The delivery's destination: brighter, whiter, bigger. */
const BRIGHT = new Color("#fff3cf").multiplyScalar(2.4);

/**
 * Where each light of an airport's ring is: hung across the approach over
 * the open water at the end a plane lands from (the end a takeoff there
 * climbs out over), square to the runway.
 */
export function ringLights(
  world: World,
  a: Airport
): { x: number; y: number; z: number }[] {
  const r = world.runways.find((w) => w.id === a.runway);
  if (!r) return [];
  const c = Math.cos(r.heading);
  const s = Math.sin(r.heading);
  const u = a.takeoffDir * (r.length / 2 + OUT);
  const cx = r.centre.x + u * c;
  const cz = r.centre.z + u * s;
  const cy = r.centre.y + UP;
  const out = [];
  for (let k = 0; k < PER_RING; k++) {
    const t = (k / PER_RING) * Math.PI * 2;
    // Across the runway (-s, c) and up.
    const across = Math.cos(t) * RADIUS;
    out.push({
      x: cx - s * across,
      y: cy + Math.sin(t) * RADIUS,
      z: cz + c * across,
    });
  }
  return out;
}

interface ApproachLightsProps {
  /** The delivery's destination: its ring shines brighter. */
  highlight?: AirportId | null;
}

/**
 * A ring of lights on each airport's approach, to fly through on the way
 * in to land; the destination's brighter. Every light of every ring in
 * one draw call.
 */
export default function ApproachLights({
  highlight = null,
}: ApproachLightsProps) {
  const lights = useMemo(
    () =>
      WORLD.airports.flatMap((a) =>
        ringLights(WORLD, a).map((p) => ({ ...p, airport: a.id }))
      ),
    []
  );
  const geo = useMemo(() => new OctahedronGeometry(0.9, 0), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new Object3D();
    lights.forEach((p, i) => {
      const lit = p.airport === highlight;
      o.position.set(p.x, p.y, p.z);
      o.scale.setScalar(lit ? 1.7 : 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, lit ? BRIGHT : WARM);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [lights, highlight]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, lights.length]}>
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}
