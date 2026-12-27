import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  type Material,
} from "three";
import {
  createTitanicModel,
  recipeFor,
} from "@/components/shipwreck/model/shipModel";
import { splashShapeOf } from "@/components/shipwreck/scene/splash/shipShape";
import { rescueLivery } from "@/lib/shipwreck/people/rescue";
import { getShip } from "@/lib/shipwreck/ships";
import { clamp01, type SharedUniforms } from "./shared";
import { lightByShip, relight, type PartUniforms } from "./shipLight";

/**
 * The Carpathia, at the end of the film (1.85): she steams in at first
 * light, lies beside everybody in the water, and they all climb the nets
 * down her side. No small boats. Her side to them is +z; her bow is +x.
 */

/** One way up her side: where the net meets the sea, and her rail. */
export interface Net {
  x: number;
  /** Her side there, from her middle, and the rail's height (sea is 0). */
  z: number;
  y: number;
}

/** How far apart the ways up are, and the stretch of her they are on (m). */
const APART_M = 1.5;
const HALF_M = 52;
/** She comes from this far, and lies still by this much of the shot. */
const FROM_M = 210;
export const LIES_AT = 0.32;

const CARPATHIA = getShip("carpathia");

/** Her boat deck runs this far aft; its lifeboats are all away tonight. */
const BOAT_DECK_X = -48;

/** The nets down her side: under every clear place at her rail, and all
 *  along her boat deck. */
export function netsOf(): Net[] {
  const { spots } = splashShapeOf(recipeFor(CARPATHIA));
  const nets: Net[] = [];
  for (let x = -HALF_M; x <= HALF_M; x += APART_M) {
    // The outermost rail there (the ship frame's y is −z).
    const near = spots
      .filter((s) => s.ny < -0.8 && Math.abs(s.x - x) < 1.6)
      .sort((a, b) => a.y - b.y || a.z - b.z)[0];
    if (near && x > BOAT_DECK_X)
      nets.push({ x, z: -near.y + 0.3, y: near.z - CARPATHIA.draught });
  }
  const top = nets.reduce((a, n) => (n.y > a.y ? n : a), nets[0]);
  if (top)
    for (let x = BOAT_DECK_X; x < top.x - 1; x += APART_M)
      if (nets.every((n) => Math.abs(n.x - x) >= APART_M * 0.9))
        nets.push({ ...top, x });
  return nets;
}

/** Where along x she is, `u` through the rescue (0: where she lies). */
export function comesAt(u: number): number {
  const left = 1 - clamp01(u / LIES_AT);
  return -FROM_M * left * left;
}

export interface CarpathiaScene {
  group: Group;
  /** `u` through the rescue, or null when she is not there. */
  update(u: number | null, x: number, z: number, wall: number): void;
  dispose(): void;
}

export function createCarpathia(
  shared: SharedUniforms,
  nets: Net[],
  isLight: boolean
): CarpathiaScene {
  const model = createTitanicModel(CARPATHIA, {
    quality: isLight ? "low" : "medium",
    breakX: null,
  });
  const livery = rescueLivery("carpathia", "titanic");
  if (livery) model.handles.setLivery(livery);
  const part: PartUniforms = { uPartInv: { value: new Matrix4() } };
  // Her own lamps, not the Titanic's (those are out by now).
  const own: SharedUniforms = { ...shared, uPower: { value: 0.35 } };
  const copies: Material[] = [
    ...relight(model.handles.whole, own, part).values(),
  ];
  model.handles.light.uIntensity.value = 7;
  model.handles.setPower(1);
  const rope = new LineBasicMaterial({ color: 0xcdb98c });
  lightByShip(rope, own, part, "nets");
  const net = new LineSegments(ropes(nets), rope);
  net.frustumCulled = false;
  const group = new Group();
  group.add(model.handles.root, net);
  group.visible = false;
  return {
    group,
    update(u, x, z, wall) {
      group.visible = u !== null;
      if (u === null) return;
      group.position.set(x + comesAt(u), 0, z);
      const { whole } = model.handles;
      whole.position.set(0, -CARPATHIA.draught, 0);
      whole.rotation.set(0.004 * Math.sin(wall * 0.5), 0, 0);
      net.visible = u > LIES_AT * 0.7;
      group.updateMatrixWorld(true);
      part.uPartInv.value.copy(whole.matrixWorld).invert();
    },
    dispose() {
      model.dispose();
      for (const m of copies) m.dispose();
      net.geometry.dispose();
      rope.dispose();
    },
  };
}

/** Rope squares under every way up, in panels with gaps between. */
function ropes(nets: Net[]): BufferGeometry {
  const at: number[] = [];
  const half = APART_M / 2;
  nets.forEach((n) => {
    for (const w of [-half, 0, half])
      at.push(n.x + w, -1, n.z, n.x + w, n.y + 0.2, n.z);
    for (let y = -0.8; y < n.y; y += 0.6)
      at.push(n.x - half, y, n.z, n.x + half, y, n.z);
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(at, 3));
  // (The relit shader reads a normal on nothing but faces.)
  return g;
}

/** Someone's way aboard: which net, and when (0..1 of the rescue). */
export interface Climb {
  net: number;
  /** Behind this many others at the net's foot. */
  row: number;
  /** At the foot of the net, and over her rail. */
  footAt: number;
  topAt: number;
  /** Stays at the rail to wave (0 or 1 deep), or goes in (null). */
  rail: number | null;
}

const FIRST = LIES_AT + 0.01;
const LAST = 0.74;
const CLIMB = 0.2;

/** Who goes up which net, and when: everyone, a net each in turn. */
export function planClimbs(count: number, nets: number): Climb[] {
  if (nets === 0) return [];
  const rows = Math.ceil(count / nets);
  return Array.from({ length: count }, (_, i) => {
    const net = i % nets;
    const row = Math.floor(i / nets);
    const mine = Math.floor((count - 1 - net) / nets) + 1;
    // Each net a little out of step with its neighbours.
    const off = ((net * 0.618) % 1) * 0.9;
    const footAt = FIRST + ((LAST - FIRST) * (row + off)) / rows;
    const last = mine - 1 - row;
    return {
      net,
      row,
      footAt,
      topAt: footAt + CLIMB,
      rail: last < 2 ? 1 - last : null,
    };
  });
}

/** How far out from her side they wait, `row` back (m). */
export function waitsOut(row: number): number {
  return 7 + row * 2.3;
}
