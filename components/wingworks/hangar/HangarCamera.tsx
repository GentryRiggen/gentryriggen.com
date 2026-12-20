"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera, Vector3 } from "three";
import type { HangarBridge } from "./bridge";
import { touched } from "./bridge";
import { HANGAR } from "./HangarBuilding";
import { REST_YAW } from "./HangarScene";
import { clampDist, orbitGestures } from "./orbitGestures";

/** Screen space the page's panels cover, px: the plane is framed in the rest. */
export interface Inset {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface HangarCameraProps {
  bridge: HangarBridge;
  /** What the camera looks at (world). */
  target: { x: number; y: number; z: number };
  /** The points to frame, on the turntable before its resting turn. */
  frame: readonly Point[];
  inset: Inset;
  /** Changes when the camera should frame the plane afresh (a new plane). */
  frameKey: string;
  /** A tap that didn't move: select whatever is under it. */
  onTap: (clientX: number, clientY: number) => void;
  /**
   * A finger came down: return true to take it (dragging a selected part to
   * the bin) instead of orbiting.
   */
  onGrab?: (event: PointerEvent) => boolean;
}

interface Point {
  x: number;
  y: number;
  z: number;
}

const DEG = Math.PI / 180;
/**
 * A product shot: a front three-quarter view from a little above, so both
 * wings, the tail and the top of the plane read, with the doors behind.
 */
const AZIMUTH = 104 * DEG;
/** Portrait: a tall screen has room above the plane for the doors anyway. */
const ELEVATION = 24 * DEG;
/**
 * Landscape: the view is short, so a lower camera keeps the open doors and
 * a band of sky and airfield behind the plane instead of only floor.
 */
const ELEVATION_WIDE = 12 * DEG;
/** Room left round the plane inside the free part of the screen. */
const MARGIN = 1.1;
const MIN_ELEVATION = 3 * DEG;
const MAX_ELEVATION = 78 * DEG;
const DAMP = 10;

/** The resting elevation for a screen's aspect. */
export function elevationFor(aspect: number): number {
  return aspect > 1 ? ELEVATION_WIDE : ELEVATION;
}

/** Vertical field of view for an aspect: wider when the screen is tall. */
function fovFor(aspect: number): number {
  const v = 2 * Math.atan(Math.tan(27 * DEG) / aspect);
  return Math.min(64 * DEG, Math.max(40 * DEG, v)) / DEG;
}

const Y = new Vector3(0, 1, 0);

/**
 * How far the camera must stand, looking from (az, el) at `look`, for every
 * point (turned by the turntable's rest) to land inside the free part of
 * the screen: tan of the half-angles `tanH` across and `tanV` up.
 */
export function fitDistance(
  points: readonly Point[],
  look: Point,
  az: number,
  el: number,
  tanH: number,
  tanV: number
): number {
  const o = new Vector3(
    Math.cos(el) * Math.cos(az),
    Math.sin(el),
    Math.cos(el) * Math.sin(az)
  );
  const right = new Vector3().crossVectors(Y, o).normalize();
  const up = new Vector3().crossVectors(o, right);
  const p = new Vector3();
  let d = 0;
  for (const q of points) {
    p.set(q.x, q.y, q.z).applyAxisAngle(Y, REST_YAW);
    p.x -= look.x;
    p.y -= look.y;
    p.z -= look.z;
    const toward = p.dot(o);
    d = Math.max(
      d,
      toward + Math.abs(p.dot(right)) / tanH,
      toward + Math.abs(p.dot(up)) / tanV
    );
  }
  return d * MARGIN;
}

/**
 * One finger on empty space orbits the plane; two fingers (or the wheel)
 * zoom; the page's buttons zoom and reset. The camera never leaves the
 * hangar (it may step out of the doors) and frames the plane in the part of
 * the screen the panels leave free.
 */
export default function HangarCamera({
  bridge,
  target,
  frame,
  inset,
  frameKey,
  onTap,
  onGrab,
}: HangarCameraProps) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);

  const aspect = size.width / Math.max(1, size.height);
  const homeEl = elevationFor(aspect);
  const view = useRef({
    az: AZIMUTH,
    el: homeEl,
    dist: 12,
    goalAz: AZIMUTH,
    goalEl: homeEl,
    /** Where Reset brings the elevation back to (follows the screen). */
    homeEl,
    goalDist: 12,
    fit: 12,
    /** Still at the fitted distance (nobody zoomed): follow a new fit. */
    framed: true,
    look: new Vector3(target.x, target.y, target.z),
  });
  const latest = useRef({ onTap, onGrab, target });
  useEffect(() => {
    latest.current = { onTap, onGrab, target };
  });

  // The fitting distance for this plane and screen.
  const fit = (() => {
    const w = Math.max(1, size.width - inset.left - inset.right);
    const h = Math.max(1, size.height - inset.top - inset.bottom);
    const vfov = fovFor(aspect) * DEG;
    const tanV = Math.tan(vfov / 2) * (h / size.height);
    const tanH = Math.tan(vfov / 2) * (w / size.height);
    return Math.max(4, fitDistance(frame, target, AZIMUTH, homeEl, tanH, tanV));
  })();

  // A new plane (or the first): frame it.
  useEffect(() => {
    const v = view.current;
    v.fit = fit;
    v.goalDist = fit;
    v.framed = true;
    v.goalAz = AZIMUTH;
    v.homeEl = homeEl;
    v.goalEl = homeEl;
    invalidate();
    // Only on a new plane or a new screen size, not on every part.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameKey, size.width, size.height]);

  useEffect(() => {
    const v = view.current;
    v.fit = fit;
    if (v.framed) {
      v.goalDist = fit;
      invalidate();
    }
  }, [fit, invalidate]);

  // Field of view and the off-centre frame follow the screen.
  useEffect(() => {
    camera.fov = fovFor(size.width / Math.max(1, size.height));
    const dx = (inset.left - inset.right) / 2;
    const dy = (inset.bottom - inset.top) / 2;
    camera.setViewOffset(
      size.width,
      size.height,
      -dx,
      dy,
      size.width,
      size.height
    );
    camera.updateProjectionMatrix();
    invalidate();
  }, [
    camera,
    size.width,
    size.height,
    inset.left,
    inset.right,
    inset.top,
    inset.bottom,
    invalidate,
  ]);

  // Buttons.
  useEffect(() => {
    const v = view.current;
    bridge.zoomIn = () => {
      v.goalDist = clampDist(v, v.goalDist * 0.78);
      v.framed = false;
      touched(bridge);
    };
    bridge.zoomOut = () => {
      v.goalDist = clampDist(v, v.goalDist / 0.78);
      v.framed = false;
      touched(bridge);
    };
    bridge.resetView = () => {
      v.goalDist = v.fit;
      v.framed = true;
      v.goalAz =
        AZIMUTH + Math.round((v.az - AZIMUTH) / (2 * Math.PI)) * 2 * Math.PI;
      v.goalEl = v.homeEl;
      touched(bridge);
    };
    bridge.invalidate = invalidate;
    return () => {
      bridge.zoomIn = undefined;
      bridge.zoomOut = undefined;
      bridge.resetView = undefined;
    };
  }, [bridge, invalidate]);

  // Fingers and the mouse on the canvas.
  useEffect(() => {
    const el = gl.domElement;
    const v = view.current;
    const g = orbitGestures({
      bridge,
      view: v,
      minEl: MIN_ELEVATION,
      maxEl: MAX_ELEVATION,
      onTap: (x, y) => latest.current.onTap(x, y),
      onGrab: (e) => latest.current.onGrab?.(e as PointerEvent) ?? false,
    });
    const down = (e: PointerEvent) => {
      if (g.down(e)) el.setPointerCapture?.(e.pointerId);
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      v.goalDist = clampDist(v, v.goalDist * Math.exp(e.deltaY * 0.0012));
      v.framed = false;
      touched(bridge);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", g.move);
    el.addEventListener("pointerup", g.up);
    el.addEventListener("pointercancel", g.up);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", g.move);
      el.removeEventListener("pointerup", g.up);
      el.removeEventListener("pointercancel", g.up);
      el.removeEventListener("wheel", wheel);
    };
  }, [gl, bridge]);

  const offset = useMemo(() => new Vector3(), []);
  useFrame((_, delta) => {
    const v = view.current;
    const k = 1 - Math.exp(-DAMP * Math.min(delta, 0.1));
    v.az += (v.goalAz - v.az) * k;
    v.el += (v.goalEl - v.el) * k;
    v.dist += (v.goalDist - v.dist) * k;
    const t = latest.current.target;
    v.look.x += (t.x - v.look.x) * k;
    v.look.y += (t.y - v.look.y) * k;
    v.look.z += (t.z - v.look.z) * k;
    offset.set(
      Math.cos(v.el) * Math.cos(v.az),
      Math.sin(v.el),
      Math.cos(v.el) * Math.sin(v.az)
    );
    // Keep inside the hangar: shorten the arm to the first wall it meets.
    let d = v.dist;
    const lim = (pos: number, dir: number, max: number) =>
      dir > 1e-4 ? (max - pos) / dir : Infinity;
    const roof = HANGAR.wall + HANGAR.rise - 1.2;
    d = Math.min(
      d,
      lim(v.look.x, offset.x, HANGAR.halfW - 1),
      lim(-v.look.x, -offset.x, HANGAR.halfW - 1),
      lim(v.look.z, offset.z, HANGAR.halfD - 1),
      lim(-v.look.z, -offset.z, HANGAR.halfD + 18),
      lim(v.look.y, offset.y, roof)
    );
    camera.position.set(
      v.look.x + offset.x * d,
      v.look.y + offset.y * d,
      v.look.z + offset.z * d
    );
    camera.lookAt(v.look);
    const moving =
      Math.abs(v.goalAz - v.az) > 1e-4 ||
      Math.abs(v.goalEl - v.el) > 1e-4 ||
      Math.abs(v.goalDist - v.dist) > 1e-3 ||
      Math.abs(t.x - v.look.x) +
        Math.abs(t.y - v.look.y) +
        Math.abs(t.z - v.look.z) >
        1e-3;
    if (moving) invalidate();
  });

  return null;
}
