// The photo studio: a lit, wet-floored, glowing stage for one picture. Used
// by scripts/hardpoint-art for every shipped picture, and in the game to
// draw your own Walker when it wears a trophy (0.43.0).
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
const puff = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d"),
    g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,.55)");
  g.addColorStop(0.5, "rgba(255,255,255,.16)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
export function makeStage({
  w,
  h,
  dpr = 2,
  fov = 28,
  cam,
  look,
  bg = 0x030407,
  fog = 0.018,
  env = [],
  bloom = [0.55, 0.6, 0.85],
  exposure = 1.1,
  alpha = false,
  mount = null,
}) {
  const r = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
    alpha,
  });
  r.setPixelRatio(dpr);
  r.setSize(w, h);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = exposure;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  mount?.replaceChildren(r.domElement);
  const s = new THREE.Scene();
  s.background = alpha ? null : new THREE.Color(bg);
  if (fog) s.fog = new THREE.FogExp2(bg, fog);
  const c = new THREE.PerspectiveCamera(fov, w / h, 0.1, 900);
  c.position.set(...cam);
  c.lookAt(...look);
  const rooms = [];
  const makeEnv = (env, base = 0x10131a) => {
    const es = new THREE.Scene();
    es.background = new THREE.Color(base);
    for (const [col, gain, sx, sy, x, y, z] of env) {
      const k = new THREE.Mesh(
        new THREE.PlaneGeometry(sx, sy),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(col).multiplyScalar(gain),
          side: THREE.DoubleSide,
        })
      );
      k.position.set(x, y, z);
      k.lookAt(0, 0, 0);
      es.add(k);
    }
    const pmrem = new THREE.PMREMGenerator(r);
    const room = pmrem.fromScene(es, 0.004);
    pmrem.dispose();
    rooms.push(room);
    return room.texture;
  };
  s.environment = makeEnv(env);
  const comp = new EffectComposer(
    r,
    new THREE.WebGLRenderTarget(w * dpr, h * dpr, {
      type: THREE.HalfFloatType,
      samples: 4,
    })
  );
  comp.setPixelRatio(dpr);
  comp.setSize(w, h);
  comp.addPass(new RenderPass(s, c));
  if (bloom)
    comp.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), ...bloom));
  comp.addPass(new OutputPass());
  const spot = (col, int, p, t, ang = 0.5, shadow = false) => {
    const l = new THREE.SpotLight(col, int, 0, ang, 0.7, 1.6);
    l.position.set(...p);
    l.target.position.set(...t);
    l.castShadow = shadow;
    if (shadow) {
      l.shadow.mapSize.set(2048, 2048);
      l.shadow.bias = -0.0004;
      l.shadow.normalBias = 0.03;
    }
    s.add(l, l.target);
    return l;
  };
  const smoke = (col, op, x, y, z, sx, sy) => {
    const k = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: puff,
        color: col,
        opacity: op,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      })
    );
    k.position.set(x, y, z);
    k.scale.set(sx, sy, 1);
    s.add(k);
    return k;
  };
  const tube = (col, len, p, rz = 0, gain = 3, rad = 0.05) => {
    const k = new THREE.Mesh(
      new THREE.CapsuleGeometry(rad, len, 4, 10),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(col).multiplyScalar(gain),
        toneMapped: false,
        fog: false,
      })
    );
    k.position.set(...p);
    k.rotation.z = rz;
    s.add(k);
    return k;
  };
  /** A wet floor: a mirrored copy of `items` under dark, slightly rippled glass. */
  const wet = (items, op = 0.8, col = 0x040508) => {
    const mg = new THREE.Group();
    mg.scale.y = -1;
    items.forEach((i) => {
      const ud = [];
      i.traverse((n) => {
        ud.push([n, n.userData]);
        n.userData = {};
      });
      const k = i.clone(true);
      ud.forEach(([n, u]) => (n.userData = u));
      mg.add(k);
    });
    s.add(mg);
    const cv = document.createElement("canvas");
    cv.width = cv.height = 512;
    const x = cv.getContext("2d");
    x.fillStyle = "#808080";
    x.fillRect(0, 0, 512, 512);
    let sd = 7;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) {
      const v = 90 + rnd() * 80;
      x.fillStyle = `rgba(${v},${v},${v},.35)`;
      x.beginPath();
      x.ellipse(
        rnd() * 512,
        rnd() * 512,
        2 + rnd() * 16,
        1 + rnd() * 5,
        0,
        0,
        7
      );
      x.fill();
    }
    const tx = new THREE.CanvasTexture(cv);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(15, 15);
    const f = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshPhysicalMaterial({
        color: col,
        metalness: 0.5,
        roughness: 0.24,
        roughnessMap: tx,
        bumpMap: tx,
        bumpScale: 1.2,
        transparent: true,
        opacity: op,
      })
    );
    f.rotation.x = -Math.PI / 2;
    f.receiveShadow = true;
    mg.userData.floor = f;
    s.add(f);
    return mg;
  };
  return {
    r,
    s,
    c,
    comp,
    makeEnv,
    spot,
    smoke,
    tube,
    wet,
    draw: () => comp.render(),
    /** Gives everything back to the GPU (a page that keeps running). */
    dispose() {
      const seen = new Set();
      s.traverse((n) => {
        n.geometry?.dispose();
        for (const k of [n.material].flat()) if (k) seen.add(k);
      });
      seen.forEach((k) => k.dispose());
      rooms.forEach((t) => t.dispose());
      comp.renderTarget1.dispose();
      comp.renderTarget2.dispose();
      comp.passes.forEach((p) => p.dispose?.());
      r.dispose();
      r.forceContextLoss();
    },
  };
}
/** Car-studio lighting: a thin white blade overhead, neon down each side from behind, a faint soft front. */
export const studio = (neon, o = {}) => [
  ["#ffffff", o.top ?? 5, 16, 1.4, 0, 14, 7],
  ["#e8eeff", o.front ?? 0.55, 10, 12, -9, 9, 17],
  ["#ffffff", o.side ?? 3, 0.8, 16, -15, 5, 8],
  ["#ffffff", o.side ?? 3, 0.8, 16, 15, 5, 8],
  [neon, o.rim ?? 14, 2.2, 22, -13, 5, -9],
  [neon, o.rim ?? 14, 2.2, 22, 13, 5, -9],
  [neon, o.low ?? 0.8, 24, 1.2, 0, -9, 10],
];
