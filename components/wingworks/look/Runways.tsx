"use client";

import { useEffect, useMemo } from "react";
import { BufferGeometry, Float32BufferAttribute, Matrix4 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Runway, World } from "@/lib/wingworks/world/world";
import { PALETTE } from "./palette";

/**
 * Block numerals as a seven-segment display: which segments each digit
 * lights (a top, b top right, c bottom right, d bottom, e bottom left,
 * f top left, g middle).
 */
const SEGMENTS: Record<string, string> = {
  "0": "abcdef",
  "1": "bc",
  "2": "abged",
  "3": "abgcd",
  "4": "fgbc",
  "5": "afgcd",
  "6": "afgedc",
  "7": "abc",
  "8": "abcdefg",
  "9": "abcdfg",
};

/** The runway's number painted at an end: its heading in tens of degrees. */
function numberOf(heading: number): string {
  // Heading 0 is +x, which the island's map calls east (090).
  const deg = (((90 + (heading * 180) / Math.PI) % 360) + 360) % 360;
  const n = Math.round(deg / 10) || 36;
  return String(n).padStart(2, "0");
}

/**
 * White runway paint, in the runway's frame (x along it, z across, y up):
 * edge lines, a dashed centre line, threshold bars, the runway number at
 * each end, touchdown-zone bars and the two big aiming-point blocks.
 */
function runwayMarks(r: Runway): BufferGeometry {
  const pos: number[] = [];
  const rect = (x0: number, x1: number, z0: number, z1: number) => {
    pos.push(x0, 0, z0, x0, 0, z1, x1, 0, z0, x1, 0, z0, x0, 0, z1, x1, 0, z1);
  };
  const hl = r.length / 2;
  const hw = r.width / 2;
  rect(-hl, hl, hw - 1.2, hw - 0.6);
  rect(-hl, hl, -hw + 0.6, -hw + 1.2);
  for (let x = -hl + 70; x < hl - 70; x += 30) rect(x, x + 15, -0.45, 0.45);
  for (const end of [-1, 1]) {
    // Threshold piano keys.
    for (let k = 0; k < 8; k++) {
      const z = -hw + 2.5 + k * ((r.width - 5) / 7.4);
      const x0 = end < 0 ? -hl + 4 : hl - 26;
      rect(x0, x0 + 22, z, z + 1.8);
    }
    // The number, read by a plane landing from this end: "up" on the
    // glyph is along the runway, away from the end; "right" is the
    // pilot's right.
    const num = numberOf(r.heading + (end < 0 ? 0 : Math.PI));
    const gh = 10;
    const gw = 5;
    const t = 1.1;
    const from = 32;
    const glyph = (gx0: number, gx1: number, gy0: number, gy1: number) => {
      // Glyph (right, up) to runway (x, z) for a plane coming from `end`.
      const xa = end * hl - end * (from + gy0);
      const xb = end * hl - end * (from + gy1);
      const za = -end * gx0;
      const zb = -end * gx1;
      rect(
        Math.min(xa, xb),
        Math.max(xa, xb),
        Math.min(za, zb),
        Math.max(za, zb)
      );
    };
    [...num].forEach((ch, i) => {
      const left = (i - num.length / 2) * (gw + 2.2) + 1.1;
      const on = SEGMENTS[ch] ?? "";
      const seg = (s: string, a: number, b: number, c: number, d: number) => {
        if (on.includes(s)) glyph(left + a, left + b, c, d);
      };
      seg("a", 0, gw, gh - t, gh);
      seg("g", 0, gw, gh / 2 - t / 2, gh / 2 + t / 2);
      seg("d", 0, gw, 0, t);
      seg("f", 0, t, gh / 2, gh);
      seg("b", gw - t, gw, gh / 2, gh);
      seg("e", 0, t, 0, gh / 2);
      seg("c", gw - t, gw, 0, gh / 2);
    });
    // Touchdown-zone bars and the aiming point.
    const tz = (from: number, len: number, z0: number, z1: number) => {
      const a = end < 0 ? -hl + from : hl - from - len;
      rect(a, a + len, z0, z1);
      rect(a, a + len, -z1, -z0);
    };
    tz(62, 14, 4, 5.4);
    tz(62, 14, 6.4, 7.8);
    tz(95, 28, 4.5, 8.5);
    tz(140, 14, 5.2, 6.8);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** A runway's asphalt, in its frame. */
function asphalt(r: Runway): BufferGeometry {
  const l = r.length / 2;
  const w = r.width / 2;
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new Float32BufferAttribute(
      [-l, 0, -w, -l, 0, w, l, 0, -w, l, 0, -w, -l, 0, w, l, 0, w],
      3
    )
  );
  g.computeVertexNormals();
  return g;
}

/**
 * Every runway's pieces made by `make`, moved into the world (less the
 * origin, and `lift` m up), as one geometry.
 */
function allOf(
  world: World,
  origin: { x: number; y: number; z: number },
  lift: number,
  make: (r: Runway) => BufferGeometry
): BufferGeometry {
  const parts = world.runways.map((r) =>
    make(r).applyMatrix4(
      new Matrix4()
        .makeTranslation(
          r.centre.x - origin.x,
          r.centre.y - origin.y + lift,
          r.centre.z - origin.z
        )
        .multiply(new Matrix4().makeRotationY(-r.heading))
    )
  );
  const g = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!g) throw new Error("wingworks: runways could not be merged");
  return g;
}

interface RunwaysProps {
  world: World;
  /** World point drawn at the scene's origin. */
  origin: { x: number; y: number; z: number };
  shadows?: boolean;
}

/**
 * The world's runways: asphalt and white paint, every runway's in one
 * draw call each.
 */
export default function Runways({
  world,
  origin,
  shadows = true,
}: RunwaysProps) {
  const { x, y, z } = origin;
  const ground = useMemo(
    () => allOf(world, { x, y, z }, 0.06, asphalt),
    [world, x, y, z]
  );
  const marks = useMemo(
    () => allOf(world, { x, y, z }, 0.09, runwayMarks),
    [world, x, y, z]
  );
  useEffect(
    () => () => {
      ground.dispose();
      marks.dispose();
    },
    [ground, marks]
  );
  return (
    <>
      <mesh geometry={ground} receiveShadow={shadows}>
        <meshStandardMaterial color={PALETTE.runway} roughness={0.9} />
      </mesh>
      <mesh geometry={marks} receiveShadow={shadows}>
        <meshStandardMaterial color={PALETTE.runwayLine} roughness={0.8} />
      </mesh>
    </>
  );
}
