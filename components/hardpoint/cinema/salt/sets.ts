import * as THREE from "three";
import { buildFigure } from "../../hangar/models/people.js";
import { buildRival } from "../../hangar/models/rivals.js";
import { buildWho } from "../../hangar/models/walkers.js";
import { rigWalker, strike } from "../../hangar/models/rig.js";
import { EASY, type Pose } from "../../matchup/wakePoses";
import {
  bake,
  dice,
  dotTexture,
  fieldTexture,
  instance,
  keelTexture,
  reskin,
  saltTexture,
  type Skin,
} from "./kit";

/**
 * The places the salt film (0.69.0) plays in: the plain (at dusk under the
 * storm, and the washed morning after, with the hole), the shaft, and the
 * cavern. Each is a group the film shows or hides; whatever moves in it
 * is a uniform, so a frame costs nothing but the draw.
 */

/** Where the hole opens: the vent the farmer mowed round. */
export const VENT = new THREE.Vector3(14, 0, -10);
/** The farmhouse, across the field. */
const HOUSE = new THREE.Vector3(70, 0, -95);

export interface Clock {
  time: { value: number };
}

/* ---------- The sky ---------- */

export interface SkyLook {
  top: string;
  horizon: string;
  /** The low light under the cloud: dusk gold, morning white. */
  sun: string;
  sunAt: readonly [number, number, number];
  /** How much of the sky is cloud, 0 to 1. */
  cloud: number;
  cloudDark: string;
  cloudLit: string;
}

export const DUSK: SkyLook = {
  top: "#24344a",
  horizon: "#f2b46a",
  sun: "#ffc27a",
  sunAt: [-0.12, 0.035, -0.99],
  cloud: 0.66,
  cloudDark: "#2a3342",
  cloudLit: "#f0a868",
};

export const MORNING: SkyLook = {
  top: "#3f7fc4",
  horizon: "#d6e6ef",
  sun: "#fff4e0",
  sunAt: [0.5, 0.32, -0.8],
  cloud: 0.32,
  cloudDark: "#b7c4d1",
  cloudLit: "#ffffff",
};

const NOISE = `
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.03+17.1; a*=.5; } return s; }`;

export interface Sky {
  mesh: THREE.Mesh;
  set: (look: SkyLook) => void;
  /** Lightning: 0 to 1. */
  flash: { value: number };
}

/** A dome: a gradient, a sun, and clouds that roll. One draw. */
function makeSky(clock: Clock): Sky {
  const u = {
    uTop: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uSun: { value: new THREE.Color() },
    uSunAt: { value: new THREE.Vector3() },
    uCloud: { value: 0 },
    uCloudDark: { value: new THREE.Color() },
    uCloudLit: { value: new THREE.Color() },
    uFlash: { value: 0 },
    uTime: clock.time,
  };
  const material = new THREE.ShaderMaterial({
    uniforms: u,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position);
      vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = p.xyww; }`,
    fragmentShader: `${NOISE}
      uniform vec3 uTop, uHorizon, uSun, uSunAt, uCloudDark, uCloudLit; uniform float uCloud, uFlash, uTime;
      varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float up = clamp(d.y, -.2, 1.);
        vec3 col = mix(uHorizon, uTop, pow(smoothstep(-.02, .7, up), .55));
        float toSun = max(dot(d, normalize(uSunAt)), 0.);
        col += uSun * (pow(toSun, 8.) * .55 + pow(toSun, 300.) * 2.5) * (1. - uCloud * .5);
        // Clouds on a flat ceiling, rolling towards you; lit from below near the sun.
        vec2 p = d.xz / max(d.y + .1, .05) * .42 + vec2(uTime * .01, uTime * .018);
        float c = fbm(p * 1.3 + fbm(p * .7) * .8);
        float cover = smoothstep(1. - uCloud, 1. - uCloud + .28, c) * smoothstep(.03, .2, d.y);
        float thick = smoothstep(.45, .85, c);
        float low = 1. - smoothstep(.0, .3, d.y);
        float lit = clamp(pow(toSun, 6.) * 1.6 + low * .18, 0., 1.) * (1. - thick * .55);
        vec3 cloud = mix(uCloudDark, uCloudLit, lit);
        col = mix(col, cloud, cover * .95);
        col += vec3(.78, .84, 1.) * uFlash * (.35 + .65 * cover);
        // Below the horizon: the far haze.
        col = mix(col, uHorizon * .82, 1. - smoothstep(-.12, .0, d.y));
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 40, 20), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return {
    mesh,
    flash: u.uFlash,
    set(look) {
      u.uTop.value.set(look.top);
      u.uHorizon.value.set(look.horizon);
      u.uSun.value.set(look.sun);
      u.uSunAt.value.set(...look.sunAt);
      u.uCloud.value = look.cloud;
      u.uCloudDark.value.set(look.cloudDark);
      u.uCloudLit.value.set(look.cloudLit);
    },
  };
}

/* ---------- The plain ---------- */

export interface Plain {
  group: THREE.Group;
  sky: Sky;
  /** 0 the field as it was, 1 fallen into the workings. */
  fall: { value: number };
  /** The rain, 0 to 1. */
  rain: { value: number };
  /** The wind in the wheat. */
  wind: { value: number };
  sun: THREE.DirectionalLight;
  fill: THREE.HemisphereLight;
  bolt: THREE.Mesh;
  /** The farmhouse's lit window. */
  window: THREE.MeshBasicMaterial;
  vent: THREE.Group;
}

/** How deep the ground falls round the vent (0 to 1, of the hole's depth). */
const HOLE_GLSL = `
uniform float uFall; uniform vec3 uVent;
float holeEdge(float a){ return 15. + sin(a*3.+.7)*2.2 + sin(a*7.+2.1)*1.1 + sin(a*13.)*.5; }
float holeDepth(vec2 p){ vec2 d = p - uVent.xz; float r = length(d); float R = holeEdge(atan(d.y, d.x));
  float wall = 1. - smoothstep(R - 1.8, R + 1.2, r);
  float slump = 1. - smoothstep(R - 7., R - 1.8, r);
  return wall * (.18 + .82 * slump); }`;

function makeGround(clock: Clock, fall: { value: number }) {
  const map = fieldTexture();
  // The plain, with a square left open where the near ground can fall in.
  const size = 140;
  const outline = new THREE.Shape();
  outline.moveTo(-1500, -1500);
  outline.lineTo(1500, -1500);
  outline.lineTo(1500, 1500);
  outline.lineTo(-1500, 1500);
  const gap = new THREE.Path();
  const [gx, gz] = [VENT.x, -VENT.z];
  const half = size / 2 - 0.5;
  gap.moveTo(gx - half, gz - half);
  gap.lineTo(gx - half, gz + half);
  gap.lineTo(gx + half, gz + half);
  gap.lineTo(gx + half, gz - half);
  outline.holes.push(gap);
  const far = new THREE.Mesh(
    new THREE.ShapeGeometry(outline),
    new THREE.MeshStandardMaterial({
      color: "#cdbf7c",
      map,
      roughness: 0.92,
    })
  );
  far.material.map = map.clone();
  far.material.map.repeat.set(1 / 21, 1 / 21);
  far.material.map.needsUpdate = true;
  far.rotation.x = -Math.PI / 2;
  far.position.y = -0.02;
  far.receiveShadow = true;
  // Near the vent: a finer ground that can fall in.
  const geo = new THREE.PlaneGeometry(size, size, 140, 140);
  geo.rotateX(-Math.PI / 2);
  geo.translate(VENT.x, 0, VENT.z);
  const near = new THREE.MeshStandardMaterial({
    color: "#cdbf7c",
    map: map.clone(),
    roughness: 0.9,
  });
  near.map!.repeat.set(size / 21, size / 21);
  near.map!.needsUpdate = true;
  near.onBeforeCompile = (s) => {
    s.uniforms.uFall = fall;
    s.uniforms.uVent = { value: VENT };
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\n${HOLE_GLSL}\nvarying float vDeep; varying float vEdge;`
      )
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        {
          // The fallen ground's slope, so its walls catch the light.
          vec2 p0 = (modelMatrix * vec4(position, 1.)).xz;
          float e = .6, k = 46. * uFall;
          float dx = (holeDepth(p0 + vec2(e, 0.)) - holeDepth(p0 - vec2(e, 0.))) * k / (2. * e);
          float dz = (holeDepth(p0 + vec2(0., e)) - holeDepth(p0 - vec2(0., e))) * k / (2. * e);
          objectNormal = normalize(vec3(dx, 1., dz));
        }`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec2 at = (modelMatrix * vec4(position, 1.)).xz;
        float deep = holeDepth(at) * uFall;
        transformed.y -= deep * 46.;
        vDeep = deep;
        vEdge = smoothstep(.0, .2, deep) * (1. - smoothstep(.2, .6, deep));`
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying float vDeep; varying float vEdge;"
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        // Torn soil at the lip, then rock, then the salt shining far down.
        vec3 soil = vec3(.30, .23, .16), salt = vec3(.92, .9, .86);
        diffuseColor.rgb = mix(diffuseColor.rgb, soil, smoothstep(.005, .05, vDeep));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .38, .33), smoothstep(.25, .45, vDeep));
        diffuseColor.rgb = mix(diffuseColor.rgb, salt, smoothstep(.55, .9, vDeep));`
      )
      .replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
        // Deep down the daylight doesn't reach, but the salt glows back.
        gl_FragColor.rgb *= mix(1., .05, smoothstep(.04, .5, vDeep));
        gl_FragColor.rgb += vec3(.5, .49, .46) * smoothstep(.92, 1., vDeep) * .12;`
      );
  };
  near.customProgramCacheKey = () => "salt-ground";
  const mesh = new THREE.Mesh(geo, near);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  void clock;
  return [far, mesh];
}

/** Wheat: one blade, thousands of times, swaying. One draw. */
function makeWheat(
  clock: Clock,
  wind: { value: number },
  fall: { value: number }
): THREE.InstancedMesh {
  const H = 1.5;
  const blade = new THREE.PlaneGeometry(0.07, H, 1, 4);
  blade.translate(0, H / 2, 0);
  // A head of grain at the top: wider, gold.
  const pos = blade.attributes.position;
  const colours: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / H;
    pos.setX(i, pos.getX(i) * (y > 0.7 ? 1.9 : 1 - y * 0.4));
    const c = new THREE.Color("#5f7a2e").lerp(
      new THREE.Color("#e2bd5a"),
      Math.min(1, y * 1.3)
    );
    colours.push(c.r, c.g, c.b);
  }
  blade.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  blade.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.75,
  });
  material.onBeforeCompile = (s) => {
    s.uniforms.uTime = clock.time;
    s.uniforms.uWind = wind;
    s.uniforms.uFall = fall;
    s.uniforms.uVent = { value: VENT };
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\n${HOLE_GLSL}\nuniform float uTime, uWind;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 root = instanceMatrix * vec4(0., 0., 0., 1.);
        float h = position.y / ${H.toFixed(1)};
        float gust = sin(uTime * 1.3 + root.x * .09 + root.z * .05) * .5 + .5;
        float sway = (sin(uTime * 2.1 + root.x * .7 + root.z * .4) * .35 + gust) * uWind;
        transformed.x += sway * h * h * .9;
        transformed.z += sway * h * h * .35;
        // Over the hole: gone with the ground.
        float deep = holeDepth(root.xz) * uFall;
        transformed *= 1. - step(.08, deep);`
      );
  };
  material.customProgramCacheKey = () => "salt-wheat";
  const rnd = dice(41);
  const places: THREE.Matrix4[] = [];
  const at = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const add = (x: number, z: number) => {
    at.set(x, 0, z);
    q.setFromEuler(
      new THREE.Euler((rnd() - 0.5) * 0.25, rnd() * 6.28, (rnd() - 0.5) * 0.25)
    );
    const k = 0.75 + rnd() * 0.5;
    s.set(1, k, 1);
    places.push(new THREE.Matrix4().compose(at, q, s));
  };
  // Thick near where the camera goes, thinner further out.
  for (let i = 0; i < 15000; i++) {
    const r = 3 + Math.pow(rnd(), 1.6) * 60;
    const a = rnd() * Math.PI * 2;
    const x = Math.cos(a) * r * 1.2 + 6;
    const z = Math.sin(a) * r - 12;
    // The farmer mowed round the vent.
    if (Math.hypot(x - VENT.x, z - VENT.z) < 3.2) continue;
    add(x, z);
  }
  const many = new THREE.InstancedMesh(blade, material, places.length);
  places.forEach((m, i) => many.setMatrixAt(i, m));
  many.frustumCulled = false;
  many.receiveShadow = true;
  return many;
}

/** Rain, falling through a box that follows the camera. One draw. */
function makeRain(clock: Clock, rain: { value: number }): THREE.LineSegments {
  const n = 2200;
  const rnd = dice(7);
  const pos = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const x = (rnd() - 0.5) * 60;
    const y = rnd() * 30;
    const z = (rnd() - 0.5) * 60;
    pos.set([x, y, z, x - 0.12, y + 0.9, z + 0.05], i * 6);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: clock.time, uRain: rain },
    vertexShader: `uniform float uTime; varying float vA;
      void main(){ vec3 p = position; p.y = mod(p.y - uTime * 26., 30.) - 4.;
        vec4 w = modelMatrix * vec4(p, 1.); vA = 1. - smoothstep(14., 30., length((viewMatrix * w).xyz));
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uRain; varying float vA;
      void main(){ gl_FragColor = vec4(vec3(.78, .82, .88), .32 * uRain * vA); }`,
  });
  const lines = new THREE.LineSegments(geo, material);
  lines.frustumCulled = false;
  return lines;
}

/** The farmhouse, a barn and a wind pump across the field. */
function makeFarm(): { group: THREE.Group; window: THREE.MeshBasicMaterial } {
  const g = new THREE.Group();
  const wall = new THREE.MeshStandardMaterial({
    color: "#e9e4d8",
    roughness: 0.8,
  });
  const roof = new THREE.MeshStandardMaterial({
    color: "#3b4148",
    roughness: 0.6,
    metalness: 0.3,
  });
  const window = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#ffc985").multiplyScalar(1.6),
    toneMapped: false,
  });
  const box = (
    w: number,
    h: number,
    d: number,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
    ry = 0
  ) => {
    const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    k.position.set(x, y, z);
    k.rotation.y = ry;
    k.castShadow = k.receiveShadow = true;
    g.add(k);
    return k;
  };
  const gable = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    ry = 0
  ) => {
    const shape = new THREE.Shape([
      new THREE.Vector2(-w / 2 - 0.4, 0),
      new THREE.Vector2(w / 2 + 0.4, 0),
      new THREE.Vector2(0, h),
    ]);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: d + 0.8,
      bevelEnabled: false,
    });
    geo.translate(0, 0, -(d + 0.8) / 2);
    const k = new THREE.Mesh(geo, roof);
    k.position.set(x, y, z);
    k.rotation.y = ry;
    k.castShadow = true;
    g.add(k);
  };
  box(9, 4.6, 6, wall, 0, 2.3, 0);
  gable(9, 3.4, 6, 0, 4.6, 0);
  const lit = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), window);
  lit.position.set(-2, 2.6, 3.02);
  g.add(lit);
  box(8, 6, 13, wall, 14, 3, -3, 0.2);
  gable(8, 4, 13, 14, 6, -3, 0.2);
  // The wind pump: a tall thin tower and its wheel.
  const steel = new THREE.MeshStandardMaterial({
    color: "#c9ccd0",
    metalness: 0.8,
    roughness: 0.35,
  });
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 15, 5),
      steel
    );
    leg.position.set(-9 + x * 0.55, 7.5, 5 + z * 0.55);
    leg.rotation.set(z * -0.045, 0, x * 0.045);
    g.add(leg);
  }
  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 1.6, 0.12, 18),
    steel
  );
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(-9, 15.2, 5.4);
  g.add(wheel);
  g.position.copy(HOUSE);
  g.rotation.y = 0.5;
  return { group: g, window };
}

/** The vent: a pale pipe and its cap, in a mown ring. */
function makeVent(): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({
    color: "#d8dadc",
    metalness: 0.6,
    roughness: 0.35,
  });
  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 1.6, 12),
    steel
  );
  pipe.position.y = 0.8;
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.3, 0.26, 14),
    steel
  );
  cap.position.y = 1.7;
  const mown = new THREE.Mesh(
    new THREE.CircleGeometry(3.2, 32),
    new THREE.MeshStandardMaterial({ color: "#7d8f3f", roughness: 0.95 })
  );
  mown.rotation.x = -Math.PI / 2;
  mown.position.y = 0.02;
  for (const k of [pipe, cap]) k.castShadow = true;
  mown.receiveShadow = true;
  g.add(pipe, cap, mown);
  g.position.copy(VENT);
  return g;
}

/** The fence that ran along the field, its last posts hanging in the hole. */
function makeFence(fall: { value: number }): THREE.InstancedMesh {
  const post = new THREE.BoxGeometry(0.16, 1.5, 0.16);
  post.translate(0, 0.75, 0);
  const material = new THREE.MeshStandardMaterial({
    color: "#b9b1a2",
    roughness: 0.9,
  });
  material.onBeforeCompile = (s) => {
    s.uniforms.uFall = fall;
    s.uniforms.uVent = { value: VENT };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${HOLE_GLSL}`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vec4 root = instanceMatrix * vec4(0., 0., 0., 1.);
        float deep = holeDepth(root.xz) * uFall;
        transformed.y -= deep * 46.;
        transformed.x += step(.05, deep) * position.y * .6;`
      );
  };
  material.customProgramCacheKey = () => "salt-fence";
  const places: THREE.Matrix4[] = [];
  for (let i = 0; i < 26; i++) {
    const x = VENT.x - 38 + i * 3;
    places.push(
      new THREE.Matrix4().makeTranslation(x, 0, VENT.z - 6 + Math.sin(i) * 0.2)
    );
  }
  const many = new THREE.InstancedMesh(post, material, places.length);
  places.forEach((m, i) => many.setMatrixAt(i, m));
  many.castShadow = true;
  many.frustumCulled = false;
  return many;
}

/** The dead: Walkers standing where they stopped, far out on the plain. */
function makeDead(): THREE.Group {
  const g = new THREE.Group();
  const stand = (
    id: string,
    at: [number, number, number, number, number][]
  ) => {
    const model = buildRival(id, null);
    reskin(model, { dust: 0.35 });
    const baked = bake(model);
    g.add(
      instance(
        baked,
        at.map(([x, z, yaw, lean, size]) =>
          new THREE.Matrix4().compose(
            new THREE.Vector3(x, 0, z),
            new THREE.Quaternion().setFromEuler(
              new THREE.Euler(lean, yaw, lean * 0.6)
            ),
            new THREE.Vector3(size, size, size)
          )
        )
      )
    );
  };
  stand("rook", [
    [-14, -95, 0.5, 0.05, 1],
    [52, -330, -0.6, -0.07, 1.05],
    [-160, -420, 0.3, 0.03, 1],
  ]);
  stand("harrow", [
    [26, -175, 2.6, 0.02, 1],
    [-58, -260, 0.9, 0.09, 1],
    [150, -380, 1.9, -0.04, 1],
  ]);
  return g;
}

/** Lightning: a jagged bolt on the horizon, there only for a flash. */
function makeBolt(): THREE.Mesh {
  const rnd = dice(13);
  const pts: THREE.Vector3[] = [];
  let x = 0;
  for (let y = 260; y > 0; y -= 14) {
    pts.push(new THREE.Vector3(x, y, 0));
    x += (rnd() - 0.5) * 22;
  }
  const geo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.1),
    60,
    1.1,
    4
  );
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#e8f0ff").multiplyScalar(3),
      toneMapped: false,
      fog: false,
      transparent: true,
    })
  );
  mesh.position.set(-260, 0, -900);
  mesh.visible = false;
  return mesh;
}

export function makePlain(clock: Clock): Plain {
  const group = new THREE.Group();
  const fall = { value: 0 };
  const rain = { value: 0 };
  const wind = { value: 0.6 };
  const sky = makeSky(clock);
  const farm = makeFarm();
  const vent = makeVent();
  group.add(
    sky.mesh,
    ...makeGround(clock, fall),
    makeWheat(clock, wind, fall),
    makeRain(clock, rain),
    farm.group,
    vent,
    makeFence(fall),
    makeDead()
  );
  const bolt = makeBolt();
  group.add(bolt);
  const sun = new THREE.DirectionalLight("#ffffff", 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const box = sun.shadow.camera;
  box.left = box.bottom = -40;
  box.right = box.top = 40;
  box.near = 1;
  box.far = 300;
  sun.shadow.bias = -0.0006;
  sun.target.position.copy(VENT);
  const fill = new THREE.HemisphereLight("#9fb4cc", "#4a4a2c", 0.6);
  group.add(sun, sun.target, fill);
  return {
    group,
    sky,
    fall,
    rain,
    wind,
    sun,
    fill,
    bolt,
    window: farm.window,
    vent,
  };
}

/* ---------- You ---------- */

export interface You {
  root: THREE.Group;
  /** The head, where the headlamp is. */
  head: THREE.Object3D;
  pose: (how: "rope" | "look") => void;
}

/** You, in a pale suit with a headlamp. `body`: "you" or "her". */
export function makeYou(body: "you" | "her", light: string): You {
  const figure = buildFigure(body, null, { neon: light, rim: light });
  const skin = reskin(figure, { light });
  skin.seams.value = 1;
  const J = figure.userData.joints;
  const root = new THREE.Group();
  figure.scale.setScalar(0.44);
  root.add(figure);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#fff1d6").multiplyScalar(2.2),
      toneMapped: false,
    })
  );
  lamp.position.set(0, 0.62, 0.38);
  J.head.add(lamp);
  return {
    root,
    head: J.head,
    pose(how) {
      figure.userData.pose(null, "stand");
      if (how === "rope") {
        // Hands up the rope, feet on it, looking down.
        J.rA.a.rotation.set(-2.7, 0, 0.15);
        J.lA.a.rotation.set(-2.4, 0, -0.15);
        J.rA.b.rotation.set(-0.4, 0, 0);
        J.lA.b.rotation.set(-0.6, 0, 0);
        J.rL.a.rotation.set(-0.5, 0, 0);
        J.rL.b.rotation.set(0.9, 0, 0);
        J.head.rotation.set(0.75, 0, 0);
      } else {
        // Looking up at her.
        J.head.rotation.set(-0.55, 0.1, 0);
        J.neck.rotation.set(-0.25, 0, 0);
      }
    },
  };
}

/* ---------- The shaft ---------- */

export interface Shaft {
  group: THREE.Group;
  you: You;
  rope: THREE.Mesh;
  daylight: THREE.SpotLight;
}

/** The old shaft: soil, then rock, then salt, and the sky a coin above. */
export function makeShaft(you: You): Shaft {
  const group = new THREE.Group();
  const { map, bumpMap } = saltTexture();
  const wallMap = map.clone();
  wallMap.repeat.set(3, 6);
  wallMap.needsUpdate = true;
  const wallBump = bumpMap.clone();
  wallBump.repeat.set(3, 6);
  wallBump.needsUpdate = true;
  const geo = new THREE.CylinderGeometry(4.2, 4.6, 90, 36, 24, true);
  const pos = geo.attributes.position;
  const rnd = dice(23);
  const colours: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const k = 1 + (rnd() - 0.5) * 0.12;
    pos.setX(i, pos.getX(i) * k);
    pos.setZ(i, pos.getZ(i) * k);
    const depth = (45 - y) / 90;
    const c = new THREE.Color("#6a5a46")
      .lerp(new THREE.Color("#8f8678"), Math.min(1, depth * 3))
      .lerp(
        new THREE.Color("#f1eee8"),
        Math.max(0, Math.min(1, (depth - 0.35) * 3))
      );
    colours.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  const wall = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: wallMap,
      bumpMap: wallBump,
      bumpScale: 1.2,
      roughness: 0.8,
      side: THREE.BackSide,
    })
  );
  wall.receiveShadow = true;
  group.add(wall);
  const sky = new THREE.Mesh(
    new THREE.CircleGeometry(4.6, 36),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#dfeaf3").multiplyScalar(1.4),
      toneMapped: false,
    })
  );
  sky.rotation.x = Math.PI / 2;
  sky.position.y = 45;
  group.add(sky);
  const rope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 1, 6),
    new THREE.MeshStandardMaterial({ color: "#e0d6c0", roughness: 0.9 })
  );
  group.add(rope);
  group.add(you.root);
  const daylight = new THREE.SpotLight("#dce8f5", 900, 0, 0.12, 0.8, 1.2);
  daylight.position.set(0, 60, 0);
  daylight.target.position.set(0, -40, 0);
  group.add(daylight, daylight.target);
  return { group, you, rope, daylight };
}

/* ---------- The cavern ---------- */

export interface Cavern {
  group: THREE.Group;
  her: Skin;
  /** Her head, for the camera to find. */
  headAt: THREE.Vector3;
  /** Where the keel plate is, and which way it faces. */
  keelAt: THREE.Vector3;
  glints: THREE.Points;
  /** Salt falling off her as she wakes: 0 to 1 through the fall. */
  shed: { value: number };
}

/** Kneels a Walker: thighs forward, then down on its knees. */
interface KneelRig {
  hips: THREE.Object3D;
  hipY?: number;
  legs: Partial<
    Record<
      1 | -1,
      {
        leg: THREE.Object3D;
        shin: THREE.Object3D;
        foot: THREE.Object3D;
        z: number;
      }
    >
  >;
}

function kneel(rig: KneelRig) {
  const THIGH = 2.2;
  const SHIN = 3.35;
  const thigh = 0.08;
  const knee = 1.78;
  const ankle = THIGH * Math.cos(thigh) + SHIN * Math.cos(knee - thigh);
  const high = Math.max(ankle, THIGH * Math.cos(thigh) - 0.3);
  rig.hips.position.y = (rig.hipY ?? 6.4) - (THIGH + SHIN - high);
  for (const side of [1, -1] as const) {
    const l = rig.legs[side];
    if (!l) continue;
    l.leg.rotation.set(-thigh, 0, l.z);
    l.shin.rotation.x = knee;
    l.foot.rotation.set(0.5, 0, 0);
  }
}

/** Builds a Walker, posed, re-skinned and baked to a few meshes. */
function walkerOf(
  who: string,
  stage: string,
  pose: Partial<Pose>,
  options: Parameters<typeof reskin>[1],
  isKneeling: boolean
) {
  const { walker } = buildWho(who, stage, null);
  walker.updateMatrixWorld(true);
  const rig = rigWalker(walker);
  strike(rig, { ...EASY, ...pose }, 0);
  if (isKneeling) kneel(rig as unknown as KneelRig);
  walker.updateMatrixWorld(true);
  // Where its eye is: the camera finds it, and its glow sits on it.
  const eye = new THREE.Box3();
  walker.traverse((k) => {
    const m = (k as THREE.Mesh).material as THREE.Material | undefined;
    if (!(k instanceof THREE.Mesh) || !m || Array.isArray(m)) return;
    if (m.name !== "hot") return;
    // By hand, not expandByObject: a few models carry NaN corners, and
    // three logs an error for every box it computes over them.
    const pos = k.geometry.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      if (Number.isFinite(v.x + v.y + v.z))
        eye.expandByPoint(v.applyMatrix4(k.matrixWorld));
    }
  });
  const eyeAt = eye.isEmpty() ? null : eye.getCenter(new THREE.Vector3());
  const skin = reskin(walker, options);
  const baked = bake(walker);
  return { baked, skin, eyeAt };
}

/** A soft pool of light: the shaft's daylight on the salt. */
function lightShaft(): THREE.Group {
  const g = new THREE.Group();
  const cone = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 6.5, 26, 32, 1, true),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {},
      vertexShader: `varying float vY; varying vec3 vN; varying vec3 vV;
        void main(){ vY = position.y / 26. + .5; vec4 w = modelViewMatrix * vec4(position, 1.);
          vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); gl_Position = projectionMatrix * w; }`,
      fragmentShader: `varying float vY; varying vec3 vN; varying vec3 vV;
        void main(){ float edge = pow(abs(dot(vN, vV)), 1.6);
          gl_FragColor = vec4(vec3(.78, .84, .9) * .09 * edge * (.35 + vY), 1.); }`,
    })
  );
  cone.position.y = 13;
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(7, 40),
    new THREE.MeshBasicMaterial({
      map: dotTexture(),
      color: new THREE.Color("#c9d5e2").multiplyScalar(0.35),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.05;
  // The hole you came down: grey daylight, far up.
  const sky = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 32),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#dfe8f0").multiplyScalar(1.3),
      toneMapped: false,
      fog: false,
    })
  );
  sky.rotation.x = Math.PI / 2;
  sky.position.y = 23.9;
  g.add(cone, pool, sky);
  return g;
}

/** Salt crystals that catch the lamp: they glint as you move. One draw. */
function makeGlints(lamp: THREE.SpotLight): THREE.Points {
  const rnd = dice(61);
  const pts: number[] = [];
  const seeds: number[] = [];
  const add = (x: number, y: number, z: number) => {
    pts.push(x, y, z);
    seeds.push(rnd());
  };
  for (let i = 0; i < 4000; i++)
    add((rnd() - 0.5) * 90, 0.14, 34 - rnd() * 100);
  // On the pillars' faces, round where she kneels.
  for (const [px, pz] of PILLARS)
    for (let i = 0; i < 300; i++) {
      const side = Math.floor(rnd() * 4);
      const along = (rnd() - 0.5) * 15.6;
      const y = rnd() * 23;
      const [x, z] =
        side === 0
          ? [px + along, pz + 8.05]
          : side === 1
            ? [px + along, pz - 8.05]
            : side === 2
              ? [px + 8.05, pz + along]
              : [px - 8.05, pz + along];
      add(x, y, z);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  geo.setAttribute("seed", new THREE.Float32BufferAttribute(seeds, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uLampAt: { value: lamp.position },
      uLampTo: { value: lamp.target.position },
      uLampOn: { value: 1 },
      uMap: { value: dotTexture() },
      uScale: { value: 1 },
    },
    vertexShader: `attribute float seed; uniform vec3 uLampAt, uLampTo; uniform float uLampOn, uScale; varying float vA;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.);
        vec3 toP = normalize(w.xyz - uLampAt); vec3 axis = normalize(uLampTo - uLampAt);
        float inBeam = smoothstep(.9, .97, dot(toP, axis)) * uLampOn;
        float near = 1. - smoothstep(8., 45., distance(w.xyz, uLampAt));
        vec3 cam = normalize(cameraPosition - w.xyz);
        // Each crystal faces its own way: it flashes when the lamp and your eye line up.
        vec3 face = normalize(vec3(sin(seed * 91.), 1.2, cos(seed * 57.)));
        float glint = pow(max(dot(reflect(toP, face), cam), 0.), 30.);
        vA = inBeam * near * (glint * 3. + .12);
        vec4 v = viewMatrix * w; gl_Position = projectionMatrix * v;
        gl_PointSize = uScale * (1.2 + glint * 2.5) * (30. / -v.z);
      }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA;
      void main(){ float d = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vec3(1., .97, .9) * vA * d, 1.); }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  return points;
}

/** Dust in the air, lit only where the lamp crosses it. One draw. */
export function makeMotes(
  clock: Clock,
  lamp: THREE.SpotLight,
  [w, h, d]: readonly [number, number, number],
  centre: THREE.Vector3
): THREE.Points {
  const rnd = dice(71);
  const n = 900;
  const pts = new Float32Array(n * 3);
  for (let i = 0; i < n; i++)
    pts.set([(rnd() - 0.5) * w, rnd() * h, (rnd() - 0.5) * d], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: clock.time,
      uLampAt: { value: lamp.position },
      uLampTo: { value: lamp.target.position },
      uMap: { value: dotTexture() },
      uSize: { value: new THREE.Vector3(w, h, d) },
      uScale: { value: 1 },
    },
    vertexShader: `uniform float uTime, uScale; uniform vec3 uLampAt, uLampTo, uSize; varying float vA;
      void main(){
        vec3 p = position;
        p.x += sin(uTime * .21 + position.y) * .6; p.z += cos(uTime * .17 + position.x) * .6;
        p.y = mod(p.y - uTime * .18, uSize.y);
        vec4 w = modelMatrix * vec4(p, 1.);
        vec3 toP = normalize(w.xyz - uLampAt);
        float inBeam = smoothstep(.93, .985, dot(toP, normalize(uLampTo - uLampAt)));
        float near = 1. - smoothstep(2., 26., distance(w.xyz, uLampAt));
        vA = inBeam * near * .55;
        vec4 v = viewMatrix * w; gl_Position = projectionMatrix * v; gl_PointSize = uScale * 2.2 * (12. / -v.z);
      }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA;
      void main(){ float d = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vec3(1., .93, .82) * vA * d, 1.); }`,
  });
  const points = new THREE.Points(geo, material);
  points.position.copy(centre).add(new THREE.Vector3(0, 0, 0));
  points.frustumCulled = false;
  return points;
}

/** Salt sliding off her shoulders as she wakes. One draw. */
function makeShed(
  shed: { value: number },
  top: THREE.Vector3,
  width: number
): THREE.Points {
  const rnd = dice(83);
  const n = 260;
  const pts: number[] = [];
  const seeds: number[] = [];
  for (let i = 0; i < n; i++) {
    pts.push(
      top.x + (rnd() - 0.5) * width,
      top.y - rnd() * 2.5,
      top.z + (rnd() - 0.5) * 3
    );
    seeds.push(rnd());
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  geo.setAttribute("seed", new THREE.Float32BufferAttribute(seeds, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uShed: shed,
      uMap: { value: dotTexture() },
      uScale: { value: 1 },
    },
    vertexShader: `attribute float seed; uniform float uShed, uScale; varying float vA;
      void main(){
        float t = clamp(uShed * 1.6 - seed * .6, 0., 1.);
        vec3 p = position; p.y -= t * t * 9.; p.x += (seed - .5) * t * 1.5;
        vA = step(.001, t) * (1. - t) * .8;
        vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = uScale * 1.8 * (16. / -v.z);
      }`,
    fragmentShader: `uniform sampler2D uMap; varying float vA;
      void main(){ float d = texture2D(uMap, gl_PointCoord).a; gl_FragColor = vec4(vec3(.95, .93, .9), vA * d); }`,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  return points;
}

/** Where the pillars stand: room and pillar, as salt was mined. */
const PILLARS: readonly (readonly [number, number])[] = [
  [-20, 20],
  [20, 20],
  [-20, -20],
  [20, -20],
  [-20, -60],
  [20, -60],
  [-60, 20],
  [60, 20],
  [-60, -20],
  [60, -20],
  [-60, -60],
  [60, -60],
  [-20, 60],
  [20, 60],
];

/** Where the stripped frames stand: rows going back into the dark. */
const FRAMES: readonly (readonly [number, number, number])[] = [
  [6.5, -16, 0.06],
  [-6.5, -18, -0.05],
  [6.5, -29, 0],
  [-6.5, -31, 0.08],
  [6.5, -42, -0.04],
  [-6.5, -44, 0],
  [6.5, -55, 0.05],
  [-6.5, -57, -0.06],
  [6.5, -70, 0],
  [-6.5, -72, 0.03],
  [32, -38, -1.5],
  [32, -45, -1.5],
  [44, -38, -1.6],
  [44, -45, -1.5],
  [-32, -38, 1.5],
  [-44, -38, 1.6],
];

export function makeCavern(
  clock: Clock,
  you: You,
  lamp: THREE.SpotLight,
  light: string
): Cavern {
  const group = new THREE.Group();
  const { map, bumpMap } = saltTexture();
  const salt = (repeat: number) => {
    const m = map.clone();
    const b = bumpMap.clone();
    m.repeat.set(repeat, repeat);
    b.repeat.set(repeat, repeat);
    m.needsUpdate = b.needsUpdate = true;
    return new THREE.MeshStandardMaterial({
      color: "#fbf9f5",
      map: m,
      bumpMap: b,
      bumpScale: 1.4,
      roughness: 0.62,
    });
  };
  const floorGeo = new THREE.PlaneGeometry(260, 260, 80, 80);
  floorGeo.rotateX(-Math.PI / 2);
  const fp = floorGeo.attributes.position;
  const rnd = dice(11);
  for (let i = 0; i < fp.count; i++) fp.setY(i, (rnd() - 0.5) * 0.12);
  floorGeo.computeVertexNormals();
  const floor = new THREE.Mesh(floorGeo, salt(26));
  floor.receiveShadow = true;
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), salt(20));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 24;
  const pillarGeo = new THREE.BoxGeometry(16, 24, 16);
  pillarGeo.translate(0, 12, 0);
  const pillars = new THREE.InstancedMesh(pillarGeo, salt(1), PILLARS.length);
  PILLARS.forEach(([x, z], i) =>
    pillars.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, z))
  );
  pillars.castShadow = pillars.receiveShadow = true;
  group.add(floor, ceiling, pillars);

  // Her: kneeling, an arm gone, salt on her shoulders.
  const her = walkerOf(
    "you-neutral",
    "wreck",
    { nod: 0.3, lean: 0.1 },
    { light, dust: 1 },
    true
  );
  group.add(her.baked);
  const box = new THREE.Box3().setFromObject(her.baked);
  const headAt =
    her.eyeAt ?? new THREE.Vector3(0, box.max.y - 1.6, box.max.z - 2.2);
  // Her eye's glow: the one bright colour down here, once she wakes.
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: dotTexture(),
      color: new THREE.Color(light).multiplyScalar(1.4),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
  );
  glow.position.copy(headAt).add(new THREE.Vector3(0, 0, 0.5));
  glow.scale.setScalar(2.6);
  glow.onBeforeRender = () => {
    (glow.material as THREE.SpriteMaterial).opacity = her.skin.eye.value * 0.55;
  };
  group.add(glow);

  // The frames: bare, white, in rows nobody logged.
  const frame = walkerOf(
    "you-neutral",
    "standing",
    {},
    { isBare: true, dust: 0.25 },
    false
  );
  const frameBox = new THREE.Box3().setFromObject(frame.baked);
  const places = FRAMES.map(([x, z, yaw]) =>
    new THREE.Matrix4().compose(
      new THREE.Vector3(x, 0, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)),
      new THREE.Vector3(1, 1, 1)
    )
  );
  group.add(instance(frame.baked, places));

  // The keel plate, on the nearest frame's chest.
  const [kx, kz, kyaw] = FRAMES[0];
  const keelAt = new THREE.Vector3(
    kx,
    frameBox.min.y + (frameBox.max.y - frameBox.min.y) * 0.56,
    kz + frameBox.max.z + 0.25
  );
  const font =
    typeof window === "undefined"
      ? "sans-serif"
      : `${getComputedStyle(document.body).getPropertyValue("--font-hp-display") || "sans-serif"}, sans-serif`;
  const keel = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.65),
    new THREE.MeshStandardMaterial({
      map: keelTexture(font),
      metalness: 0.6,
      roughness: 0.35,
    })
  );
  keel.position.copy(keelAt);
  keel.rotation.y = kyaw;
  keel.castShadow = true;
  group.add(keel);

  const entry = lightShaft();
  entry.position.set(0, 0, 26);
  const rope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 24, 6),
    new THREE.MeshStandardMaterial({ color: "#e0d6c0", roughness: 0.9 })
  );
  rope.position.set(0.7, 12, 25);
  group.add(entry, rope, you.root);

  const glints = makeGlints(lamp);
  group.add(glints);
  group.add(makeMotes(clock, lamp, [60, 22, 80], new THREE.Vector3(0, 0, -10)));
  const shed = { value: 0 };
  group.add(
    makeShed(shed, new THREE.Vector3(0, box.max.y - 3, box.max.z - 3.5), 9)
  );

  const fill = new THREE.HemisphereLight("#cfd8e2", "#8a8478", 0.12);
  group.add(fill);
  return { group, her: her.skin, headAt, keelAt, glints, shed };
}
