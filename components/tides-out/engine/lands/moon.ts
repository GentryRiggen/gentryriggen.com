import {
  BackSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Texture,
} from "three";
import { bayAt, FREE_BAY, PARKING } from "@/lib/tides-out/lands/moon";
import type { Thing } from "@/lib/tides-out/lands";
import { PLANET_R } from "@/lib/tides-out/lands/moonLevels";
import { TURN } from "@/lib/tides-out/math";
import {
  ball,
  beam,
  crisp,
  drum,
  hoop,
  lathe,
  limb,
  metal,
  rock,
  BRASS,
  CHROME,
  GOLD,
  type At,
  type Tint,
} from "../models/kit";
import type { SeaLook } from "../look";
import { fun, slab as flat, soft } from "../toys/bits";
import { painted, plainGnome, slab, weld, withPlace } from "./gear";
import {
  cheeseblock,
  cheesewedge,
  eyes,
  lids,
  moonSkin,
  queuesign,
  rail,
  sleeper,
  till,
} from "./moonBits";
import type { Backdrop, Extra, LandExtra, LandLook, LandModel } from "./types";

/** The Moon: grey dust, a black sky full of stars, and home hanging in it. */
const SKY: SeaLook = {
  zenith: 0x05070d,
  horizon: 0x2b3240,
  sun: 0xfff4e2,
  sunAt: [2.35, 0.42],
  sunPower: 4.4,
  sky: 0x9fb6e6,
  floor: 0x6f7078,
  skyPower: 0.85,
  haze: 0,
  clouds: 0,
  night: 0,
  sandLow: 0x7d8088,
  sandHigh: 0xd9d8d2,
  stone: 0x4c4f58,
  stoneTop: 0x9b9ca2,
  life: 0x7d8088,
  lifeTop: 0xb9b9b6,
  growth: 0,
  wet: 0,
  embers: 0,
  shallow: 0x3fd8c8,
  deep: 0x06506e,
  exposure: 1.02,
};
const EARTH_AT = new Vector3(0.86, 0.27, -0.42).normalize();

/** Black, with a great many stars, and the Earth: blue, and sandy where the
 *  sea has gone down the plug hole. */
function backdrop(noise: Texture): Backdrop {
  const root = new Group();
  const stars = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uNoise: { value: noise } },
    vertexShader: `varying vec3 vP;
void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime;
uniform sampler2D uNoise;
varying vec3 vP;
float dots(vec3 d, float n, float few) {
  vec3 cell = floor(d * n);
  float r = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float s = smoothstep(0.5, 0.05, length(fract(d * n) - 0.5));
  return step(few, r) * s * (0.65 + 0.35 * sin(uTime * 1.7 + r * 900.0));
}
void main() {
  vec3 d = normalize(vP);
  // The Milky Way, faintly, on a slant.
  float band = exp(-pow(dot(d, normalize(vec3(0.35, 0.8, 0.5))) * 3.4, 2.0));
  // Whole turns of it, or there would be a seam.
  vec2 q = vec2(atan(d.z, d.x) * 0.63662, d.y * 1.2);
  float cl = textureLod(uNoise, q, 0.0).r * textureLod(uNoise, q * 2.0 + 0.4, 0.0).g;
  vec3 c = vec3(0.004, 0.006, 0.014) + vec3(0.16, 0.14, 0.26) * band * cl * 0.9;
  c += vec3(0.9, 0.95, 1.0) * dots(d, 150.0, 0.993);
  c += vec3(1.0, 0.86, 0.66) * dots(d, 84.0, 0.996) * 1.2;
  c += vec3(0.6, 0.75, 1.0) * dots(d, 260.0, 0.99) * (0.25 + band);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const dome = new Mesh(new SphereGeometry(2400, 32, 24), stars);
  dome.renderOrder = -5;
  dome.frustumCulled = false;
  const sun = new Vector3(-0.55, 0.42, 0.72).normalize();
  const world = new ShaderMaterial({
    uniforms: {
      uTime: stars.uniforms.uTime,
      uNoise: { value: noise },
      uSun: { value: sun },
    },
    vertexShader: `varying vec3 vP;
varying vec3 vN2;
varying vec3 vE;
void main() {
  vP = normalize(position);
  vN2 = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vE = normalize(cameraPosition - w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `uniform sampler2D uNoise;
uniform vec3 uSun;
uniform float uTime;
varying vec3 vP;
varying vec3 vN2;
varying vec3 vE;
void main() {
  // The plug hole faces us: +x, before the Earth is turned.
  float a = atan(vP.z, vP.y);
  float r = acos(clamp(vP.x, -1.0, 1.0));
  vec2 q = vP.zy * 0.33;
  float land = texture2D(uNoise, q + 0.13).r * 0.62 + texture2D(uNoise, q * 2.6).g * 0.38;
  vec3 sea = mix(vec3(0.02, 0.19, 0.5), vec3(0.05, 0.5, 0.66), smoothstep(0.35, 0.6, texture2D(uNoise, q * 1.7 + 0.4).b));
  vec3 grass = mix(vec3(0.16, 0.42, 0.13), vec3(0.6, 0.52, 0.24), smoothstep(0.4, 0.7, texture2D(uNoise, q * 3.4).r));
  vec3 c = mix(sea, grass, smoothstep(0.5, 0.53, land));
  // The dry bay, its wet edge going round and round, and the hole.
  float bay = 0.62 + 0.09 * (textureLod(uNoise, vec2(a * 0.31831, 0.3), 0.0).r - 0.5);
  float dry = 1.0 - smoothstep(bay - 0.02, bay + 0.01, r);
  float swirl = sin(a * 3.0 + r * 26.0 - uTime * 0.7) * 0.5 + 0.5;
  vec3 sand = mix(vec3(0.75, 0.5, 0.26), vec3(0.98, 0.8, 0.5), swirl * 0.5 + 0.5 * texture2D(uNoise, q * 5.0).r);
  c = mix(c, sand, dry);
  c = mix(c, vec3(0.88, 1.0, 1.0), smoothstep(0.035, 0.0, abs(r - bay)) * 0.8);
  float rim = smoothstep(0.03, 0.02, abs(r - 0.19));
  c = mix(c, vec3(0.85, 0.88, 0.92) * (0.7 + 0.5 * sin(a * 2.0 + 0.6)), rim);
  c = mix(c, vec3(0.01, 0.015, 0.03), 1.0 - smoothstep(0.155, 0.165, r));
  // Cloud.
  vec2 w = q * 1.3 + vec2(uTime * 0.002, 0.0);
  float cl = texture2D(uNoise, w).g * 0.6 + texture2D(uNoise, w * 3.1 + 0.2).r * 0.4;
  c = mix(c, vec3(1.0), smoothstep(0.55, 0.68, cl) * 0.9 * smoothstep(0.24, 0.5, r));
  float lit = smoothstep(-0.12, 0.55, dot(vN2, uSun));
  c *= 0.05 + 1.05 * lit;
  float edge = 1.0 - max(0.0, dot(vN2, vE));
  c += vec3(0.25, 0.6, 1.0) * pow(edge, 2.6) * (0.2 + 0.9 * lit);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const earth = new Mesh(new SphereGeometry(265, 48, 32), world);
  earth.position.copy(EARTH_AT).multiplyScalar(1500);
  // Its plug hole looks at whoever is here.
  earth.quaternion.setFromUnitVectors(
    new Vector3(1, 0, 0),
    EARTH_AT.clone()
      .add(new Vector3(0.12, -0.34, 0.3))
      .normalize()
      .negate()
  );
  earth.renderOrder = -4;
  root.add(dome, earth);
  return {
    root,
    update(t, eye) {
      stars.uniforms.uTime.value = t;
      root.position.set(eye.x, 0, eye.z);
    },
    dispose() {
      dome.geometry.dispose();
      earth.geometry.dispose();
      stars.dispose();
      world.dispose();
    },
  };
}

/** Dust: pale on top, darker down the sides, dimpled all over. */
const dust = (noise: Texture) =>
  withPlace(
    new MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
    { uNoise: { value: noise } },
    "uniform sampler2D uNoise;",
    /* glsl */ `
  vec2 p = vAt.xz;
  float side = 1.0 - smoothstep(0.55, 0.85, vUpw.y);
  vec4 big = texture2D(uNoise, p * 0.0052);
  vec4 mid = texture2D(uNoise, p * 0.021 + 0.31);
  vec4 fine = texture2D(uNoise, p * 0.085);
  vec3 low = vec3(0.235, 0.24, 0.27);
  vec3 high = vec3(0.62, 0.61, 0.585);
  vec3 c = mix(low, high, smoothstep(0.3, 0.7, big.r * 0.55 + mid.g * 0.45));
  c *= 0.84 + 0.3 * fine.b;
  // Little craters: a dark cup, and a pale lip on the sunny side.
  for (int k = 0; k < 2; k++) {
    float s = k == 0 ? 0.085 : 0.22;
    vec2 cell = floor(p * s);
    vec2 h = fract(sin(vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)))) * 43758.5453);
    vec2 off = fract(p * s) - 0.3 - 0.4 * h;
    float r = 0.1 + 0.17 * h.x;
    float d = length(off) / r;
    float cup = 1.0 - smoothstep(0.55, 0.95, d);
    float lip = smoothstep(0.75, 1.0, d) * (1.0 - smoothstep(1.0, 1.4, d));
    float sunny = 0.5 - 0.5 * dot(normalize(off + 1e-4), normalize(vec2(-0.7, 0.71)));
    float on = step(0.35, h.y);
    c *= 1.0 - on * cup * (0.2 + 0.3 * (1.0 - sunny));
    c += on * lip * 0.13 * sunny;
  }
  vec3 stone = mix(vec3(0.13, 0.135, 0.16), vec3(0.36, 0.355, 0.36), texture2D(uNoise, vec2(vAt.y * 0.04 + mid.r * 0.1, big.g)).r);
  c = mix(c, stone * (0.75 + 0.5 * texture2D(uNoise, vec2(p.x + p.y, vAt.y) * 0.05).b), side);
  diffuseColor.rgb = c;`
  );

/** A gnome with his head in a goldfish bowl. The goldfish does not mind. */
export const mooner = (): LandModel => {
  const { body } = plainGnome();
  const fish = fun(
    (s) => {
      const F = 0xff7a18;
      s.add(ball(8, 6), F, [0.62, 4.9, 1.08], [0.44, 0.27, 0.17]);
      s.add(ball(6, 4), 0xffb04a, [0.12, 4.95, 1.08], [0.2, 0.3, 0.05]);
      s.add(ball(5, 4), 0x111111, [0.86, 4.98, 1.22], 0.06);
      // The bowl's rim, round his neck.
      s.add(hoop(1.45, 0.16, 20, 6).rotateX(Math.PI / 2), CHROME, [0, 2.2, 0]);
      // And a tank of something on his back.
      s.add(soft(0.8, 1.5, 1.3, 0.25), 0xf4f2ec, [-1.25, 1.6, 0]);
      s.add(drum(0.12, 0.12, 0.5, 6), 0xf2571a, [-1.25, 2.55, 0.3]);
    },
    { grain: 0.05 },
    true
  )().body;
  const bowl = new SphereGeometry(2.35, 20, 14);
  bowl.scale(1, 1.02, 1).translate(0, 4.05, 0);
  return { body: weld([body, fish]), glass: bowl };
};

const boulder = (seed: number) =>
  fun(
    (s) => {
      s.add(rock(seed, 3), stony, [0, 1.1, 0], [2.7, 2.1, 2.4]);
      s.add(rock(seed + 3, 2), stony, [1.9, 0.5, 1.4], [1.1, 0.9, 1.2]);
    },
    { cell: 0.7, grain: 0.3 }
  );
const stony: Tint = (c, _x, _y, _z, _nx, ny) =>
  c.set(ny > 0.45 ? 0xb4b3b0 : 0x6c6e78);

const CHEESE = 0xffc52e;
const RIND = 0xf28a1a;
const PIT = 0xd98c12;
/** Holes on a round of it: [angle, how far out, how wide]. */
const HOLES = [
  [0.3, 5.6, 1.5],
  [1.5, 4, 1.1],
  [2.4, 6.4, 1.2],
  [3.4, 3.4, 1.7],
  [4.3, 6, 1.4],
  [5.4, 4.6, 1],
  [0.9, 1.4, 1],
] as const;
const cheeseround = fun((s) => {
  s.add(
    crisp(
      lathe(
        [
          [0, 0],
          [9, 0],
          [9.4, 0.5],
          [9.4, 3.3],
          [8.9, 4],
          [0, 4],
        ],
        30,
        0.6
      )
    ),
    (c, x, y, z) =>
      c.set(Math.hypot(x, z) > 8.95 && y < 3.9 && y > 0.1 ? RIND : CHEESE)
  );
  for (const [a, r, w] of HOLES)
    s.add(crisp(drum(w, w, 0.12, 14)), PIT, [
      Math.cos(a) * r,
      4.02,
      Math.sin(a) * r,
    ]);
});

/** A small saucer, parked, on its three legs. */
const saucer = fun((s, glow) => {
  const HULL = metal(0x9fb0bd, 0.25);
  s.add(
    crisp(
      lathe(
        [
          [0, 2.6],
          [2.6, 2.7],
          [6.6, 3.9],
          [7.6, 4.6],
          [6.4, 5.3],
          [3.4, 6.1],
          [0, 6.2],
        ],
        26,
        0.5
      )
    ),
    (c, x, y, z, nx, ny, nz) =>
      Math.hypot(x, z) > 6.9 ? c.set(0xef4c8b) : HULL(c, x, y, z, nx, ny, nz)
  );
  s.add(ball(18, 10), 0x7fe3d4, [0, 6, 0], [3, 2.5, 3]);
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * TURN + 0.4;
    s.strut(
      [Math.cos(a) * 3.6, 3.2, Math.sin(a) * 3.6],
      [Math.cos(a) * 5.4, 0.2, Math.sin(a) * 5.4],
      0.5,
      0.5,
      CHROME
    );
    s.add(crisp(drum(1, 0.8, 0.4, 10)), CHROME, [
      Math.cos(a) * 5.4,
      0.2,
      Math.sin(a) * 5.4,
    ]);
  }
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * TURN;
    glow.add(
      ball(6, 4),
      i % 2 ? 0xffd23a : 0x6dffb0,
      [Math.cos(a) * 5.6, 5.55, Math.sin(a) * 5.6],
      [0.55, 0.4, 0.55]
    );
  }
  // The ticket, under the wiper.
  s.add(
    soft(2.2, 0.14, 1.5, 0.04),
    0xffe14a,
    [4.5, 6, 0.4],
    1,
    [0, 0.4, -0.35]
  );
  s.add(
    soft(1.5, 0.16, 0.2, 0.04),
    0xd8430c,
    [4.5, 6.08, 0.4],
    1,
    [0, 0.4, -0.35]
  );
});

/** Four white lines and a letter's worth of nothing. */
const bay = fun((s) => {
  const W = 0xf4f2ec;
  const [a, b] = [10.5, 9.6];
  for (const z of [-b, b]) s.add(soft(a * 2, 0.2, 0.9, 0.08), W, [0, 0.12, z]);
  s.add(soft(0.9, 0.2, b * 2, 0.08), W, [a, 0.12, 0]);
});

/** The gnome who writes the tickets: a cap, and a pad of them. */
const warden = (): LandModel => {
  const { body } = plainGnome();
  const kit = fun(
    (s) => {
      s.add(crisp(drum(1.15, 1.25, 0.7, 16)), 0x1d2f6a, [-0.1, 4, 0]);
      s.add(crisp(drum(1.5, 1.45, 0.36, 16)), 0x1d2f6a, [-0.1, 4.5, 0]);
      s.add(
        soft(1.3, 0.14, 1.7, 0.06),
        0x111722,
        [1.05, 3.74, 0],
        1,
        [0, 0, -0.18]
      );
      s.add(ball(8, 6), GOLD, [1.05, 4.15, 0], [0.2, 0.3, 0.3]);
      s.add(
        soft(0.3, 1.1, 0.9, 0.05),
        0xffe14a,
        [1.65, 2.05, 0.75],
        1,
        [0, 0, -0.3]
      );
    },
    { grain: 0.04 },
    true
  )().body;
  return { body: weld([body, kit]) };
};

/** The very first car up here, on a plinth, behind a rope. */
const museum = fun((s, glow) => {
  s.add(crisp(drum(9, 8.6, 1.4, 36)), 0xb8322a, [0, 0.7, 0]);
  s.add(crisp(drum(8.2, 8, 0.4, 36)), 0xf4ead2, [0, 1.5, 0]);
  s.within([0, 1.7, 0], [0, 0.35, 0], () => {
    s.add(soft(8, 0.5, 3.6, 0.15), metal(0xc9b26a, 0.3), [0, 2, 0]);
    for (const x of [-2.9, 2.9])
      for (const z of [-2.5, 2.5]) {
        s.add(hoop(1.35, 0.32, 18, 7), CHROME, [x, 1.35, z]);
        for (let i = 0; i < 4; i += 1)
          s.add(beam(2.6, 0.16, 0.16), CHROME, [x, 1.35, z], 1, [
            0,
            0,
            (i * Math.PI) / 4,
          ]);
        s.add(soft(3.2, 0.3, 1.1, 0.12), 0xe07a1e, [x, 2.95, z]);
      }
    for (const z of [-0.95, 0.95]) {
      s.add(soft(1.5, 0.35, 1.4, 0.12), 0xf4f2ec, [-0.4, 2.6, z]);
      s.add(soft(0.35, 2, 1.4, 0.12), 0xf4f2ec, [-1.2, 3.5, z], 1, [0, 0, 0.2]);
    }
    // The dish: like an umbrella blown inside out.
    s.add(drum(0.12, 0.12, 4.4, 7), CHROME, [3.2, 4.4, 0]);
    s.add(
      crisp(
        lathe(
          [
            [0, 0],
            [1.2, 0.25],
            [2.2, 0.95],
            [2.3, 0.9],
            [1.2, 0.1],
            [0, -0.15],
          ],
          18,
          1
        )
      ),
      GOLD,
      [3.2, 6.6, 0],
      1,
      [0.35, 0, -0.5]
    );
    s.add(soft(1.6, 1.4, 2.6, 0.2), 0xd9d6cc, [-3.2, 3, 0]);
  });
  // The rope, and what it says about touching.
  const posts: At[] = [];
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * TURN;
    const at: At = [Math.cos(a) * 11.4, 0, Math.sin(a) * 11.4];
    posts.push(at);
    s.add(drum(0.22, 0.3, 3, 8), BRASS, [at[0], 1.5, at[2]]);
    s.add(ball(8, 6), BRASS, [at[0], 3.2, at[2]], 0.46);
  }
  posts.forEach((p, i) => {
    const n = posts[(i + 1) % posts.length];
    if (i === 8) return;
    s.add(
      limb(
        [
          [p[0], 2.8, p[2]],
          [(p[0] + n[0]) / 2, 1.7, (p[2] + n[2]) / 2],
          [n[0], 2.8, n[2]],
        ],
        0.2,
        7,
        6
      ),
      0xc32626
    );
  });
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TURN + 0.1;
    glow.add(
      ball(6, 4),
      0xffe9a8,
      [Math.cos(a) * 8.9, 1.5, Math.sin(a) * 8.9],
      0.24
    );
  }
});

const lonelyflag = fun((s) => {
  s.add(drum(0.2, 0.24, 14, 8), CHROME, [0, 7, 0]);
  s.add(ball(10, 7), GOLD, [0, 14.3, 0], 0.5);
  s.add(
    flat(
      [
        [0, 0],
        [7.6, 0],
        [6, 2.4],
        [7.6, 4.8],
        [0, 4.8],
      ],
      0.18,
      0.03
    ).rotateY(-Math.PI / 2),
    0xef4c8b,
    [0.2, 9, 0]
  );
});

/** Where the road stops: an arrow, pointing over the edge and down. */
const endsign = fun((s) => {
  s.add(drum(0.32, 0.38, 7, 8), 0x7c4a22, [0, 3.5, 0]);
  s.add(soft(0.7, 6, 6.6, 0.2), 0xffd23a, [0, 8.6, 0]);
  const arrow = flat(
    [
      [-0.8, 2.2],
      [0.8, 2.2],
      [0.8, -0.2],
      [2.2, -0.2],
      [0, -2.4],
      [-2.2, -0.2],
      [-0.8, -0.2],
    ],
    0.2,
    0.03
  );
  s.add(arrow, 0x12343b, [0.45, 8.6, 0]);
  s.add(arrow.clone(), 0x12343b, [-0.45, 8.6, 0]);
});

/** What lies about to be picked up, up here. */
const nibble = fun((s) => {
  s.add(
    flat(
      [
        [-1.3, -0.9],
        [1.3, -0.9],
        [1.3, 0.9],
        [-1.3, -0.3],
      ],
      1.7,
      0.12
    ).rotateY(-Math.PI / 2),
    CHEESE
  );
  for (const z of [-0.9, 0.9])
    s.add(crisp(drum(0.32, 0.32, 0.08, 9)), PIT, [0.5, -0.1, z], 1, [
      Math.PI / 2,
      0,
      0,
    ]);
});

function littleMoon(into: Extra["into"], ball: Thing): LandExtra {
  const map = moonSkin();
  const m = new MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 5,
    roughness: 1,
  });
  const g = new SphereGeometry(PLANET_R, 96, 64);
  const mesh = new Mesh(g, m);
  mesh.receiveShadow = true;
  into.add(mesh);
  return {
    update() {
      mesh.position.set(ball.x, ball.y, ball.z);
      if (ball.q) mesh.quaternion.fromArray(ball.q as unknown as number[]);
    },
    dispose() {
      map.dispose();
      m.dispose();
      g.dispose();
    },
  };
}

export const moonLook: LandLook = {
  sky: SKY,
  haze: 0,
  backdrop,
  ground: dust,
  deck: (k) => slab(k, Math.min(16, 5 + k.long * 0.14), 3.4),
  ramps: [0xf2571a, 0xfff3dc],
  gnome: mooner,
  stuff: { sleeper: "dull" },
  pearl: nibble,
  models: {
    mooner,
    rock: boulder(3),
    rock2: boulder(11),
    cheeseround,
    saucer,
    bay,
    warden,
    museum,
    lonelyflag,
    endsign,
    cheeseblock,
    cheesewedge,
    sleeper,
    lids,
    eyes,
    till,
    rail,
    queuesign,
  },
  extra({ into, world, font }) {
    // The little moon is a level's own: under her, whatever way she goes.
    const ball = world.movers.find((o) => o.size === PLANET_R);
    if (ball) return littleMoon(into, ball);
    if (world.arches.length === 0) return { update() {}, dispose() {} };
    // P, on the ground, in the one empty space.
    const at = bayAt(FREE_BAY);
    const map = painted(256, 256, (c) => {
      c.fillStyle = "#fff3dc";
      c.font = `230px ${font}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("P", 128, 142);
    });
    const m = new MeshStandardMaterial({ map, transparent: true });
    m.polygonOffset = true;
    m.polygonOffsetFactor = -4;
    const g = new PlaneGeometry(11, 11).rotateX(-Math.PI / 2);
    const p = new Mesh(g, m);
    p.position.set(at.x, world.ground(at.x, at.z) + 0.25, at.z);
    p.rotation.y = -PARKING.yaw;
    p.receiveShadow = true;
    into.add(p);
    return {
      update() {},
      dispose() {
        map.dispose();
        m.dispose();
        g.dispose();
      },
    };
  },
};
