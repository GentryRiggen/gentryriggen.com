import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { BoatRecipe } from "@/components/shipwreck/model/titanicRecipe";
import { swungOutY } from "@/components/shipwreck/model/titanicRecipe";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import { sampleTrack } from "@/lib/shipwreck/sim/track";
import { lightByShip, type PartUniforms } from "./shipLight";
import {
  clamp01,
  mix,
  seeded,
  sheerAt,
  smooth,
  type SharedUniforms,
} from "./shared";

/**
 * The people on her decks and in her boats. Everyone's place is worked out
 * from the time alone (no steps kept), so the night can be scrubbed. They
 * walk aft as the bow goes down, they are at the boats, and rowing away. When
 * her lights fail the decks are dark, and nobody is shown there again: this
 * is about the ship, not about anyone being hurt.
 */

/** Seconds of the night a boat takes from the davits to the water. */
export const LOWER_S = 150;
const ABOARD = 34;

function paint(g: BufferGeometry, c: number): BufferGeometry {
  const col = new Color(c);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) col.toArray(a, i * 3);
  g.setAttribute("color", new BufferAttribute(a, 3));
  g.deleteAttribute("uv");
  return g;
}

/** A small standing figure: a long coat, a head, a pale lifebelt. */
function figure(isSitting: boolean): BufferGeometry {
  const h = isSitting ? 0.35 : 0.85;
  const coat = paint(
    new CapsuleGeometry(0.21, h, 2, 6).translate(0, h / 2 + 0.2, 0),
    0xffffff
  );
  const belt = paint(
    new BoxGeometry(0.46, 0.42, 0.4).translate(0, h + 0.12, 0),
    0xfff4dc
  );
  const head = paint(
    new SphereGeometry(0.125, 6, 5).translate(0, h + 0.58, 0),
    0xd9a889
  );
  return mergeGeometries([coat, belt, head].map((g) => g.toNonIndexed()));
}

/** A clinker-built lifeboat's shell, 9.1 m long, open, with thwarts. */
function boatShell(): BufferGeometry {
  const L = 9.1;
  const nx = 18;
  const nu = 8;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= nx; i += 1) {
    const u = (i / nx) * 2 - 1;
    const w =
      1.38 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6)), 0.75);
    const top = 1.15 + 0.38 * u * u;
    const keel = 0.12 * Math.pow(Math.abs(u), 4) * 4;
    for (let j = 0; j <= nu; j += 1) {
      const a = (j / nu) * Math.PI - Math.PI / 2;
      const c = Math.cos(a);
      pos.push(
        (u * L) / 2,
        keel + (top - keel) * (1 - Math.pow(c, 0.7)),
        Math.sin(a) * w
      );
    }
  }
  for (let i = 0; i < nx; i += 1)
    for (let j = 0; j < nu; j += 1) {
      const a = i * (nu + 1) + j;
      const b = a + nu + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const flat = g.toNonIndexed();
  flat.setAttribute(
    "uv",
    new BufferAttribute(new Float32Array(flat.attributes.position.count * 2), 2)
  );
  const parts = [paint(flat, 0xe9e4d6)];
  for (const x of [-2.7, -1.35, 0, 1.35, 2.7])
    parts.push(
      paint(
        new BoxGeometry(0.24, 0.05, 2.3).translate(x, 0.82, 0).toNonIndexed(),
        0x8a5a30
      )
    );
  for (const s of [-1, 1])
    parts.push(
      paint(
        new BoxGeometry(3.8, 0.08, 0.08)
          .translate(0, 1.2, s * 1.33)
          .toNonIndexed(),
        0x6d4423
      )
    );
  return mergeGeometries(parts);
}

export interface BoatEvent {
  index: number;
  t: number;
}

export interface BoatState {
  /** Shown (left the davits). */
  isOut: boolean;
  isAfloat: boolean;
  position: Vector3;
  quaternion: Quaternion;
}

/** A boat come back for those in the water (`leapers.ts`). */
export interface BoatBack {
  x: number;
  z: number;
  yaw: number;
  aboard: number;
  isRowing: boolean;
}

export interface Crowd {
  group: Group;
  /** Where boat `i` is instead, when it goes back for people. */
  comesBack: ((i: number, t: number) => BoatBack | null) | null;
  /** Lanterns' places, for the glow sprites (y −999: none). */
  lanterns: Vector3[];
  boats: BoatState[];
  update(
    t: number,
    wall: number,
    ship: Matrix4,
    isWhole: boolean,
    power: number
  ): void;
  dispose(): void;
}

interface Person {
  x: number;
  y: number;
  deck: number;
  to: number;
  start: number;
  takes: number;
  leaves: number;
  size: number;
  phase: number;
}

export function createCrowd(
  shared: SharedUniforms,
  part: PartUniforms,
  recipe: readonly BoatRecipe[],
  events: readonly BoatEvent[],
  track: SimTrack
): Crowd {
  const rand = seeded(2224);
  const group = new Group();
  const cloth = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
  });
  const wood = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.7,
    side: 2,
  });
  // In the boats: a lantern's light on the faces nearest it.
  const lit = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    emissive: 0x2a1c10,
    emissiveIntensity: 0.9,
  });
  lightByShip(cloth, shared, part, "cloth");
  lightByShip(lit, shared, part, "lit-cloth");
  lightByShip(wood, shared, part, "boat");
  const standing = figure(false);
  const sitting = figure(true);
  const shell = boatShell();
  const oarShape = paint(
    mergeGeometries([
      new BoxGeometry(4.4, 0.07, 0.07).translate(1.5, 0, 0).toNonIndexed(),
      new BoxGeometry(0.8, 0.03, 0.2).translate(3.9, 0, 0).toNonIndexed(),
    ]),
    0xb98a52
  );

  // ---- on deck -----------------------------------------------------------
  const people: Person[] = [];
  const blocked = (x: number, y: number) => {
    // The gymnasium, and the first class entrance.
    if (x > 23.4 && x < 33.8 && Math.abs(y) < 10.9) return true;
    // Boats still in their chocks at the deck edge.
    return recipe.some(
      (b) =>
        b.hasDavits &&
        Math.abs(x - b.x) < 5 &&
        Math.abs(y) > 10.2 &&
        Math.sign(y) === Math.sign(b.y)
    );
  };
  const add = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    deck: number,
    n: number,
    aft: number
  ) => {
    for (let i = 0; i < n; i += 1) {
      const side = rand() < 0.5 ? -1 : 1;
      const x = mix(x0, x1, rand());
      const y = side * mix(y0, y1, rand());
      if (deck > 28 && blocked(x, y)) continue;
      const to = Math.min(x, mix(aft, aft + 26, Math.pow(rand(), 1.6)));
      const start = 7400 + rand() * 900 - (x + 80) * 3;
      people.push({
        x,
        y,
        deck,
        to,
        start,
        takes: 500 + Math.abs(x - to) * 9 + rand() * 300,
        leaves: rand() < 0.3 ? 4200 + rand() * 4200 : Infinity,
        size: 0.88 + rand() * 0.2,
        phase: rand() * 10,
      });
    }
  };
  add(-78, 68, 7.6, 13.2, 28.19, 620, -78);
  add(-135, -108, 0.5, 9.5, 22.4, 210, -136);
  add(-106, -92, 3, 11, 19.66, 90, -106);
  add(-79, -6, 11.4, 13.4, 25.15, 190, -80);
  const crowd = new InstancedMesh(standing, cloth, people.length);
  const coats = [
    0x14151a, 0x1d1a18, 0x2a2320, 0x23262e, 0x3a2f28, 0x4a4238, 0x55504a,
  ];
  const c = new Color();
  people.forEach((_, i) =>
    crowd.setColorAt(
      i,
      c.set(coats[Math.floor(rand() * coats.length)]).multiplyScalar(2.1)
    )
  );

  // ---- in the boats ------------------------------------------------------
  const hulls = new InstancedMesh(shell, wood, 20);
  const crew = new InstancedMesh(sitting, lit, 20 * ABOARD);
  const oars = new InstancedMesh(oarShape, wood, 20 * 6);
  const seats = Array.from({ length: 20 * ABOARD }, (_, i) => {
    const k = i % ABOARD;
    const x = -2.9 + Math.floor(k / 4) * 0.72 + (rand() - 0.5) * 0.2;
    // Inside the hull, which narrows to its ends.
    const half = Math.pow(1 - Math.pow(Math.abs(x) / 4.55, 2.6), 0.75);
    return new Vector3(
      x,
      0.62 + (rand() - 0.5) * 0.1,
      (((k % 4) - 1.5) * 0.56 + (rand() - 0.5) * 0.1) * half
    );
  });
  seats.forEach((_, i) =>
    crew.setColorAt(
      i,
      c.set(coats[Math.floor(rand() * coats.length)]).multiplyScalar(2.1)
    )
  );
  const fallsGeo = new BufferGeometry();
  const fallsPos = new BufferAttribute(new Float32Array(20 * 4 * 3), 3);
  fallsGeo.setAttribute("position", fallsPos);
  const ropes = new LineBasicMaterial({ color: 0xc8b48a });
  lightByShip(ropes, shared, part, "rope");
  const falls = new LineSegments(fallsGeo, ropes);
  for (const o of [crowd, hulls, crew, oars, falls]) {
    o.frustumCulled = false;
    group.add(o);
  }

  const when = new Map(events.map((e) => [e.index, e.t]));
  const lowerAt = recipe.map((_, i) => when.get(i) ?? Infinity);
  // Where the ship was when each boat touched the water.
  const leftFrom = recipe.map((b, i) => {
    if (!Number.isFinite(lowerAt[i])) return new Vector3();
    const f = sampleTrack(track, lowerAt[i]);
    const p = f.bodies[f.bodies.length - 1];
    return new Vector3(p.x + b.x, 0, -(p.y + swungOutY(b)));
  });
  const boats: BoatState[] = recipe.map(() => ({
    isOut: false,
    isAfloat: false,
    position: new Vector3(),
    quaternion: new Quaternion(),
  }));
  const lanterns = recipe.map(() => new Vector3(0, -999, 0));
  const m = new Matrix4();
  const m2 = new Matrix4();
  const p = new Vector3();
  const q = new Quaternion();
  const s = new Vector3(1, 1, 1);
  const yAxis = new Vector3(0, 1, 0);
  const shipQ = new Quaternion();
  const zero = new Matrix4().makeScale(0, 0, 0);
  const head = new Vector3();

  const crowdOut: Crowd = {
    group,
    comesBack: null,
    lanterns,
    boats,
    update(t, wall, ship, isWhole, power) {
      const show = isWhole && power > 0.02;
      crowd.visible = show;
      if (show) {
        people.forEach((o, i) => {
          if (t > o.leaves) {
            crowd.setMatrixAt(i, zero);
            return;
          }
          const u = smooth(0, 1, (t - o.start) / o.takes);
          const x = mix(o.x, o.to, u);
          const walking = u > 0 && u < 1;
          const wander = walking ? 0 : Math.sin(wall * 0.12 + o.phase) * 0.35;
          p.set(x + wander, o.deck + sheerAt(x) + 0.02, -o.y);
          p.applyMatrix4(ship);
          // The sea has her deck there: they have gone aft before it.
          if (p.y < 0.25) {
            crowd.setMatrixAt(i, zero);
            return;
          }
          if (walking) p.y += Math.abs(Math.sin(wall * 5 + o.phase)) * 0.05;
          q.setFromAxisAngle(
            yAxis,
            walking ? Math.PI : o.phase + Math.sin(wall * 0.2 + o.phase) * 0.5
          );
          m.compose(p, q, s.setScalar(o.size));
          crowd.setMatrixAt(i, m);
        });
        crowd.instanceMatrix.needsUpdate = true;
      }

      shipQ.setFromRotationMatrix(ship);
      recipe.forEach((b, i) => {
        const st = boats[i];
        const at = lowerAt[i];
        const down = (t - at) / LOWER_S;
        st.isOut = down > -0.35;
        st.isAfloat = down >= 1;
        const sideZ = -Math.sign(b.y);
        const fromDeck = b.hasDavits || b.kind !== "collapsible";
        if (!st.isOut || (!fromDeck && !st.isAfloat)) {
          hulls.setMatrixAt(i, zero);
          for (let k = 0; k < ABOARD; k += 1)
            crew.setMatrixAt(i * ABOARD + k, zero);
          for (let k = 0; k < 6; k += 1) oars.setMatrixAt(i * 6 + k, zero);
          for (let k = 0; k < 4; k += 1) fallsPos.setXYZ(i * 4 + k, 0, -999, 0);
          lanterns[i].set(0, -999, 0);
          if (!st.isOut) return;
          st.isOut = false;
          return;
        }
        const swing = clamp01((down + 0.35) / 0.35);
        const swungZ = -swungOutY(b);
        const row = Math.max(0, t - at - LOWER_S);
        if (!st.isAfloat) {
          p.set(b.x, b.z + 0.2, mix(-b.y, swungZ, swing)).applyMatrix4(ship);
          p.y = mix(p.y, 0, smooth(0, 1, clamp01(down)));
          q.setFromAxisAngle(yAxis, 0);
          // A little uneven on the falls, as the hands pay out.
          m2.makeRotationZ(Math.sin(t * 0.21 + i) * 0.05 * swing);
          q.multiply(new Quaternion().setFromRotationMatrix(m2));
        } else {
          // Out and away, each on its own bearing, then resting on the oars.
          const dist =
            210 * (1 - Math.exp(-row / 760)) +
            (i % 5) * 16 * clamp01(row / 900);
          const turn = ((i * 0.618) % 1) * 1.5 - 0.75;
          p.copy(leftFrom[i]);
          p.x += Math.sin(turn) * dist + 60 * smooth(0, 4000, row);
          p.z += sideZ * Math.cos(turn) * (dist + 1.5);
          p.y = Math.sin(wall * 0.7 + i) * 0.05 - 0.52;
          const heading = sideZ > 0 ? -Math.PI / 2 + turn : Math.PI / 2 - turn;
          q.setFromAxisAngle(yAxis, mix(0, heading, smooth(0, 60, row)));
          m2.makeRotationZ(Math.sin(wall * 0.9 + i * 2) * 0.012);
          q.multiply(new Quaternion().setFromRotationMatrix(m2));
        }
        const back = crowdOut.comesBack?.(i, t) ?? null;
        if (back) {
          p.set(back.x, Math.sin(wall * 0.7 + i) * 0.05 - 0.52, back.z);
          q.setFromAxisAngle(yAxis, back.yaw);
        }
        st.position.copy(p);
        st.quaternion.copy(q);
        const k9 = b.length / 9.144;
        m.compose(p, q, s.set(k9, 1, k9));
        hulls.setMatrixAt(i, m);
        for (let k = 0; k < ABOARD; k += 1) {
          // (Spread along it, however many are in.)
          if (back && (k * 13) % ABOARD >= back.aboard) {
            crew.setMatrixAt(i * ABOARD + k, zero);
            continue;
          }
          const seat = seats[i * ABOARD + k];
          const sway =
            st.isAfloat && k % 6 === 0 ? Math.sin(wall * 1.9 + i) * 0.16 : 0;
          m2.makeRotationY(seat.x > 0 ? 1.6 : -1.5);
          m2.setPosition(seat.x + sway, seat.y, seat.z);
          m2.premultiply(m);
          crew.setMatrixAt(i * ABOARD + k, m2);
        }
        for (let k = 0; k < 6; k += 1) {
          if (!st.isAfloat) {
            oars.setMatrixAt(i * 6 + k, zero);
            continue;
          }
          const sd = k % 2 ? 1 : -1;
          const beat = wall * 1.9 + i;
          const rowing = 1 - smooth(1500, 2600, row);
          m2.makeRotationY(
            -sd * (Math.PI / 2 + Math.sin(beat) * 0.42 * rowing)
          );
          m2.multiply(
            new Matrix4().makeRotationZ(-0.24 + Math.cos(beat) * 0.1 * rowing)
          );
          m2.setPosition((Math.floor(k / 2) - 1) * 2, 1.25, sd * 1.1);
          m2.premultiply(m);
          oars.setMatrixAt(i * 6 + k, m2);
        }
        for (let k = 0; k < 2; k += 1) {
          const end = (k ? 1 : -1) * 3.6;
          if (st.isAfloat) {
            fallsPos.setXYZ(i * 4 + k * 2, 0, -999, 0);
            fallsPos.setXYZ(i * 4 + k * 2 + 1, 0, -999, 0);
          } else {
            head
              .set(b.x + end, b.deckZ + 5.2, mix(-b.y, swungZ, swing))
              .applyMatrix4(ship);
            fallsPos.setXYZ(i * 4 + k * 2, head.x, head.y, head.z);
            fallsPos.setXYZ(i * 4 + k * 2 + 1, p.x + end, p.y + 1.4, p.z);
          }
        }
        // Not every boat had a lamp.
        if (st.isAfloat && i % 3 !== 1)
          lanterns[i].set(3.9, 2, 0).applyMatrix4(m);
        else lanterns[i].set(0, -999, 0);
      });
      for (const o of [hulls, crew, oars]) o.instanceMatrix.needsUpdate = true;
      fallsPos.needsUpdate = true;
    },
    dispose() {
      for (const g of [standing, sitting, shell, oarShape, fallsGeo])
        g.dispose();
      for (const o of [crowd, hulls, crew, oars]) o.dispose();
      cloth.dispose();
      lit.dispose();
      wood.dispose();
      ropes.dispose();
    },
  };
  return crowdOut;
}
