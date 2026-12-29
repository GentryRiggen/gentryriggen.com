import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  ShaderMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  AdditiveBlending,
} from "three";
import { Painter } from "../../bath/paint";
import { thrownGeometry } from "../throwables";
import {
  ball,
  Bin,
  ease,
  fallMaterial,
  finer,
  hump,
  Pool,
  pseudo,
  put,
  wobble,
  type Place,
  type Show,
} from "./kit";

export const EARTH_GLSL = {
  vertex: /* glsl */ `
varying vec3 vOn;
varying vec3 vN;
void main() {
  vOn = normalize(position);
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
  fragment: /* glsl */ `
uniform float uTime;
varying vec3 vOn;
varying vec3 vN;
float gHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1130, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float gNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(gHash(i), gHash(i + vec3(1.0, 0.0, 0.0)), u.x),
        mix(gHash(i + vec3(0.0, 1.0, 0.0)), gHash(i + vec3(1.0, 1.0, 0.0)), u.x), u.y),
    mix(mix(gHash(i + vec3(0.0, 0.0, 1.0)), gHash(i + vec3(1.0, 0.0, 1.0)), u.x),
        mix(gHash(i + vec3(0.0, 1.0, 1.0)), gHash(i + vec3(1.0, 1.0, 1.0)), u.x), u.y),
    u.z);
}
float gFbm(vec3 p) {
  return 0.52 * gNoise(p) + 0.28 * gNoise(p * 2.1 + 4.0) + 0.20 * gNoise(p * 4.7 + 9.0);
}
void main() {
  float land = smoothstep(0.50, 0.535, gFbm(vOn * 2.1 + 21.0));
  vec3 c = mix(vec3(0.01, 0.10, 0.34), vec3(0.02, 0.34, 0.56), gFbm(vOn * 5.0));
  c = mix(c, mix(vec3(0.07, 0.30, 0.05), vec3(0.50, 0.38, 0.16), gFbm(vOn * 6.0 + 2.0)), land);
  c = mix(c, vec3(0.92, 0.96, 1.0), smoothstep(0.80, 0.88, abs(vOn.y) + 0.12 * gNoise(vOn * 9.0)));
  float cloud = smoothstep(0.50, 0.68, gFbm(vOn * vec3(3.0, 5.5, 3.0) + vec3(uTime * 0.03, 0.0, 5.0)));
  c = mix(c, vec3(1.0), cloud * 0.85);
  float day = clamp(dot(vN, normalize(vec3(0.62, 0.42, 0.66))), 0.0, 1.0);
  c *= 0.05 + 1.15 * day;
  float edge = clamp(1.0 - max(vN.z, 0.0), 0.0, 1.0);
  c += vec3(0.20, 0.52, 1.0) * edge * edge * edge * (0.25 + day);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
};

const POOL = 80;
/** Craters: where, and how wide. */
const PITS: readonly (readonly [number, number, number])[] = [
  [-190, -90, 46],
  [170, -170, 60],
  [230, 20, 34],
  [-250, 90, 52],
  [-90, -260, 70],
  [60, -330, 50],
  [-330, -260, 90],
  [330, -330, 110],
  [150, 120, 22],
  [-140, 120, 20],
];
function moonAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  let y =
    5 * Math.sin(x * 0.021 + 1) * Math.cos(z * 0.026) +
    2.4 * Math.sin(x * 0.07 + z * 0.05) +
    26 * ease((r - 330) / 500) * (1 + Math.sin(Math.atan2(z, x) * 7));
  for (const [px, pz, w] of PITS) {
    const u = Math.hypot(x - px, z - pz) / w;
    if (u < 1.6)
      y +=
        u < 1
          ? -w * 0.24 * (1 - u * u) + w * 0.09 * u ** 6
          : w * 0.09 * (1 - (u - 1) / 0.6) ** 2;
  }
  // The pool, and the lip that keeps it in.
  const u = r / POOL;
  if (u < 1) return Math.min(y, 0) * 0 - 22 * (1 - u ** 6) + 3;
  const near = 1 - ease((u - 1) / 0.9);
  return y * (1 - near) + near * (3 + 7 * hump(u - 1, 0.55));
}

/** One of them, sitting on y = 0, looking along +z. */
function alien(skin: number, belly: number, eyes: number): Painter {
  const p = new Painter()
    .add(ball(30, 20), skin, [0, 8, 0], [7.6, 9, 6.8])
    .add(ball(24, 16), belly, [0, 6.8, 2.2], [5.4, 6.2, 5.2])
    .add(ball(30, 14), 0x3a1330, [0, 10.4, 5.7], [3.4, 1.7, 1.6]);
  p.add(new BoxGeometry(1.4, 1.2, 0.8), 0xffffff, [-1.1, 11.2, 7.1]);
  for (let i = 0; i < eyes; i += 1) {
    const x = (i - (eyes - 1) / 2) * 5;
    const y = 18.6 + (eyes === 3 && i === 1 ? 4 : 0);
    p.add(
      new CylinderGeometry(0.8, 1.1, 7, 10),
      skin,
      [x * 0.8, y - 3.4, 0.6],
      [1, 1, 1],
      [0, 0, -x * 0.05]
    )
      .add(ball(20, 14), 0xffffff, [x, y, 0.8], [2.6, 2.6, 2.6])
      .add(ball(14, 10), 0x15101c, [x, y, 3], [1.35, 1.5, 0.8]);
  }
  for (const s of [-1, 1]) {
    p.add(
      ball(16, 10),
      skin,
      [s * 8.3, 8.8, 1.2],
      [3.6, 1.7, 1.7],
      [0, 0, s * 0.6]
    );
    p.add(ball(16, 10), skin, [s * 3.6, 0.7, 2.4], [2.6, 1.3, 3.6]);
  }
  return p;
}

function saucer(): Painter {
  const p = new Painter().add(
    new LatheGeometry(
      [
        [0, -5],
        [12, -5],
        [34, 0],
        [36, 2],
        [33, 4],
        [15, 9],
        [0, 9.5],
      ].map(([x, y]) => new Vector2(x, y)),
      48
    ),
    0xb7c2cf
  );
  p.add(
    new TorusGeometry(15.5, 1.3, 10, 40),
    0xef7b2a,
    [0, 9, 0],
    [1, 1, 1],
    [Math.PI / 2, 0, 0]
  );
  return p;
}

/** Right through the Earth and out: the Moon, with our sea in a crater. */
export function createMoon(): Place {
  const bin = new Bin();
  const group = new Group();

  const land = new PlaneGeometry(1500, 1500, 170, 170).rotateX(-Math.PI / 2);
  const at = land.attributes.position;
  const color = new Float32Array(at.count * 3);
  const c = new Color();
  for (let i = 0; i < at.count; i += 1) {
    const x = finer(at.getX(i), 750);
    const z = finer(at.getZ(i), 750);
    const y = moonAt(x, z);
    at.setXYZ(i, x, y, z);
    const speck = 0.27 + 0.09 * pseudo(Math.round(x / 9), Math.round(z / 9));
    c.setRGB(speck, speck * 0.98, speck * 1.02).multiplyScalar(
      0.85 + 0.02 * Math.max(-12, Math.min(10, y))
    );
    c.toArray(color, i * 3);
  }
  land.setAttribute("color", new BufferAttribute(color, 3));
  land.computeVertexNormals();
  const ground = bin.mesh(land, bin.paint(0.95));
  group.add(ground);
  const pool = new Pool(
    bin,
    POOL + 6,
    POOL - 2,
    0x59d3ea,
    0x0c5f93,
    0x223a66,
    1
  );
  group.add(pool.mesh);

  // Boulders, so it is not bare.
  const rocks = bin.many(bin.keep(ball(7, 5)), bin.plain(0x74747c, 1), 60);
  for (let i = 0; i < 60; i += 1) {
    const a = pseudo(i) * Math.PI * 2;
    const r = 118 + 330 * pseudo(i, 1);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const isNear = z > 60;
    put(
      rocks,
      i,
      x,
      moonAt(x, z),
      z,
      isNear ? 2 : 2 + 9 * pseudo(i, 2) ** 3,
      i
    );
  }
  group.add(rocks);

  const dots = new Float32Array(1100 * 3);
  const tint = new Float32Array(1100 * 3);
  for (let i = 0; i < 1100; i += 1) {
    const y = -0.15 + 1.1 * pseudo(i);
    const a = pseudo(i, 1) * Math.PI * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    dots.set([Math.cos(a) * r * 3000, y * 3000, Math.sin(a) * r * 3000], i * 3);
    const b = 0.25 + 0.75 * pseudo(i, 2) ** 3;
    tint.set([b, b, b * (0.85 + 0.3 * pseudo(i, 3))], i * 3);
  }
  const starG = bin.keep(new BufferGeometry());
  starG.setAttribute("position", new BufferAttribute(dots, 3));
  starG.setAttribute("color", new BufferAttribute(tint, 3));
  const stars = new Points(
    starG,
    bin.keep(
      new PointsMaterial({
        size: 3,
        sizeAttenuation: false,
        vertexColors: true,
        fog: false,
      })
    )
  );
  group.add(stars);

  const earthAt = new Vector3(-330, 196, -760);
  const earthM = bin.keep(
    new ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: EARTH_GLSL.vertex,
      fragmentShader: EARTH_GLSL.fragment,
    })
  );
  const earth = new Group();
  earth.position.copy(earthAt);
  const globe = new Mesh(bin.keep(ball(64, 40)), earthM);
  globe.scale.setScalar(142);
  earth.add(globe);
  // The hole, and the sea running out of it, all the way here.
  const mouth = new Vector3(72, -92, 84);
  const hole = bin.mesh(
    new TorusGeometry(15, 4.5, 14, 36),
    bin.plain(0xf4f2ec, 0.4),
    true
  );
  hole.position.copy(mouth);
  hole.lookAt(mouth.clone().multiplyScalar(2));
  earth.add(hole);
  group.add(earth);
  const fallM = fallMaterial(bin, 150);
  const fall = bin.mesh(
    new TubeGeometry(
      new CatmullRomCurve3([
        earthAt.clone().add(mouth),
        new Vector3(-150, 190, -560),
        new Vector3(-30, 185, -330),
        new Vector3(4, 110, -110),
        new Vector3(8, 0, -52),
      ]),
      90,
      8,
      14
    ),
    fallM,
    true
  );
  fall.frustumCulled = false;
  group.add(fall);

  const skin = bin.paint(0.35);
  // The board, and the one who dives off it.
  const board = bin.mesh(
    new Painter()
      .add(new BoxGeometry(60, 1.6, 13), 0x2fc6d6, [-8, 27, 0])
      .add(new BoxGeometry(6, 32, 12), 0xf0f3f5, [17, 11, 0])
      .add(new BoxGeometry(3, 30, 2), 0xb9c4cb, [27, 11, 5])
      .add(new BoxGeometry(3, 30, 2), 0xb9c4cb, [27, 11, -5])
      .add(new BoxGeometry(2, 1.4, 10), 0xb9c4cb, [27, 6, 0])
      .add(new BoxGeometry(2, 1.4, 10), 0xb9c4cb, [27, 13, 0])
      .add(new BoxGeometry(2, 1.4, 10), 0xb9c4cb, [27, 20, 0])
      .geometry(),
    bin.paint(0.4)
  );
  board.position.set(92, 3, -14);
  group.add(board);
  const diver = new Group();
  diver.add(bin.mesh(alien(0x67c93d, 0xc9f08c, 1).geometry(), skin));
  diver.scale.setScalar(1.25);
  group.add(diver);

  const floaty = new Group();
  const ring = bin.mesh(thrownGeometry.cow(), skin);
  ring.scale.setScalar(3.1);
  const swimmer = bin.mesh(alien(0xb45be0, 0xecc2ff, 3).geometry(), skin);
  swimmer.scale.setScalar(1.15);
  swimmer.position.y = -1;
  floaty.add(ring, swimmer);
  group.add(floaty);

  const tan = new Group();
  const chair = new Painter()
    .add(new BoxGeometry(34, 1.6, 17), 0xff5d73, [6, 7, 0])
    .add(
      new BoxGeometry(22, 1.6, 17),
      0xff5d73,
      [-18, 14, 0],
      [1, 1, 1],
      [0, 0, -0.75]
    );
  for (const x of [-9, 20])
    for (const z of [-7, 7])
      chair.add(new CylinderGeometry(0.8, 0.8, 8, 8), 0xf5f7f8, [x, 3, z]);
  // His sunshade.
  chair
    .add(new CylinderGeometry(0.8, 0.8, 52, 10), 0xf5f7f8, [-24, 26, -12])
    .add(new ConeGeometry(27, 10, 10, 1, true), 0xffd23f, [-24, 54, -12]);
  const shade = bin.mesh(chair.geometry(), bin.paint(0.5));
  (shade.material as ReturnType<Bin["plain"]>).side = DoubleSide;
  const sleeper = new Group();
  sleeper.add(bin.mesh(alien(0xf59a2f, 0xffdf9e, 2).geometry(), skin));
  const glasses = bin.mesh(
    new Painter()
      .add(ball(16, 10), 0x0e0f14, [-2.5, 18.6, 3.6], [3.1, 2.4, 1.1])
      .add(ball(16, 10), 0x0e0f14, [2.5, 18.6, 3.6], [3.1, 2.4, 1.1])
      .add(new BoxGeometry(11, 0.8, 0.8), 0x0e0f14, [0, 19.4, 3.6])
      .geometry(),
    bin.paint(0.08)
  );
  sleeper.add(glasses);
  tan.add(shade, sleeper);
  tan.position.set(-104, 9, 0);
  tan.rotation.y = -0.35;
  group.add(tan);

  const ufo = new Group();
  ufo.add(bin.mesh(saucer().geometry(), bin.paint(0.2, 0.7)));
  const glassM = bin.plain(0x9ff0ff, 0.05);
  glassM.transparent = true;
  glassM.opacity = 0.4;
  const dome = bin.mesh(ball(30, 18), glassM, true);
  dome.scale.set(14.5, 13, 14.5);
  dome.position.y = 9;
  const pilot = bin.mesh(alien(0x3fc9b0, 0xc8fff0, 3).geometry(), skin);
  pilot.scale.setScalar(0.62);
  pilot.position.y = 7;
  const bulbs = bin.many(
    bin.keep(ball(12, 8)),
    bin.keep(new MeshBasicMaterial({ color: 0xffffff })),
    14
  );
  const beamM = bin.keep(
    new MeshBasicMaterial({
      color: 0x7dffb2,
      transparent: true,
      opacity: 0.24,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
    })
  );
  const beam = bin.mesh(
    new CylinderGeometry(9, 42, 74, 40, 1, true).translate(0, -40, 0),
    beamM,
    true
  );
  ufo.add(dome, pilot, bulbs, beam);
  ufo.scale.setScalar(1.35);
  group.add(ufo);
  const HUE = new Color();

  return {
    group,
    pokes: { diver, floaty, tan, earth },
    sky: 0x04050d,
    haze: 0,
    sun: { from: [0.6, 0.5, 0.62], power: 3.6, color: 0xfffaf0 },
    light: { sky: 0x7c93c8, ground: 0x55545c, power: 0.7 },
    ship: { size: 0.68, from: [-60, 190, -260], at: [12, 0, 10], yaw: -0.12 },
    lift: ({ all, t }) => {
      const up =
        all < 1.6 ? 0 : ease((all - 1.6) / 2) * (1 - ease((all - 9) / 2));
      return {
        up: 34 * up + 2 * up * Math.sin(t * 2),
        roll: 0.14 * up * Math.sin(t * 1.7),
      };
    },
    eye: [0, 74, 196],
    look: [0, 34, -40],
    update(show: Show) {
      const { t, all } = show;
      pool.update(show);
      fallM.uniforms.uTime.value = t;
      earthM.uniforms.uTime.value = t;
      show.splash(8 + 8 * Math.sin(t * 23), 2, -52, 2, 1);
      const e = show.since("earth");
      globe.rotation.y = t * 0.05 + 9 * ease(e / 2.4);
      const squash = wobble(e, 13, 1.6);
      earth.scale.set(1 + 0.09 * squash, 1 - 0.09 * squash, 1);
      const gush = 1 + 1.1 * hump(e - 0.3, 2.2);
      hole.scale.setScalar(gush);
      if (e > 0.6 && e < 2.6) show.splash(8, 3, -50, 7, 2.2);

      // Off the board, up, over, and in; then out he pops on to it again.
      const d = show.since("diver");
      const TIP_X = 57;
      if (d < 0.35) {
        diver.position.set(TIP_X, 31 - 4 * hump(d, 0.35), -14);
        diver.scale.set(1.25, 1.25 * (1 - 0.3 * hump(d, 0.35)), 1.25);
        diver.rotation.set(0, -0.5, 0);
      } else if (d < 1.6) {
        const u = (d - 0.35) / 1.25;
        diver.scale.setScalar(1.12);
        diver.position.set(
          TIP_X - 13 * u,
          31 * (1 - u) + 150 * u * (1 - u) - 14 * u,
          -14 + 48 * u
        );
        diver.rotation.set(u * Math.PI * 4, -0.5, 0);
        if (u > 0.93) show.splash(44, 3, 34, 22, 2.6);
      } else if (d < 2.6) {
        diver.position.set(44, -40, 34);
      } else if (d < 3.6) {
        const u = d - 2.6;
        diver.scale.setScalar(1.25);
        diver.position.set(
          44 + (TIP_X - 44) * u,
          -14 + 45 * u + 130 * u * (1 - u),
          34 - 48 * u
        );
        diver.rotation.set(0, -0.5 + u * Math.PI * 4, 0);
        if (u < 0.1) show.splash(44, 3, 34, 9, 1.8);
      } else {
        diver.scale.set(1.25, 1.25 * (1 + 0.03 * Math.sin(t * 5)), 1.25);
        diver.position.set(TIP_X, 31 + 1.6 * Math.abs(Math.sin(t * 2.6)), -14);
        diver.rotation.set(0, -0.5 + 0.2 * Math.sin(t * 0.9), 0);
      }

      const f = show.since("floaty");
      const spin = f < 3 ? 26 * ease(f / 3) : 26;
      const far = 1 + 0.22 * hump(f, 3);
      floaty.position.set(
        -54 * far + 3 * Math.sin(t * 0.5),
        3 + Math.sin(t * 1.5) + 7 * hump(f, 0.7),
        30 * far - 6 + 3 * Math.sin(t * 0.37)
      );
      floaty.rotation.set(
        0.05 * Math.sin(t * 1.4) + 0.2 * hump(f, 3) * Math.sin(t * 9),
        0.35 + 0.3 * Math.sin(t * 0.4) + spin,
        0.05 * Math.sin(t * 1.1)
      );
      if (f < 2.4) show.splash(floaty.position.x, 3, floaty.position.z, 3, 1.3);

      // Fast asleep, till he is not.
      const w = show.since("tan");
      const jump = hump(w, 0.9);
      sleeper.position.set(-9 + 8 * jump, 9 + 34 * jump, 1);
      sleeper.rotation.set(
        -0.2 * (1 - jump),
        Math.PI / 2 - 1.0 + 0.9 * jump + 12 * ease(w / 0.9) * (w < 0.9 ? 1 : 0),
        0.62 * (1 - jump) + 0.02 * Math.sin(t * 1.6)
      );
      const g = hump(w, 1.5);
      glasses.position.set(0, 26 * g, 5 * g);
      glasses.rotation.x = w < 1.5 ? w * 12 : 0;

      ufo.visible = all >= 0;
      if (all >= 0) {
        const down = ease(all / 1.5);
        const off = ease((all - 11) / 2.5);
        ufo.position.set(
          (1 - down) * 260 + 7 * Math.sin(t * 0.9) - off * 420,
          92 + (1 - down) * 190 + 3 * Math.sin(t * 1.6) + off * 260,
          6 - (1 - down) * 240 - off * 200
        );
        ufo.rotation.set(
          0.08 * Math.sin(t * 1.4),
          t * 1.2,
          0.3 * (1 - down) - 0.4 * hump(all - 11, 2.5)
        );
        beam.visible = all > 1.3 && all < 10.8;
        beamM.opacity = 0.075 + 0.025 * Math.sin(t * 11);
        for (let i = 0; i < 14; i += 1) {
          const a = (i / 14) * Math.PI * 2;
          put(bulbs, i, Math.cos(a) * 34, 1.6, Math.sin(a) * 34, 2);
          bulbs.setColorAt(i, HUE.setHSL((i / 7 + t * 0.6) % 1, 1, 0.58));
        }
        bulbs.instanceMatrix.needsUpdate = true;
        if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
      }
    },
    dispose: () => bin.dispose(),
  };
}
