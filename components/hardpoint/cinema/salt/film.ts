import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import type { SaltBeatId } from "@/lib/hardpoint/walker/origin";
import { disposeTextures, disposeTree } from "./kit";
import {
  DUSK,
  makeCavern,
  makePlain,
  makeShaft,
  makeYou,
  MORNING,
  VENT,
} from "./sets";

/**
 * Where your Walker came from (0.69.0), as a film: the plain under the
 * storm, the hole in the morning, the shaft, and her in the salt. The
 * scene shows a beat (`play`); the film moves its camera there, slowly,
 * and holds. Its own chunk, with three.js. With less motion asked for, it
 * is stills: each beat where its camera ends, no clock.
 */

type SetId = "plain" | "shaft" | "cavern";

interface View {
  pos: THREE.Vector3;
  at: THREE.Vector3;
}

interface Shot {
  set: SetId;
  /** How long its camera takes to arrive, in seconds; then it holds. */
  dur: number;
  /** Where the camera is, `e` eased from 0 to 1 over `dur`. */
  view: (e: number) => View;
  /** Lights and weather at `sec` seconds into it. */
  light?: (sec: number, e: number) => void;
}

/** The Walker's eye and seams when she wakes. */
export const HER_LIGHT = "#ffa64d";
const LAMP = "#ffe2b8";

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** Slow in, slow out: every move has weight. */
const ease = (n: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(n));
const lerpV = (a: THREE.Vector3, b: THREE.Vector3, k: number) =>
  a.clone().lerp(b, k);
const path =
  (
    [p0, p1]: readonly [THREE.Vector3, THREE.Vector3],
    [a0, a1]: readonly [THREE.Vector3, THREE.Vector3]
  ) =>
  (e: number): View => ({ pos: lerpV(p0, p1, e), at: lerpV(a0, a1, e) });

/** A flash of lightning: quick up, two flickers, a slow fade. */
const flashAt = (sec: number, at: number) => {
  const d = sec - at;
  if (d < 0 || d > 1.2) return 0;
  const flick = d < 0.08 ? 1 : d < 0.16 ? 0.25 : d < 0.24 ? 0.85 : 0;
  return Math.max(flick, Math.exp(-(d - 0.24) * 6) * 0.5 * (d > 0.24 ? 1 : 0));
};

interface FilmOptions {
  canvas: HTMLCanvasElement;
  /** Who climbs down: "you" or "her". */
  body: "you" | "her";
  /** Stills: no clock, no moves, no fades. */
  isStill: boolean;
  onLive: () => void;
  onLost: () => void;
}

export interface SaltFilm {
  play: (id: SaltBeatId) => void;
  close: () => void;
}

/** The most pixels a frame may have: an older iPad's share. */
const MAX_PIXELS = 1_400_000;
const SLOW_FRAME_MS = 40;
const FADE_OUT = 0.5;
const FADE_IN = 0.9;
const BLEND = 1.8;

export function openSaltFilm({
  canvas,
  body,
  isStill,
  onLive,
  onLost,
}: FilmOptions): SaltFilm {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.autoClear = false;
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04).texture;
  room.traverse((k) => {
    const mesh = k as THREE.Mesh;
    mesh.geometry?.dispose();
    (mesh.material as THREE.Material | undefined)?.dispose?.();
  });
  pmrem.dispose();
  scene.environment = env;
  const camera = new THREE.PerspectiveCamera(45, 1, 0.3, 3200);
  const clock = { time: { value: 0 } };

  // The headlamp: one warm light, on you or on the camera.
  const lamp = new THREE.SpotLight(LAMP, 0, 0, 0.36, 0.55, 1.5);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.bias = -0.0005;
  lamp.shadow.camera.near = 0.5;
  lamp.shadow.camera.far = 140;
  scene.add(lamp, lamp.target);
  const eyeLight = new THREE.PointLight(HER_LIGHT, 0, 30, 1.6);
  scene.add(eyeLight);

  const you = makeYou(body === "her" ? "her" : "you", HER_LIGHT);
  const plain = makePlain(clock);
  const shaftYou = makeYou(body === "her" ? "her" : "you", HER_LIGHT);
  shaftYou.pose("rope");
  const shaft = makeShaft(shaftYou);
  shaft.group.position.set(0, 0, 4000);
  you.pose("look");
  const cavern = makeCavern(clock, you, lamp, HER_LIGHT);
  cavern.group.position.set(0, 0, 8000);
  const sets: Record<SetId, THREE.Group> = {
    plain: plain.group,
    shaft: shaft.group,
    cavern: cavern.group,
  };
  scene.add(plain.group, shaft.group, cavern.group);
  const fog = new THREE.FogExp2("#a8916f", 0.0016);
  scene.fog = fog;

  // In the cavern's own frame.
  const C = cavern.group.position;
  const S = shaft.group.position;
  const c = (x: number, y: number, z: number) => v(x, y, z).add(C);
  const head = cavern.headAt.clone().add(C);
  const keel = cavern.keelAt.clone().add(C);
  const YOU_AT = c(2.6, 0, 10.5);
  you.root.position.copy(YOU_AT).sub(C);
  you.root.rotation.y = Math.PI + 0.2;
  const lampOnYou = () =>
    you.head.getWorldPosition(new THREE.Vector3()).add(v(0, 0.1, 0));

  const dusk = (sec: number, storm: number) => {
    plain.sky.set(DUSK);
    plain.fall.value = 0;
    const flash = Math.max(flashAt(sec, 1.1), flashAt(sec, 4.3) * 0.8);
    plain.sky.flash.value = flash;
    plain.bolt.visible = flash > 0.5;
    plain.sun.color.set(DUSK.sun);
    plain.sun.intensity = 2.4 * (1 - storm * 0.45);
    plain.sun.position
      .set(...DUSK.sunAt)
      .multiplyScalar(220)
      .add(VENT);
    plain.fill.color.set("#8ea2bb");
    plain.fill.groundColor.set("#5a5430");
    plain.fill.intensity = 0.55 + flash * 2.5;
    plain.rain.value = storm;
    plain.wind.value = 0.55 + storm * 0.6;
    plain.window.color.set("#ffc985").multiplyScalar(1.6);
    plain.vent.visible = true;
    fog.color.set("#b58f62");
    fog.density = 0.0012 + storm * 0.001;
    scene.environmentIntensity = 0.35;
  };

  const shots: Record<SaltBeatId, Shot> = {
    stall: {
      set: "plain",
      dur: 8,
      view: path(
        [v(-3, 3.2, 40), v(-1, 5.2, 28)],
        [v(-2, 10, -160), v(2, 16, -160)]
      ),
      light: (sec) => dusk(sec, 0.15),
    },
    plain: {
      set: "plain",
      dur: 8,
      view: path(
        [v(2, 2.6, 12), v(8, 3.2, 6)],
        [v(40, 4, -80), VENT.clone().add(v(10, 1, -10))]
      ),
      light: (sec, e) => dusk(sec + 2, 0.35 + e * 0.6),
    },
    morning: {
      set: "plain",
      dur: 8,
      view: path(
        [VENT.clone().add(v(-8, 4.5, 62)), VENT.clone().add(v(-3, 34, 38))],
        [VENT.clone().add(v(0, 1, 0)), VENT.clone().add(v(0, -16, -2))]
      ),
      light: () => {
        plain.sky.set(MORNING);
        plain.sky.flash.value = 0;
        plain.bolt.visible = false;
        plain.fall.value = 1;
        plain.rain.value = 0;
        plain.wind.value = 0.3;
        plain.sun.color.set(MORNING.sun);
        plain.sun.intensity = 3.2;
        plain.sun.position
          .set(...MORNING.sunAt)
          .multiplyScalar(220)
          .add(VENT);
        plain.fill.color.set("#bcd4ee");
        plain.fill.groundColor.set("#6b6a3a");
        plain.fill.intensity = 1.1;
        plain.window.color.set("#3a3f45");
        plain.vent.visible = false;
        fog.color.set("#cfdce6");
        fog.density = 0.0011;
        scene.environmentIntensity = 1;
      },
    },
    rope: {
      set: "shaft",
      dur: 7,
      view: (e) => {
        const y = 30 - e * 16;
        return {
          pos: S.clone().add(v(2.2, y - 13, 2.4)),
          at: S.clone().add(v(0, y + 6, 0)),
        };
      },
      light: (_sec, e) => {
        const y = 30 - e * 16;
        shaftYou.root.position.set(0, y - 3, 0);
        shaft.rope.position.set(0.15, (45 + y) / 2, 0.2);
        shaft.rope.scale.y = 45 - y;
        lamp.position.copy(S).add(v(0, y - 0.2, 0.3));
        lamp.target.position.copy(S).add(v(1.2, y - 20, 1.6));
        lamp.intensity = 420;
        lamp.angle = 0.42;
        lamp.castShadow = false;
        fog.color.set("#14120f");
        fog.density = 0.012;
        scene.environmentIntensity = 0.12;
      },
    },
    salt: {
      set: "cavern",
      dur: 7,
      // Off the rope: up at the hole you came down, then the lamp on the salt.
      view: path(
        [c(3.2, 2.2, 31), c(0.5, 3, 27.5)],
        [c(0.8, 16, 24.5), c(-5, 0.6, 13)]
      ),
      light: () => {
        you.root.visible = false;
        lamp.position.copy(camera.position).add(v(0.3, 0.3, 0));
        lamp.target.position.copy(camera.position).lerp(view.at, 0.98);
        cavernLight(0);
      },
    },
    walker: {
      set: "cavern",
      dur: 8,
      view: path(
        [c(6, 1.8, 20), c(5.2, 1.6, 17)],
        [c(0, 3.2, 1.5), head.clone().add(v(0, -0.5, 0))]
      ),
      light: () => {
        you.root.visible = true;
        lamp.position.copy(lampOnYou());
        lamp.target.position.copy(view.at);
        cavernLight(0);
      },
    },
    frames: {
      set: "cavern",
      dur: 9,
      view: path(
        [c(7.5, 6, 6), keel.clone().add(v(0.9, 0.2, 3.6))],
        [c(3, 7, -26), keel.clone()]
      ),
      light: (_sec, e) => {
        you.root.visible = true;
        lamp.position.copy(lampOnYou());
        lamp.target.position.copy(c(3, 6, -30).lerp(keel, ease(e * 1.2)));
        cavernLight(0);
      },
    },
    climb: {
      set: "cavern",
      dur: 8,
      view: path(
        [c(9, 3, 25), c(8, 3.2, 22.5)],
        [head.clone().add(v(0, -3, 0)), head.clone().add(v(0, -2.6, 0))]
      ),
      light: () => {
        you.root.visible = true;
        lamp.position.copy(lampOnYou());
        lamp.target.position.copy(head.clone().add(v(0, -1.5, 0)));
        cavernLight(0);
      },
    },
    lit: {
      set: "cavern",
      dur: 3.6,
      view: path(
        [c(8, 3.2, 22.5), head.clone().add(v(3.2, -0.4, 9))],
        [head.clone().add(v(0, -2.6, 0)), head.clone().add(v(0, -0.3, 0))]
      ),
      light: (sec) => {
        // You climb in: your lamp goes out; then her eye comes on.
        const isIn = sec > 0.45 || isStill;
        you.root.visible = !isIn;
        const flicker =
          sec < 1.05
            ? 0
            : sec < 1.12
              ? 0.7
              : sec < 1.24
                ? 0.1
                : sec < 1.3
                  ? 0.9
                  : 1;
        const on = isStill ? 1 : flicker;
        cavernLight(on);
        lamp.position.copy(lampOnYou());
        lamp.target.position.copy(head);
        lamp.intensity = isIn ? 0 : 520;
        cavern.her.seams.value = isStill ? 1 : ease((sec - 1.4) / 1.2);
        cavern.shed.value = isStill ? 0 : clamp((sec - 1.4) / 2);
        cavern.her.dust.value =
          1 - 0.35 * (isStill ? 1 : ease((sec - 1.4) / 2));
      },
    },
  };

  /** The cavern's light: your lamp, the shaft's grey daylight, her eye. */
  const cavernLight = (eye: number) => {
    if (eye === 0) lamp.intensity = 520;
    lamp.angle = 0.38;
    lamp.castShadow = true;
    cavern.her.eye.value = eye;
    if (eye === 0) {
      cavern.her.seams.value = 0;
      cavern.her.dust.value = 1;
      cavern.shed.value = 0;
    }
    eyeLight.position.copy(head).add(v(0, 0, 1.6));
    eyeLight.intensity = 60 * eye;
    fog.color.set("#0b0b0c");
    fog.density = 0.012;
    scene.environmentIntensity = 0.025 + eye * 0.02;
  };

  // The frame: a vignette, a fade to black, a whisper of grain.
  const post = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fadeU = { value: 0 };
  const grainU = { value: 0 };
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { uFade: fadeU, uSeed: grainU, uAspect: { value: 1 } },
      vertexShader:
        "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `varying vec2 vUv; uniform float uFade, uSeed, uAspect;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }
        void main(){ vec2 q = (vUv - .5) * vec2(uAspect, 1.);
          float vig = smoothstep(.45, 1.15, length(q) * 1.15) * .55;
          float a = 1. - (1. - vig) * (1. - uFade);
          float g = (h(gl_FragCoord.xy) - .5) * .035 * (1. - uFade);
          gl_FragColor = vec4(vec3(max(g, 0.)), clamp(a + max(-g, 0.), 0., 1.)); }`,
    })
  );
  veil.frustumCulled = false;
  post.add(veil);

  let cur: SaltBeatId = "stall";
  let shotAt = 0;
  let isDisposed = false;
  let raf = 0;
  let last = 0;
  let quality = 1;
  let slowness = 16;
  let w = 1;
  let h = 1;
  /** Moving from the last view to this shot's, within a set. */
  let blend: { from: View; at: number } | null = null;
  /** Out to black and back, between sets. */
  let fade: { next: SaltBeatId; at: number; isIn: boolean } | null = null;
  const view: View = { pos: v(0, 2, 20), at: v(0, 2, 0) };

  const resize = () => {
    const cssW = Math.max(1, canvas.clientWidth);
    const cssH = Math.max(1, canvas.clientHeight);
    const ratio =
      Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(MAX_PIXELS / (cssW * cssH))
      ) * quality;
    w = Math.max(1, Math.round(cssW * ratio));
    h = Math.max(1, Math.round(cssH * ratio));
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // A phone held upright sees more sky; a wide screen, more plain.
    camera.fov =
      camera.aspect < 1
        ? 64 - camera.aspect * 22
        : 40 - (camera.aspect - 1) * 4;
    camera.updateProjectionMatrix();
    veil.material.uniforms.uAspect.value = camera.aspect;
    if (isStill && !isDisposed) draw(clock.time.value);
  };

  const show = (id: SaltBeatId, now: number) => {
    cur = id;
    shotAt = now;
    for (const [name, group] of Object.entries(sets))
      group.visible = name === shots[id].set;
  };

  const pose = (now: number) => {
    const shot = shots[cur];
    const sec = isStill ? shot.dur : now - shotAt;
    const e = ease(sec / shot.dur);
    const next = shot.view(e);
    if (blend) {
      const k = ease((now - blend.at) / BLEND);
      next.pos = lerpV(blend.from.pos, next.pos, k);
      next.at = lerpV(blend.from.at, next.at, k);
      if (k >= 1) blend = null;
    }
    // A hand on the camera: barely there, never still.
    if (!isStill) {
      const sway = shot.set === "plain" ? 0.05 : 0.025;
      next.pos.x += Math.sin(now * 0.53) * sway;
      next.pos.y += Math.sin(now * 0.71 + 1) * sway;
    }
    view.pos.copy(next.pos);
    view.at.copy(next.at);
    camera.position.copy(view.pos);
    camera.lookAt(view.at);
    camera.updateMatrixWorld(true);
    shot.light?.(sec, e);
    let black = 0;
    if (fade) {
      const k = (now - fade.at) / (fade.isIn ? FADE_IN : FADE_OUT);
      if (!fade.isIn) {
        black = clamp(k);
        if (k >= 1) {
          show(fade.next, now);
          fade = { ...fade, at: now, isIn: true };
          blend = null;
          return pose(now);
        }
      } else {
        black = 1 - ease(k);
        if (k >= 1) fade = null;
      }
    }
    // Out to black as she wakes, where the scene ends.
    if (cur === "lit" && !isStill)
      black = Math.max(black, clamp((sec - 3.1) / 0.5));
    fadeU.value = black;
  };

  const draw = (now: number) => {
    clock.time.value = isStill ? 12 : now;
    pose(now);
    grainU.value = (now * 7.13) % 100;
    renderer.info.reset();
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.render(post, postCam);
  };

  let started = 0;
  const frame = (ms: number) => {
    if (isDisposed) return;
    raf = window.requestAnimationFrame(frame);
    const dt = last ? Math.min(100, ms - last) : 16;
    last = ms;
    // A stall or a hidden tab slows it; it never jumps.
    started += Math.min(0.06, dt / 1000);
    draw(started);
    slowness += (dt - slowness) * 0.08;
    if (slowness > SLOW_FRAME_MS && quality > 0.55) {
      quality *= 0.8;
      slowness = 16;
      resize();
    }
  };

  const dispose = () => {
    if (isDisposed) return;
    isDisposed = true;
    window.cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    unhook();
    disposeTree(scene);
    disposeTree(post);
    disposeTextures();
    env.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    if (isDisposed) return;
    dispose();
    onLost();
  });

  const unhook = createTestHooks("__hardpointSalt", {
    /** What the last frame cost. */
    info: () => ({
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      shot: cur,
      size: [w, h],
    }),
    /** Holds a shot `sec` seconds in, and draws it (for stills). */
    seek: (id: SaltBeatId, sec: number) => {
      window.cancelAnimationFrame(raf);
      fade = null;
      blend = null;
      show(id, 100 - sec);
      draw(100);
    },
  });

  resize();
  window.addEventListener("resize", resize);
  show("stall", 0);
  // Everything compiles before the first frame, so nothing stutters later.
  for (const group of Object.values(sets)) group.visible = true;
  renderer
    .compileAsync(scene, camera)
    .then(() => {
      if (isDisposed) return;
      show("stall", 0);
      draw(0);
      onLive();
      if (!isStill) raf = window.requestAnimationFrame(frame);
    })
    .catch(() => {
      if (isDisposed) return;
      dispose();
      onLost();
    });

  return {
    play(id) {
      if (isDisposed || id === cur || fade?.next === id) return;
      if (isStill) {
        show(id, 0);
        draw(0);
        return;
      }
      const now = started;
      if (fade && !fade.isIn) {
        fade.next = id;
        return;
      }
      if (shots[id].set !== shots[cur].set) {
        fade = { next: id, at: now, isIn: false };
        return;
      }
      blend = { from: { pos: view.pos.clone(), at: view.at.clone() }, at: now };
      show(id, now);
    },
    close: dispose,
  };
}
