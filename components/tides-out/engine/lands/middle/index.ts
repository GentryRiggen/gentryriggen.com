import {
  AdditiveBlending,
  BackSide,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  type Texture,
} from "three";
import { planetAt, PLANETS, ISLAND_R } from "@/lib/tides-out/lands/middle";
import type { Way } from "@/lib/tides-out/lands";
import { TURN } from "@/lib/tides-out/math";
import type { LandsGot } from "@/lib/tides-out/progress";
import type { Session } from "@/lib/tides-out/session";
import { chainLink } from "../../chain";
import type { SeaLook } from "../../look";
import { ball, crisp, drum, hoop, lathe, CHROME } from "../../models/kit";
import { fun, soft } from "../../toys/bits";
import { painted, withPlace } from "../gear";
import type { Backdrop, Extra, LandExtra, LandLook } from "../types";
import { boardWords, PlanetView } from "./planets";

/** The plug, afloat in the middle of space, and every world round it. */
const SKY: SeaLook = {
  zenith: 0x120a3a,
  horizon: 0x3b2a78,
  sun: 0xffe9c4,
  sunAt: [2.6, 0.72],
  sunPower: 3.6,
  sky: 0xb7a6ff,
  floor: 0x4a5fa8,
  skyPower: 1.15,
  haze: 0,
  clouds: 0,
  night: 0,
  sandLow: 0x8a7ad0,
  sandHigh: 0xd8ccff,
  stone: 0x4c4f78,
  stoneTop: 0x9b9cc2,
  life: 0x7d80a8,
  lifeTop: 0xb9b9e6,
  growth: 0,
  wet: 0,
  embers: 0,
  shallow: 0x3fd8c8,
  deep: 0x06506e,
  exposure: 1,
};

/** The colour of the lane that goes to each. */
const LANE: Readonly<Record<Way, number>> = {
  middle: 0xffffff,
  sea: 0x16b3aa,
  moon: 0xb9c0cc,
  match: 0x39b54a,
  kitchen: 0xe0352f,
  fair: 0x9b4dff,
  goat: 0x4aa8f0,
  arcade: 0xff3fa4,
};

/** Violet and teal cloud, and a great many stars. */
function backdrop(noise: Texture): Backdrop {
  const m = new ShaderMaterial({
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
  return step(few, r) * s * (0.6 + 0.4 * sin(uTime * 1.7 + r * 900.0));
}
float puffs(vec3 d, float s) {
  // From three sides, blended: no seam, and no pole.
  vec3 w = pow(abs(d), vec3(4.0));
  w /= w.x + w.y + w.z;
  return textureLod(uNoise, d.zy * s, 1.0).r * w.x + textureLod(uNoise, d.xz * s, 1.0).r * w.y + textureLod(uNoise, d.xy * s, 1.0).r * w.z;
}
void main() {
  vec3 d = normalize(vP);
  float a = puffs(d, 0.32);
  float b = puffs(d.yzx + 0.3 * a, 0.7);
  float cloud = smoothstep(0.34, 0.74, a * 0.6 + b * 0.4);
  vec3 c = mix(vec3(0.012, 0.01, 0.05), vec3(0.035, 0.02, 0.12), 0.5 + 0.5 * d.y);
  vec3 hue = mix(vec3(0.02, 0.3, 0.42), vec3(0.42, 0.08, 0.5), smoothstep(0.35, 0.65, b));
  hue = mix(hue, vec3(0.95, 0.38, 0.2), smoothstep(0.58, 0.8, a) * 0.55);
  c += hue * cloud * cloud * 0.62;
  c += vec3(0.9, 0.95, 1.0) * dots(d, 150.0, 0.992);
  c += vec3(1.0, 0.86, 0.66) * dots(d, 70.0, 0.994) * 1.4;
  c += vec3(0.6, 0.75, 1.0) * dots(d, 260.0, 0.988) * 0.5;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const dome = new Mesh(new SphereGeometry(2400, 32, 24), m);
  dome.renderOrder = -5;
  dome.frustumCulled = false;
  return {
    root: dome,
    update(t, eye) {
      m.uniforms.uTime.value = t;
      dome.position.copy(eye);
    },
    dispose() {
      dome.geometry.dispose();
      m.dispose();
    },
  };
}

const vec3 = (hex: number) => {
  const c = new Color(hex);
  return `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(", ")})`;
};
/** Painted rubber: a lane of its own to each planet, and rings round the
 *  middle; black down the side, with a band of chrome. */
const rubber = (noise: Texture) =>
  withPlace(
    new MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }),
    { uNoise: { value: noise } },
    "uniform sampler2D uNoise;",
    /* glsl */ `
  float r = length(vAt.xz);
  float a = atan(vAt.z, vAt.x);
  float grain = texture2D(uNoise, vAt.xz * 0.03).r * 0.6 + texture2D(uNoise, vAt.xz * 0.14).g * 0.4;
  vec3 c = mix(${vec3(0x1a2c4a)}, ${vec3(0x24406a)}, smoothstep(0.3, 0.7, grain));
  float px = fwidth(r) + 0.02;
  vec3 lanes[${PLANETS.length}];
  ${PLANETS.map((p, i) => `lanes[${i}] = ${vec3(LANE[p])};`).join("\n  ")}
  for (int i = 0; i < ${PLANETS.length}; i++) {
    float way = 3.14159265 + float(i) * ${(TURN / PLANETS.length).toFixed(6)};
    float along = cos(a - way) * r;
    float over = abs(sin(a - way) * r);
    if (along < 0.0) continue;
    float lane = smoothstep(8.6 + px, 8.6 - px, over) * step(26.0, along);
    float edge = lane * smoothstep(7.2 - px, 7.2 + px, over);
    // Chevrons, pointing out.
    float v = fract((along + over * 0.9) / 13.0);
    float arrow = smoothstep(0.0, 0.03, v) * smoothstep(0.36, 0.33, v) * step(over, 5.0);
    c = mix(c, lanes[i] * (0.86 + 0.2 * grain), lane);
    c = mix(c, ${vec3(0xfff3dc)}, max(edge, arrow * lane * 0.85));
  }
  float mid = smoothstep(27.0 + px, 27.0 - px, r);
  c = mix(c, ${vec3(0xf2571a)}, mid);
  c = mix(c, ${vec3(0xfff3dc)}, smoothstep(px, -px, abs(r - 25.0) - 1.4));
  c = mix(c, ${vec3(0xfff3dc)}, smoothstep(17.0 + px, 17.0 - px, r));
  c = mix(c, ${vec3(0xffb52e)}, smoothstep(px, -px, abs(r - ${(ISLAND_R - 2.4).toFixed(1)}) - 1.5));
  c *= 0.9 + 0.16 * grain;
  float under = step(vAt.y, -0.9);
  vec3 skin = mix(vec3(0.02, 0.022, 0.03), vec3(0.06, 0.065, 0.09), grain);
  skin = mix(skin, vec3(0.72, 0.78, 0.86), smoothstep(-8.6, -8.4, vAt.y) * smoothstep(-4.6, -4.8, vAt.y));
  diffuseColor.rgb = mix(c, skin, under);`
  );

/** The ring the chain is on. */
const ring = fun((s) => {
  s.add(
    crisp(
      lathe(
        [
          [0, 2.8],
          [4.2, 2.8],
          [6.4, 1.6],
          [7.2, 0],
        ],
        32,
        0.5
      )
    ),
    CHROME
  );
  s.add(hoop(6.4, 1.15, 36, 12), CHROME, [0, 9, 0]);
});
const lamp = fun((s, glow) => {
  s.add(crisp(drum(1.5, 1.1, 1.4, 14)), 0xf2571a, [0, 0.7, 0]);
  s.add(drum(0.42, 0.34, 14.5, 10), 0xfff3dc, [0, 8, 0]);
  s.add(soft(1.6, 0.5, 1.6, 0.15), 0xf2571a, [0, 15.2, 0]);
  glow.add(ball(14, 10), 0xffe2a6, [0, 16.8, 0], 1.5);
});

const [BOARD_W, BOARD_H] = [24.5, 6.6];
const BOARD_R = ISLAND_R - 28;
/** How far behind the car the picture is taken from, and a bit. */
const BEHIND = 34;

/** The planets, the chain up to who knows where, and a board on each jump. */
class MiddleView implements LandExtra {
  private readonly planets: PlanetView[];
  private readonly bin: { dispose(): void }[] = [];
  private readonly boards: {
    to: Way;
    root: Group;
    a: number;
    draw(lands: LandsGot): void;
  }[] = [];
  private zed = 0;

  constructor(private readonly o: Extra) {
    const { into, stock } = o;
    const keep = <T extends { dispose(): void }>(x: T): T => {
      this.bin.push(x);
      return x;
    };
    this.planets = PLANETS.map((to, i) => {
      const p = keep(new PlanetView(to, stock, planetAt(i), i));
      into.add(p.root);
      // A soft light round it.
      const halo = new Mesh(
        keep(new SphereGeometry(41, 32, 20)),
        keep(rim(LANE[to]))
      );
      halo.position.copy(p.root.position);
      into.add(halo);
      return p;
    });
    const link = keep(chainLink());
    const steel = keep(
      new MeshStandardMaterial({
        color: 0xc9d3e6,
        metalness: 0.35,
        roughness: 0.38,
      })
    );
    const chain = new Group();
    for (let i = 0; i < 26; i += 1) {
      const m = new Mesh(link, steel);
      m.position.set(0, 20 + i * 9.4, 0);
      m.rotation.set(0, (i % 2) * (Math.PI / 2), Math.PI / 2);
      m.scale.setScalar(CHAIN);
      chain.add(m);
    }
    into.add(chain);
    PLANETS.forEach((to, i) => this.board(to, planetAt(i).a, keep));
  }

  private board(
    to: Way,
    a: number,
    keep: <T extends { dispose(): void }>(x: T) => T
  ): void {
    const [W, H] = [980, 264];
    const map = keep(painted(W, H, () => {}));
    const c = (map.image as HTMLCanvasElement).getContext("2d")!;
    const group = new Group();
    const m = keep(new MeshBasicMaterial({ map }));
    for (const turn of [-1, 1]) {
      const face = new Mesh(keep(new PlaneGeometry(BOARD_W, BOARD_H)), m);
      face.rotation.y = (turn * Math.PI) / 2;
      face.position.x = turn * 0.42;
      group.add(face);
    }
    const frame = this.o.stock.get(
      "middle-board",
      fun((s) => s.add(soft(0.8, BOARD_H + 0.9, BOARD_W + 0.9, 0.3), 0x12343b))
    );
    group.add(new Mesh(frame.body, this.o.stock.satin));
    const r = BOARD_R;
    group.position.set(Math.cos(a) * r, 13.2, Math.sin(a) * r);
    group.rotation.y = -a;
    this.o.into.add(group);
    const { font } = this.o;
    this.boards.push({
      to,
      root: group,
      a,
      draw(lands) {
        const [name, more] = boardWords(to, lands);
        const isAsleep = more.startsWith("Zzz");
        c.fillStyle = isAsleep ? "#3a4468" : "#fff3dc";
        c.fillRect(0, 0, W, H);
        c.fillStyle = isAsleep ? "#cdd6f5" : "#12343b";
        c.textAlign = "center";
        c.textBaseline = "middle";
        let size = 118;
        do {
          size -= 4;
          c.font = `${size}px ${font}`;
        } while (c.measureText(name).width > W - 70 && size > 40);
        c.fillText(name, W / 2, 96);
        c.font = `64px ${font}`;
        c.fillStyle = isAsleep
          ? "#ffd23a"
          : `#${new Color(LANE[to]).multiplyScalar(0.42).getHexString()}`;
        c.fillText(more, W / 2, 200);
        map.needsUpdate = true;
      },
    });
  }

  setLands(lands: LandsGot): void {
    for (const p of this.planets) p.setLands(lands);
    for (const b of this.boards) b.draw(lands);
  }

  update(dt: number, t: number, { drive: d }: Session): void {
    // Never one between the car and whoever is watching it.
    const ex = d.x - Math.cos(d.yaw) * BEHIND;
    const ez = d.z - Math.sin(d.yaw) * BEHIND;
    for (const { root, a } of this.boards) {
      const [c, k] = [Math.cos(a), Math.sin(a)];
      const car = d.x * c + d.z * k - BOARD_R;
      const eye = ex * c + ez * k - BOARD_R;
      const u = car / (car - eye || 1);
      const side = -(d.x + (ex - d.x) * u) * k + (d.z + (ez - d.z) * u) * c;
      root.visible = car * eye > 0 || Math.abs(side) > BOARD_W * 0.7;
    }
    this.planets.forEach((p, i) => p.update(t, planetAt(i).y));
    this.zed -= dt;
    if (this.zed > 0) return;
    this.zed = 0.7;
    this.planets.forEach((p, i) => {
      if (p.isAwake || (i + Math.floor(t)) % 2) return;
      const at = planetAt(i);
      this.o.specks.add({
        kind: "star",
        x: at.x * 0.86,
        y: at.y + 36,
        z: at.z * 0.86,
        vy: 5,
        vx: 2,
        size: 7,
        life: 2.4,
        color: ZED,
      });
    });
  }
  dispose(): void {
    for (const x of this.bin) x.dispose();
  }
}
const ZED = new Color(0xbfd0ff);
const CHAIN = 5;

/** Bright at the edge of the ball, and nothing in the middle. */
const rim = (hex: number) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: BackSide,
    uniforms: { uHue: { value: new Color(hex) } },
    vertexShader: `varying vec3 vN2;
varying vec3 vE;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN2 = normalize(mat3(modelMatrix) * normal);
  vE = normalize(cameraPosition - w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `uniform vec3 uHue;
varying vec3 vN2;
varying vec3 vE;
void main() {
  float k = pow(clamp(-dot(vN2, vE) * 1.7, 0.0, 1.0), 2.2);
  gl_FragColor = vec4(uHue * k * 0.5, 1.0);
  #include <colorspace_fragment>
}`,
  });

export const middleLook: LandLook = {
  sky: SKY,
  haze: 0,
  backdrop,
  ground: rubber,
  deck: () =>
    crisp(
      lathe(
        [
          [0, 0],
          [ISLAND_R - 0.6, 0],
          [ISLAND_R + 0.6, -0.6],
          [ISLAND_R + 0.8, -3],
          [ISLAND_R - 4, -9],
          [ISLAND_R - 16, -20],
          [ISLAND_R - 20, -21],
          [0, -22],
        ].reverse() as [number, number][],
        96,
        0.5
      )
    ),
  ramps: [0xf2571a, 0xfff3dc],
  models: { ring, lamp },
  stuff: { ring: "shiny" },
  extra: (o) => new MiddleView(o),
};
