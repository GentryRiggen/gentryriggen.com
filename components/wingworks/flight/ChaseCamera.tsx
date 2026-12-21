"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3, type PerspectiveCamera } from "three";
import { surfaceAt } from "@/lib/wingworks/world/world";
import { WORLD } from "@/lib/wingworks/world/archipelago";
import type { Track } from "./track";

interface ChaseCameraProps {
  track: Track;
  /** The farther view (the HUD's toggle). */
  far: boolean;
  reducedMotion: boolean;
}

/** Slowest a damped value settles, per second. */
const FOLLOW = 3.2;
const TURN = 2.2;
const ZOOM = 2.5;
/** The far view: this much farther back, and this much wider (degrees). */
const FAR_BACK = 1.3;
const FAR_FOV = 6;
/** The end card's slow circle, radians a second. */
const CIRCLE = 0.12;

function wrap(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/**
 * Behind and a little above the plane, following its heading (not its
 * bank or pitch, so the horizon stays calm), smoothly. A crash stops it
 * turning with the wreck; once the card is up it circles slowly.
 */
export default function ChaseCamera({
  track,
  far,
  reducedMotion,
}: ChaseCameraProps) {
  const st = useRef({
    first: true,
    yaw: 0,
    dist: 0,
    offset: new Vector3(),
    look: new Vector3(),
    fwd: new Vector3(),
    want: new Vector3(),
    up: new Vector3(),
    /** 0 while flying, eases to 1 once the end card is up. */
    end: 0,
    /** 0 close, eases to 1 in the far view. */
    wide: 0,
  });

  useFrame((state, delta) => {
    const camera = state.camera as PerspectiveCamera;
    const size = state.size;
    const s = st.current;
    const dt = Math.min(Math.max(delta, 0), 0.1);
    const aspect = size.width / Math.max(size.height, 1);
    s.wide += ((far ? 1 : 0) - s.wide) * (1 - Math.exp(-ZOOM * dt));
    if (Math.abs(s.wide - (far ? 1 : 0)) < 1e-3) s.wide = far ? 1 : 0;
    // The far view: a little farther back, higher and wider, with the
    // plane low in the frame and much more of the world ahead of it.
    const fov = (aspect < 1 ? 66 : 52) + FAR_FOV * s.wide;
    if (Math.abs(camera.fov - fov) > 1e-3) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    // Plane heading from its nose, flattened.
    s.fwd.set(1, 0, 0).applyQuaternion(track.quat);
    const flat = Math.hypot(s.fwd.x, s.fwd.z);
    const heading = flat > 0.2 ? Math.atan2(s.fwd.z, s.fwd.x) : s.yaw;
    const base = Math.max(9, track.size * 3.1 + 3);
    const goalDist = far ? base * FAR_BACK : base;
    if (s.first) {
      s.first = false;
      s.end = track.ended ? 1 : 0;
      s.yaw = heading;
      s.dist = goalDist;
      s.wide = far ? 1 : 0;
    }
    if (track.ended && !reducedMotion) {
      s.yaw += CIRCLE * dt;
    } else if (track.phase !== "crashed") {
      s.yaw += wrap(heading - s.yaw) * (1 - Math.exp(-TURN * dt));
    }
    s.dist += (goalDist - s.dist) * (1 - Math.exp(-ZOOM * dt));
    s.end += ((track.ended ? 1 : 0) - s.end) * (1 - Math.exp(-ZOOM * dt));
    // Once the card is up, a little higher, looking down at the plane so it
    // sits above the card rather than behind it.
    const lift = s.dist * (0.4 + 0.16 * s.wide + 0.15 * s.end);
    s.want.set(-Math.cos(s.yaw) * s.dist, lift, -Math.sin(s.yaw) * s.dist);
    // The offset is smoothed, not the position, so a fast plane never
    // drags away from the camera.
    if (s.offset.lengthSq() === 0) s.offset.copy(s.want);
    s.offset.lerp(s.want, 1 - Math.exp(-FOLLOW * dt));
    camera.position.copy(track.com).add(s.offset);
    const floor = surfaceAt(WORLD, camera.position.x, camera.position.z) + 1.5;
    if (camera.position.y < floor) camera.position.y = floor;
    s.look.copy(track.com);
    s.look.y += s.dist * (0.12 + 0.13 * s.wide - 0.42 * s.end);
    camera.up.set(0, 1, 0);
    camera.lookAt(s.look);
  }, -1);

  return null;
}
