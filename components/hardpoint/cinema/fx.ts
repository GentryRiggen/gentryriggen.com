import * as THREE from "three";

/**
 * Fire, smoke, sparks and dust for a 3D scene (0.53.0): a few hundred
 * stamped dots in the scene itself, so a pilot can walk in front of a blast
 * and the fire glows like the paint does. Three draw calls, all told.
 */

type Kind = "fire" | "smoke" | "spark" | "dust";

interface Bit {
  kind: Kind;
  age: number;
  ttl: number;
  at: THREE.Vector3;
  v: THREE.Vector3;
  r: number;
  grow: number;
  alpha: number;
  /** How far round it is, 0 to 1. */
  turn: number;
}

export interface Burst {
  fire?: number;
  smoke?: number;
  spark?: number;
  dust?: number;
  /** How big: 1 is a Walker going up. */
  size?: number;
  /** Where it is thrown, on top of outwards. */
  push?: readonly [number, number, number];
  /** Out along the ground rather than in a ball. */
  isFlat?: boolean;
}

const GRAVITY = 20;
const WHITE = new THREE.Color(2.1, 2.1, 2.1);
/** Enough for the biggest bang, and kind to an old iPad. */
const MAX_BITS = 420;

export function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const TILE = 128;

/** Cloudy noise, 0 to 1: three sizes of lump. */
function cloud(x: number, y: number): number {
  const spot = (i: number, j: number) => {
    const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  let sum = 0;
  for (const [size, share] of [
    [34, 0.55],
    [16, 0.3],
    [7, 0.15],
  ]) {
    const [i, j] = [Math.floor(x / size), Math.floor(y / size)];
    const [u, v] = [x / size - i, y / size - j].map((n) => n * n * (3 - 2 * n));
    const top = spot(i, j) + (spot(i + 1, j) - spot(i, j)) * u;
    const low = spot(i, j + 1) + (spot(i + 1, j + 1) - spot(i, j + 1)) * u;
    sum += (top + (low - top) * v) * share;
  }
  return sum;
}

/** Thin edge to thick middle, as [red, green, blue, how solid]. */
const BILLOWS = [
  [
    [255, 96, 14, 0],
    [255, 140, 32, 0.5],
    [255, 226, 160, 0.95],
  ],
  [
    [150, 18, 6, 0],
    [205, 46, 12, 0.4],
    [255, 112, 26, 0.8],
  ],
  [
    [255, 255, 255, 0],
    [255, 255, 255, 0.45],
    [255, 255, 255, 0.75],
  ],
] as const;

/** A puff with a ragged, rolling edge, into stamp `n`. */
function billow(picture: ImageData, n: number): void {
  for (let y = 0; y < TILE; y++)
    for (let x = 0; x < TILE; x++) {
      const far = Math.hypot(x - 63.5, y - 63.5) / 62;
      const lumps = cloud(x + n * 211, y + n * 97) - 0.5;
      const thick = Math.min(1, Math.max(0, (1 - far) * 1.15 + lumps * 0.95));
      const solid = thick * Math.min(1, Math.max(0, (1 - far) * 5));
      const [a, b] =
        solid < 0.5
          ? [BILLOWS[n][0], BILLOWS[n][1]]
          : [BILLOWS[n][1], BILLOWS[n][2]];
      const mix = solid < 0.5 ? solid * 2 : solid * 2 - 1;
      const at = (y * picture.width + n * TILE + x) * 4;
      for (let k = 0; k < 4; k++)
        picture.data[at + k] =
          (a[k] + (b[k] - a[k]) * mix) * (k === 3 ? 255 : 1);
    }
}

/** Four stamps side by side: hot fire, cooling fire, smoke, chalk grains. */
function stamps(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = TILE * 4;
  c.height = TILE;
  const g = c.getContext("2d");
  if (g) {
    const picture = g.createImageData(TILE * 3, TILE);
    for (let n = 0; n < 3; n++) billow(picture, n);
    g.putImageData(picture, 0, 0);
    const fill = g.createRadialGradient(
      TILE * 3 + 64,
      64,
      0,
      TILE * 3 + 64,
      64,
      62
    );
    fill.addColorStop(0, "rgba(255,255,255,.28)");
    fill.addColorStop(0.4, "rgba(255,255,255,.14)");
    fill.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = fill;
    g.fillRect(TILE * 3, 0, TILE, TILE);
    const roll = seeded(7);
    g.fillStyle = "#fff";
    for (let i = 0; i < 900; i++) {
      const a = roll() * 6.283;
      const r = roll() ** 0.8 * 58;
      g.globalAlpha = (1 - r / 60) * 0.7;
      g.fillRect(
        TILE * 3 + 64 + Math.cos(a) * r,
        64 + Math.sin(a) * r,
        1.7,
        1.7
      );
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

/** Dots that face the camera, `size` across in the scene's own units. */
function makeDots(map: THREE.Texture, isLight: boolean) {
  const geometry = new THREE.BufferGeometry();
  const place = new THREE.BufferAttribute(new Float32Array(MAX_BITS * 3), 3);
  const look = new THREE.BufferAttribute(new Float32Array(MAX_BITS * 3), 3);
  const tint = new THREE.BufferAttribute(new Float32Array(MAX_BITS * 3), 3);
  for (const k of [place, look, tint]) k.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("position", place);
  geometry.setAttribute("look", look);
  geometry.setAttribute("tint", tint);
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, focal: { value: 1 } },
    vertexShader: `
      attribute vec3 look, tint; varying vec3 vLook, vTint; uniform float focal;
      void main(){
        vLook = look; vTint = tint;
        vec4 at = modelViewMatrix * vec4(position, 1.);
        // A little nearer, so it isn't cut off where it meets the floor.
        gl_PointSize = look.x * focal / max(1., -at.z);
        at.z += look.x * .7;
        gl_Position = projectionMatrix * at;
      }`,
    // What it adds to the alpha is how much it glows.
    fragmentShader: `
      varying vec3 vLook, vTint; uniform sampler2D map;
      void main(){
        // Which stamp, and how far round it is turned.
        float turn = fract(vLook.z) * 6.283; vec2 q = gl_PointCoord - .5;
        q = vec2(q.x * cos(turn) - q.y * sin(turn), q.x * sin(turn) + q.y * cos(turn));
        if (dot(q, q) > .245) discard;
        vec4 k = texture2D(map, vec2((floor(vLook.z) + q.x + .5) * .25, q.y + .5));
        float a = k.a * vLook.y;
        gl_FragColor = ${isLight ? "vec4(k.rgb * vTint * a, a * .12)" : "vec4(vTint, a)"};
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: isLight ? THREE.OneFactor : THREE.SrcAlphaFactor,
    blendDst: isLight ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: isLight ? THREE.OneFactor : THREE.ZeroFactor,
    blendDstAlpha: isLight ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = isLight ? 3 : 2;
  return { points, geometry, material, place, look, tint };
}

export interface Fx {
  burst: (at: THREE.Vector3, burst: Burst) => void;
  /** A hard white flash over everything. */
  flash: (strength?: number) => void;
  /** A ring of light going out from a point. */
  ring: (at: THREE.Vector3, size?: number) => void;
  step: (dt: number) => void;
  /** Puts everything where it is now. `focal`: pixels a unit, a unit away. */
  show: (focal: number) => void;
  /** What is laid over the finished picture. */
  overlay: (
    g: CanvasRenderingContext2D,
    w: number,
    h: number,
    /** A burst of light from the middle, for a picture without an edge. */
    isRound?: boolean
  ) => void;
  dispose: () => void;
}

export function makeFx(scene: THREE.Scene, neon: string, deep: string): Fx {
  const roll = seeded(4242);
  const bits: Bit[] = [];
  const rings: { mesh: THREE.Mesh; size: number; age: number }[] = [];
  let white = 0;
  const map = stamps();
  const smoke = makeDots(map, false);
  const light = makeDots(map, true);
  const dustTint = new THREE.Color(deep);
  const sparkTint = new THREE.Color(neon);
  const hotTint = new THREE.Color("#fff3c4");
  const smokeTint = new THREE.Color("#0d0a14");
  const streaks = new THREE.BufferGeometry();
  const ends = new THREE.BufferAttribute(new Float32Array(MAX_BITS * 6), 3);
  const shine = new THREE.BufferAttribute(new Float32Array(MAX_BITS * 6), 3);
  for (const k of [ends, shine]) k.setUsage(THREE.DynamicDrawUsage);
  streaks.setAttribute("position", ends);
  streaks.setAttribute("color", shine);
  const streakPaint = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lines = new THREE.LineSegments(streaks, streakPaint);
  lines.frustumCulled = false;
  lines.renderOrder = 4;
  const hoop = new THREE.RingGeometry(0.955, 1, 72).rotateX(-Math.PI / 2);
  scene.add(smoke.points, light.points, lines);
  const p = new THREE.Vector3();

  const add = (kind: Kind, at: THREE.Vector3, size: number, b: Burst) => {
    const a = roll() * Math.PI * 2;
    const up = b.isFlat ? roll() * 0.18 : roll() * 2 - 1;
    const flat = Math.sqrt(1 - up * up);
    const speed = (0.25 + roll() * 0.75) * 11 * size;
    const [px, py, pz] = b.push ?? [0, 0, 0];
    const isSpark = kind === "spark";
    const k = { fire: 0.6, smoke: 0.45, spark: 1.7, dust: 1 }[kind];
    if (bits.length >= MAX_BITS) bits.shift();
    bits.push({
      kind,
      age: 0,
      ttl: isSpark
        ? 0.4 + roll() * 0.8
        : kind === "fire"
          ? 0.4 + roll() * 0.8
          : 0.9 + roll() * 1.1,
      at: at
        .clone()
        .add(
          p
            .set(
              Math.cos(a) * flat,
              b.isFlat ? 0.1 : up * 0.7,
              Math.sin(a) * flat
            )
            .multiplyScalar(0.8 * size)
        ),
      v: new THREE.Vector3(
        Math.cos(a) * flat * speed * k + px,
        up * speed * k + (isSpark ? 4 * size : 0) + py,
        Math.sin(a) * flat * speed * k + pz
      ),
      r: isSpark ? 0.03 + roll() * 0.04 : (0.9 + roll() * 1.5) * size,
      grow: kind === "fire" ? 1.1 : 1.9,
      alpha: kind === "dust" ? 0.3 : 0.9,
      turn: (bits.length * 0.618) % 1,
    });
  };

  return {
    burst(at, b) {
      const size = b.size ?? 1;
      for (const kind of ["smoke", "dust", "fire", "spark"] as const)
        for (let i = 0; i < (b[kind] ?? 0); i++) add(kind, at, size, b);
    },
    flash(strength = 1) {
      white = Math.max(white, strength);
    },
    ring(at, size = 1) {
      const mesh = new THREE.Mesh(
        hoop,
        new THREE.MeshBasicMaterial({
          color: neon,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        })
      );
      mesh.position.copy(at);
      mesh.rotation.z = 0.1;
      mesh.scale.setScalar(0.01);
      scene.add(mesh);
      rings.push({ mesh, size, age: 0 });
    },
    step(dt) {
      white = Math.max(0, white - dt * 3.4);
      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.age += dt;
        const n = Math.min(1, ring.age / 0.7);
        ring.mesh.scale.setScalar((1 - (1 - n) ** 3) * 12 * ring.size + 0.01);
        const paint = ring.mesh.material as THREE.MeshBasicMaterial;
        paint.opacity = 1 - n;
        if (n < 1) continue;
        paint.dispose();
        scene.remove(ring.mesh);
        rings.splice(i, 1);
      }
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.age += dt;
        if (b.age > b.ttl) {
          bits.splice(i, 1);
          continue;
        }
        if (b.kind === "spark") {
          b.v.y -= GRAVITY * dt;
          if (b.at.y < 0.1 && b.v.y < 0) {
            b.v.y *= -0.4;
            b.v.x *= 0.6;
            b.v.z *= 0.6;
          }
        } else {
          b.v.multiplyScalar(Math.exp(-dt * 2.8));
          if (b.kind !== "dust") b.v.y += 2.4 * dt;
        }
        b.at.addScaledVector(b.v, dt);
        if (b.at.y < 0.05) b.at.y = 0.05;
      }
    },
    show(focal) {
      const counts = { smoke: 0, light: 0, lines: 0 };
      for (const b of bits) {
        const n = b.age / b.ttl;
        if (b.kind === "spark") {
          const i = counts.lines++;
          const tint = n < 0.4 ? hotTint : sparkTint;
          const bright = 2.2 * (1 - n);
          ends.setXYZ(i * 2, b.at.x, b.at.y, b.at.z);
          p.copy(b.at).addScaledVector(b.v, -0.04);
          ends.setXYZ(i * 2 + 1, p.x, p.y, p.z);
          shine.setXYZ(
            i * 2,
            tint.r * bright,
            tint.g * bright,
            tint.b * bright
          );
          shine.setXYZ(i * 2 + 1, 0, 0, 0);
          continue;
        }
        const isSmoke = b.kind === "smoke";
        const dots = isSmoke ? smoke : light;
        const i = isSmoke ? counts.smoke++ : counts.light++;
        const fade =
          b.kind === "fire"
            ? Math.min(1, n * 9) * (1 - n)
            : Math.sin(Math.PI * Math.sqrt(n));
        dots.place.setXYZ(i, b.at.x, b.at.y, b.at.z);
        dots.look.setXYZ(
          i,
          b.r * 2 * (0.5 + n * b.grow),
          b.alpha * fade,
          (isSmoke ? 2 : b.kind === "dust" ? 3 : n < 0.35 ? 0 : 1) +
            ((b.turn + b.age * 0.06) % 0.99)
        );
        const tint = isSmoke ? smokeTint : b.kind === "dust" ? dustTint : WHITE;
        dots.tint.setXYZ(i, tint.r, tint.g, tint.b);
      }
      for (const [dots, count] of [
        [smoke, counts.smoke],
        [light, counts.light],
      ] as const) {
        dots.geometry.setDrawRange(0, count);
        dots.material.uniforms.focal.value = focal;
        for (const k of [dots.place, dots.look, dots.tint])
          k.needsUpdate = true;
      }
      streaks.setDrawRange(0, counts.lines * 2);
      ends.needsUpdate = shine.needsUpdate = true;
    },
    overlay(g, w, h, isRound = false) {
      if (white <= 0) return;
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = Math.min(1, white);
      g.fillStyle = "#fff";
      if (isRound) {
        const far = Math.min(w, h) / 2;
        const round = g.createRadialGradient(
          w / 2,
          h / 2,
          0,
          w / 2,
          h / 2,
          far
        );
        round.addColorStop(0, "#fff");
        round.addColorStop(0.45, "rgba(255,255,255,.45)");
        round.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = round;
      }
      g.fillRect(0, 0, w, h);
      g.globalAlpha = 1;
    },
    dispose() {
      for (const k of [smoke, light]) {
        k.geometry.dispose();
        k.material.dispose();
      }
      for (const k of [map, streaks, streakPaint, hoop]) k.dispose();
      for (const ring of rings)
        (ring.mesh.material as THREE.MeshBasicMaterial).dispose();
    },
  };
}
