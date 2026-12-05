/**
 * The line-up's landmarks as plain three.js meshes at their true sizes
 * (`lib/shipwreck/lineup/landmarks.ts`): one mesh each, coloured by
 * vertex, so the four cost four draw calls. Built about their own pivot
 * (`Placed.x`, `Placed.y`): centred along the row and across it, from
 * y = 0 up. Three axes: x along the row, y up, z toward the camera.
 */

import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Vector2,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  BUS_HEIGHT_M,
  ESB_TIERS,
  FIELD_CROSSBAR_M,
  FIELD_GOAL_LINES_M,
  FIELD_UPRIGHT_M,
  landmark,
  type LandmarkId,
} from "@/lib/shipwreck/lineup/landmarks";

const FT = 0.3048;

function painted(g: BufferGeometry, hex: number): BufferGeometry {
  // Merging needs the same attributes everywhere: no uvs.
  const geo = g.index ? g.toNonIndexed() : g;
  if (geo !== g) g.dispose();
  geo.deleteAttribute("uv");
  const c = new Color(hex);
  const n = geo.getAttribute("position").count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new BufferAttribute(colors, 3));
  return geo;
}

/** A box from (x0, y0, z0) to (x1, y1, z1). */
function box(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  hex: number
): BufferGeometry {
  const g = new BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return painted(g, hex);
}

function esb(): BufferGeometry[] {
  const parts: BufferGeometry[] = [];
  const stone = 0xcdc6b4;
  const shade = 0xa9a291;
  ESB_TIERS.forEach((t, i) => {
    if (i === ESB_TIERS.length - 1) return;
    parts.push(box(-t.w / 2, t.w / 2, t.y0, t.y1, -t.d / 2, t.d / 2, stone));
    // Its piers and windows, as dark bands up each tier's face.
    const bands = Math.max(2, Math.round(t.w / 7));
    for (let b = 0; b < bands; b++) {
      const x = -t.w / 2 + ((b + 0.5) * t.w) / bands;
      parts.push(
        box(x - 1, x + 1, t.y0 + 2, t.y1 - 2, t.d / 2, t.d / 2 + 0.3, shade)
      );
    }
  });
  const mast = ESB_TIERS[ESB_TIERS.length - 1];
  const spire = new CylinderGeometry(0.5, 2.5, mast.y1 - mast.y0, 10);
  spire.translate(0, (mast.y0 + mast.y1) / 2, 0);
  parts.push(painted(spire, 0x9aa0a6));
  return parts;
}

function field(): BufferGeometry[] {
  const l = landmark("field");
  const half = l.lengthM / 2;
  const d = l.depthM / 2;
  const goal = FIELD_GOAL_LINES_M / 2;
  const parts = [
    box(-half, half, -0.5, 0.15, -d, d, 0x3f8f3a),
    box(-half, -goal, 0.15, 0.2, -d, d, 0x2f6f8f),
    box(goal, half, 0.15, 0.2, -d, d, 0x8f2f2f),
  ];
  // Yard lines every 10 yards, goal line to goal line (drawn wider than
  // their 4 inches so they show).
  for (let y = 0; y <= 100; y += 10) {
    const x = -goal + y * 3 * FT;
    parts.push(box(x - 0.3, x + 0.3, 0.2, 0.24, -d, d, 0xffffff));
  }
  // Goal posts on the end lines: a post, the crossbar 10 ft up and
  // 18 ft 6 in wide, the uprights 35 ft above it.
  const bar = (18.5 * FT) / 2;
  for (const x of [-half, half]) {
    const post = 0xf2c230;
    parts.push(box(x - 0.15, x + 0.15, 0, FIELD_CROSSBAR_M, -0.15, 0.15, post));
    parts.push(
      box(
        x - 0.1,
        x + 0.1,
        FIELD_CROSSBAR_M - 0.1,
        FIELD_CROSSBAR_M + 0.1,
        -bar,
        bar,
        post
      )
    );
    for (const z of [-bar, bar])
      parts.push(
        box(
          x - 0.08,
          x + 0.08,
          FIELD_CROSSBAR_M,
          FIELD_CROSSBAR_M + FIELD_UPRIGHT_M,
          z - 0.08,
          z + 0.08,
          post
        )
      );
  }
  return parts;
}

function bus(): BufferGeometry[] {
  const l = landmark("bus");
  const half = l.lengthM / 2;
  const w = l.depthM / 2;
  const yellow = 0xf5b400;
  const black = 0x1b1d21;
  // Front to the right, as the ships' bows: the body, then the hood.
  const hood = half - 2.3;
  const parts = [
    box(-half, hood, 0.55, BUS_HEIGHT_M, -w, w, yellow),
    box(hood, half, 0.55, 1.75, -w * 0.85, w * 0.85, yellow),
    // The windows down both sides and the windscreen.
    box(-half + 0.5, hood - 0.6, 1.8, 2.6, -w - 0.02, w + 0.02, black),
    box(hood - 0.05, hood + 0.05, 1.8, 2.7, -w * 0.8, w * 0.8, black),
    // The black rub rails.
    box(-half, hood, 1.2, 1.3, -w - 0.03, w + 0.03, black),
  ];
  for (const x of [-half + 2.8, hood + 0.9]) {
    const wheel = new CylinderGeometry(0.5, 0.5, l.depthM + 0.1, 14);
    wheel.rotateX(Math.PI / 2);
    wheel.translate(x, 0.5, 0);
    parts.push(painted(wheel, black));
  }
  return parts;
}

function whale(): BufferGeometry[] {
  const l = landmark("whale");
  const r = l.heightM / 2;
  // The body's radius along it, head (top of the lathe) to the tail stock.
  const pts: Vector2[] = [];
  const n = 18;
  for (let i = 0; i <= n; i++) {
    const t = i / n; // 0 tail, 1 head
    const swell = Math.sin(Math.PI * Math.min(1, Math.pow(t, 0.55)));
    const rad = i === 0 || i === n ? 0.05 : Math.max(0.25, r * swell);
    pts.push(new Vector2(rad, -l.lengthM / 2 + 2 + t * (l.lengthM - 2)));
  }
  const body = new LatheGeometry(pts, 16);
  // The lathe turns about y: lay it along x, head to the right; flatten
  // it a little (a whale is wider than it is deep).
  body.rotateZ(-Math.PI / 2);
  body.scale(1, 1, l.depthM / l.heightM);
  body.translate(0, r, 0);
  const blue = 0x5b7486;
  const parts = [painted(body, blue)];
  // The flukes, flat and wide, and a flipper each side.
  parts.push(
    box(
      -l.lengthM / 2,
      -l.lengthM / 2 + 2.5,
      r - 0.15,
      r + 0.15,
      -3.5,
      3.5,
      blue
    )
  );
  parts.push(
    box(4, 7, r - 1.2, r - 0.9, -l.depthM / 2 - 1.8, l.depthM / 2 + 1.8, blue)
  );
  return parts;
}

const BUILD: Record<LandmarkId, () => BufferGeometry[]> = {
  esb,
  field,
  bus,
  whale,
};

/** One landmark as one mesh, about its pivot. Dispose its geometry and
 *  material with `disposeLandmark`. */
export function buildLandmark(id: LandmarkId): Mesh {
  const parts = BUILD[id]();
  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  if (!merged) throw new Error(`Could not build ${id}`);
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  const mesh = new Mesh(
    merged,
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 })
  );
  mesh.name = `lineup-${id}`;
  return mesh;
}

export function disposeLandmark(mesh: Mesh): void {
  mesh.geometry.dispose();
  const m = mesh.material;
  if (Array.isArray(m)) for (const x of m) x.dispose();
  else m.dispose();
}
