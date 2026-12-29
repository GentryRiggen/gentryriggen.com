import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Plane,
  Quaternion,
  Vector3,
} from "three";
import { Painter } from "@/components/shipwreck/bath/paint";
import {
  ARABIA_STEM_X,
  arabiaHB,
  arabiaSheerZ,
} from "@/lib/shipwreck/ships/arabia";
import {
  TREE_FOOT,
  TREE_SCALE,
  type YearsNow,
} from "@/lib/shipwreck/dig/years";
import { cargoAfloat, snagTree } from "../scene/arabia/riverMesh";
import { hash, noise, smooth } from "../scene/arabia/noise";

/**
 * How the tree caught the Arabia, seen from the side with her bow cut open
 * down the middle: her hold, the trunk that comes in through her planks and
 * up through her deck, the river that comes in after it, and the pieces of
 * her top decks the current carries away later. Everything stands where
 * `yearsAt` says, so time can be dragged either way.
 */
export interface Snagged {
  group: Group;
  /** `ship`: her keel's place, `lean` her trim. */
  update(now: YearsNow, ship: Vector3, lean: number): void;
  dispose(): void;
}

/** How far aft her bow is cut open (m from her middle). */
export const CUT_X = 6;
const PIECES = 46;

/** Her middle line from the cut to her stem: keel up to her deck. */
function section(grow: number): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const N = 40;
  for (let i = 0; i <= N; i += 1) {
    const x = CUT_X + ((ARABIA_STEM_X - CUT_X) * i) / N;
    const top = arabiaSheerZ(x);
    let y = 0.04;
    while (y < top && arabiaHB(x, y) < 0.12) y += 0.04;
    pos.push(x, Math.min(top, y) - grow, 0, x, top - 0.12, 0);
    nor.push(0, 0, 1, 0, 0, 1);
    if (i < N) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setIndex(idx);
  return g;
}

/** Her port side from inside: planks, ribs, floor, and what she carries. */
function inside(): BufferGeometry {
  const p = new Painter();
  const WOOD = [0x8a6642, 0x7a5938, 0x94704a, 0x6d4f31];
  const L = 7;
  const N = 34;
  const at = (i: number, k: number): [number, number, number] => {
    const x = CUT_X + ((ARABIA_STEM_X - CUT_X) * i) / N;
    const y = (arabiaSheerZ(x) * k) / L;
    return [x, y, -Math.max(0, arabiaHB(x, Math.max(0.02, y)) - 0.06)];
  };
  for (let k = 0; k < L; k += 1) {
    const pos: number[] = [];
    for (let i = 0; i < N; i += 1)
      pos.push(
        ...at(i, k),
        ...at(i + 1, k),
        ...at(i + 1, k + 1),
        ...at(i, k),
        ...at(i + 1, k + 1),
        ...at(i, k + 1)
      );
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.computeVertexNormals();
    p.add(g, WOOD[(k * 3) % 4]);
  }
  // Ribs, and the beams that hold her deck up.
  for (let x = CUT_X + 0.5; x < ARABIA_STEM_X - 1.6; x += 1.15) {
    const top = arabiaSheerZ(x);
    const w = arabiaHB(x, top * 0.7);
    p.add(new BoxGeometry(0.16, top - 0.25, 0.16), 0x5b4129, [
      x,
      top / 2,
      -w + 0.14,
    ]);
    p.add(new BoxGeometry(0.18, 0.2, w), 0x6b4d30, [x, top - 0.2, -w / 2]);
  }
  // Her keel, floor and deck, sawn through.
  const n = 26;
  for (let i = 0; i < n; i += 1) {
    const x = CUT_X + ((ARABIA_STEM_X - 0.7 - CUT_X) * (i + 0.5)) / n;
    const w = (ARABIA_STEM_X - 0.7 - CUT_X) / n + 0.02;
    p.add(new BoxGeometry(w, 0.18, 0.3), 0xd8ab70, [
      x,
      arabiaSheerZ(x) - 0.04,
      0.12,
    ]);
    if (x < ARABIA_STEM_X - 2.4)
      p.add(new BoxGeometry(w, 0.24, 0.3), 0xcfa066, [x, 0.02, 0.12]);
  }
  // Barrels and crates, aft of where the tree comes in.
  for (let i = 0; i < 17; i += 1) {
    const kind = hash(i, 301) < 0.55 ? "barrel" : "crate";
    p.add(
      cargoAfloat(kind),
      kind === "barrel" ? 0x9a7044 : 0xb08a50,
      [
        CUT_X + 0.8 + (i % 6) * 1.12,
        0.55 + 0.8 * Math.floor(i / 6) * 0.95,
        -1 - 1.5 * hash(i, 302),
      ],
      [0.95, 0.95, 0.95],
      [0, hash(i, 303) * 3, 0]
    );
  }
  return p.geometry();
}

export function createSnagged(): Snagged {
  const group = new Group();
  const paint = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
  });
  const hold = new Mesh(inside(), paint);
  hold.receiveShadow = true;

  // The river in her hold, up to a level that rises.
  const level = new Plane(new Vector3(0, -1, 0), 0);
  const waterM = new MeshBasicMaterial({
    color: 0x7d5f38,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    clippingPlanes: [level],
  });
  const water = new Mesh(section(0), waterM);
  water.renderOrder = 2;
  const lineM = new MeshBasicMaterial({ color: 0xe6d3ad });
  const line = new Mesh(new BoxGeometry(1, 0.07, 0.04), lineM);

  const tree = new Mesh(snagTree(), paint);
  tree.castShadow = true;

  // Boards, posts and bits of rail from her top decks.
  const boardM = new MeshLambertMaterial({ color: 0xffffff });
  const boards = new InstancedMesh(
    new BoxGeometry(1, 0.09, 0.32),
    boardM,
    PIECES
  );
  boards.frustumCulled = false;
  boards.castShadow = true;
  const stack = new Mesh(
    new CylinderGeometry(0.55, 0.55, 7, 16),
    new MeshLambertMaterial({ color: 0x232120 })
  );
  stack.castShadow = true;
  group.add(hold, water, line, tree, boards, stack);

  const m = new Matrix4();
  const q = new Quaternion();
  const z1 = new Vector3(0, 0, 1);
  const y1 = new Vector3(0, 1, 0);
  const q2 = new Quaternion();
  const at = new Vector3();
  const size = new Vector3();
  const foot = new Vector3();
  const tip = new Vector3();

  return {
    group,
    update: (now, ship, lean) => {
      const isCut = now.cut > 0.02;
      hold.visible = isCut;
      hold.position.copy(ship);
      hold.position.z = 0;
      hold.rotation.z = lean;
      water.visible = isCut && now.fill > 0.01;
      water.position.copy(hold.position);
      water.position.z = 0.03;
      water.rotation.z = lean;
      // Never higher than the river outside, once she lies under it.
      const top = ship.y + 0.1 + 2.3 * now.fill;
      level.constant = top;
      line.visible = water.visible && now.fill < 0.97;
      line.position.set(ship.x + (CUT_X + 22.6) / 2, top, 0.06);
      line.scale.x = 22.6 - CUT_X;

      // The trunk: its foot in the river bed, its broken end wherever she
      // has pushed it, and then with her for good.
      tip.set(now.tip[0], now.tip[1], 0.4);
      foot.set(TREE_FOOT[0], TREE_FOOT[1], 0.4);
      if (now.held > 0) {
        // In her own frame: how she carries it down into the mud.
        at.set(
          ship.x + 18.6 + Math.cos(0.62) * 14.8,
          ship.y + 5.5 - Math.sin(0.62) * 14.8,
          0.4
        );
        foot.lerp(at, now.held);
      }
      tree.visible = now.worn < 0.995;
      tree.position.copy(tip);
      tree.scale.setScalar(TREE_SCALE);
      tree.rotation.z = Math.atan2(foot.y - tip.y, foot.x - tip.x);

      // What the current takes, piece by piece, off down the river.
      const isGoing = now.worn > 0.01 && now.swept < 1;
      boards.visible = isGoing;
      stack.visible = isGoing;
      if (!isGoing) return;
      for (let i = 0; i < PIECES; i += 1) {
        const u = now.swept * 1.7 - 0.7 * hash(i, 401);
        const x0 = -22 + 40 * hash(i, 402);
        const gone = Math.max(0, u);
        const roll = 5 * gone * (hash(i, 403) - 0.5);
        at.set(
          ship.x + x0 - 95 * gone * (0.7 + 0.6 * hash(i, 404)),
          now.water -
            0.25 -
            0.35 * hash(i, 405) +
            0.12 * noise(gone * 14, i) +
            1.6 * (1 - smooth(gone * 7)),
          -5 + 13 * hash(i, 406)
        );
        q.setFromAxisAngle(z1, roll * 0.3).multiply(
          q2.setFromAxisAngle(y1, hash(i, 407) * 3 + roll)
        );
        const k = smooth(u * 9);
        size.set(
          (1.2 + 2.6 * hash(i, 408)) * k,
          k,
          (0.6 + 2 * hash(i, 409)) * k
        );
        boards.setMatrixAt(i, m.compose(at, q, size));
      }
      boards.instanceMatrix.needsUpdate = true;
      const u = now.swept;
      stack.position.set(
        ship.x + 10.6 - 80 * u * u,
        now.water + 3.4 * (1 - smooth(u * 3.2)) - 0.1,
        2.4 + 3 * u
      );
      stack.rotation.set(0, 0.5 * u, (Math.PI / 2) * smooth(u * 3.2));
    },
    dispose: () => {
      for (const o of [hold, water, line, tree, boards, stack])
        o.geometry.dispose();
      for (const o of [paint, waterM, lineM, boardM]) o.dispose();
      (stack.material as MeshLambertMaterial).dispose();
      boards.dispose();
    },
  };
}
