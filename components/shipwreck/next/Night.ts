import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  PerspectiveCamera,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
  type Group,
  type Material,
} from "three";
import {
  createTitanicModel,
  type TitanicModel,
} from "@/components/shipwreck/model/shipModel";
import { applyBodyPose } from "@/components/shipwreck/model/pose";
import {
  BERG_HALF_BREADTH,
  BERG_HALF_LENGTH,
  icebergPlace,
} from "@/components/shipwreck/scene/icebergPlace";
import { titanic } from "@/lib/shipwreck/ships/titanic";
import {
  sampleTrack,
  type SimFrame,
  type SimTrack,
} from "@/lib/shipwreck/sim/track";
import { createCarpathia, netsOf, type CarpathiaScene } from "./carpathia";
import { createCrowd } from "./boatsAndPeople";
import { filmAt, type FilmMoment, type ShotInput, type ShotView } from "./film";
import {
  createLeap,
  planLeap,
  RESCUE,
  rescueBoatAt,
  type Leap,
} from "./leapers";
import { createParticles, type Puff } from "./particles";
import { AIR_LAMPS, createPost } from "./post";
import { createSea, MAX_SPLATS, type Splat } from "./sea";
import { clamp01, createShared, mix, seeded, sheerAt, smooth } from "./shared";
import { relight, type PartUniforms } from "./shipLight";
import { createSky } from "./sky";
import {
  createBerg,
  createDebris,
  createFloor,
  createInsides,
  type Launch,
} from "./wreckage";

/**
 * The Titanic's night, drawn again from nothing but the ship and the sim's
 * track. Everything on screen follows the film's place in the night; the
 * water, steam and spray are stepped, and are run in for a few seconds
 * after a cut so a shot never opens on still water.
 */

type Half = "whole" | "bow" | "stern";

const FUNNEL_FALL_S = 4.6;
const ROCKET_UP_S = 3;
const STEP_S = 1 / 60;

export interface OrbitView {
  yaw: number;
  pitch: number;
  dist: number;
}

export class Night {
  readonly camera = new PerspectiveCamera(42, 16 / 9, 0.8, 14000);
  moment: FilmMoment = filmAt(0);
  orbit: OrbitView | null = null;
  /** Somebody hits the water, this far from the camera (m). */
  onSplash: ((far: number) => void) | null = null;

  private gl: WebGLRenderer;
  private scene = new Scene();
  private shared = createShared();
  private post = createPost(this.shared);
  private sea = createSea(this.shared);
  private sky: ReturnType<typeof createSky>;
  private puffs = createParticles(this.shared);
  private whole: TitanicModel;
  private split: TitanicModel;
  private frames: Record<Half, PartUniforms> = {
    whole: { uPartInv: { value: new Matrix4() } },
    bow: { uPartInv: { value: new Matrix4() } },
    stern: { uPartInv: { value: new Matrix4() } },
  };
  private copies: Material[] = [];
  private insides: { group: Group; dispose(): void }[] = [];
  private crowd: ReturnType<typeof createCrowd>;
  private leap: Leap;
  private carpathia: CarpathiaScene;
  private isPreRoll = false;
  private debris: ReturnType<typeof createDebris>;
  private berg: ReturnType<typeof createBerg>;
  private floor: ReturnType<typeof createFloor>;
  private lamps: Points;
  private funnelAt: { q: Quaternion; p: Vector3 }[][] = [];
  private rand = seeded(99);
  private frame: SimFrame;
  private ahead: SimFrame;
  private wall = 0;
  private rate = 1;
  private owed = 0;
  private lastT = -1;
  private lastIndex = -1;
  private spill = new Map<string, number>();
  private breakX: number;
  private shake = 0;
  private events;
  private v = new Vector3();
  private v2 = new Vector3();
  private view: ShotView = {
    pos: new Vector3(),
    look: new Vector3(),
    fov: 42,
    shake: 0,
  };
  private home = new Vector3();
  private rocketAt = new Vector3();

  constructor(
    canvas: HTMLCanvasElement,
    private track: SimTrack,
    /** How much of the jumping crowd to draw (0..1). */
    crowdShare = 1
  ) {
    this.gl = new WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
    });
    this.gl.autoClear = true;
    this.gl.setClearColor(0x000000, 1);
    this.breakX = track.breakX ?? -27;
    this.events = track.events;
    this.frame = sampleTrack(track, 0);
    this.ahead = this.frame;
    this.sky = createSky(this.gl, this.shared);
    this.scene.add(this.sky.group, this.sea.group, this.puffs.mesh);

    this.whole = createTitanicModel(titanic, {
      quality: "high",
      breakX: null,
    });
    this.split = createTitanicModel(titanic, {
      quality: "high",
      breakX: this.breakX,
    });
    const light = (root: Group, half: Half) => {
      const m = relight(root, this.shared, this.frames[half]);
      this.copies.push(...m.values());
    };
    light(this.whole.handles.whole, "whole");
    light(this.split.handles.bow, "bow");
    light(this.split.handles.stern, "stern");
    for (const side of ["bow", "stern"] as const) {
      const g = createInsides(
        this.shared,
        this.frames[side],
        this.breakX,
        side
      );
      this.split.handles[side].add(g.group);
      this.insides.push(g);
    }
    for (const model of [this.whole, this.split]) {
      this.scene.add(model.handles.root);
      model.handles.light.uIntensity.value = 7;
      this.funnelAt.push(
        model.handles.funnels.map((f) => ({
          q: f.quaternion.clone(),
          p: f.position.clone(),
        }))
      );
    }

    this.crowd = createCrowd(
      this.shared,
      this.frames.whole,
      this.whole.handles.recipe.boats,
      this.events
        .filter((e) => e.kind === "boat-lowered")
        .map((e) => ({ index: e.index ?? 0, t: e.t })),
      track
    );
    const poses = new Map<number, Matrix4>();
    const nets = netsOf();
    const leapPlan = planLeap(
      (t, p) => {
        let m = poses.get(t);
        if (!m) {
          poses.clear();
          m = this.matrixOf(sampleTrack(track, t), "stern");
          poses.set(t, m);
        }
        return p.applyMatrix4(m);
      },
      track.brokeAtT ?? 9240,
      this.breakX,
      this.whole.handles.recipe.boats.length,
      crowdShare,
      nets
    );
    this.carpathia = createCarpathia(this.shared, nets, crowdShare < 1);
    this.leap = createLeap(this.shared, this.frames.whole, leapPlan);
    this.crowd.comesBack = (i, t) => {
      const b = rescueBoatAt(leapPlan, i, t);
      if (!b) return b;
      // Nobody to fetch: they wait there together, as full as they left.
      if (!this.leap.isOn) return { ...b, aboard: Infinity };
      // The Carpathia fetches everybody: the boats keep out of her way.
      return {
        ...b,
        x: leapPlan.berth.x + (i - 10) * 17,
        z: leapPlan.berth.z + 190 + (i % 3) * 9,
        aboard: Infinity,
      };
    };
    this.debris = createDebris(this.shared, this.frames.stern, this.launches());
    this.berg = createBerg(
      this.shared,
      this.frames.whole,
      BERG_HALF_LENGTH,
      BERG_HALF_BREADTH
    );
    const rest = track.frames[track.frames.length - 1].bodies.find(
      (b) => b.part === "bow"
    );
    this.floor = createFloor(
      this.shared,
      this.frames.bow,
      rest?.x ?? 0,
      -titanic.seaDepthM,
      -(rest?.y ?? 0)
    );
    this.lamps = this.lanternPoints();
    this.scene.add(
      this.crowd.group,
      this.leap.mesh,
      this.carpathia.group,
      this.debris.mesh,
      this.berg.mesh,
      this.floor.mesh,
      this.lamps
    );
  }

  /** The boats' lanterns and her masthead light: small warm stars. */
  private lanternPoints(): Points {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(24 * 3), 3)
    );
    const p = new Points(
      g,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uH: { value: 720 }, uTime: this.shared.uTime },
        vertexShader: `uniform float uH; uniform float uTime; varying float vA;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float s = uH * 0.75 / max(1.0, -mv.z);
  vA = (0.85 + 0.15 * sin(uTime * 7.0 + position.x)) * min(1.0, s / 3.0);
  gl_PointSize = clamp(s, 3.0, 90.0);
}`,
        fragmentShader: `varying float vA; void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float c = exp(-r * r * 60.0) * 9.0 + exp(-r * r * 6.0) * 0.35 * (1.0 - r);
  gl_FragColor = vec4(vec3(1.0, 0.62, 0.26) * max(c, 0.0) * vA, 1.0);
}`,
      })
    );
    p.frustumCulled = false;
    p.renderOrder = 9;
    return p;
  }

  /** Everything the break throws out, and what comes up after her. */
  private launches(): Launch[] {
    const r = seeded(5);
    const out: Launch[] = [];
    const broke = this.track.brokeAtT ?? 9240;
    const stern = new Matrix4();
    for (let i = 0; i < 190; i += 1) {
      const t = broke + r() * r() * 9;
      const f = sampleTrack(this.track, t + 0.2);
      stern.copy(this.matrixOf(f, r() < 0.5 ? "stern" : "bow"));
      const z = (r() - 0.5) * 28;
      out.push({
        t,
        from: new Vector3(
          this.breakX + (r() - 0.5) * 6,
          10 + r() * 20,
          z
        ).applyMatrix4(stern),
        v: new Vector3(
          (r() - 0.5) * 9,
          1 + r() * 8,
          Math.sign(z) * (2 + r() * 8)
        ),
      });
    }
    const sank = this.track.sankAtT ?? 9352;
    const f = sampleTrack(this.track, sank - 2);
    const at = new Vector3(-60, 10, 0).applyMatrix4(this.matrixOf(f, "stern"));
    for (let i = 0; i < 260; i += 1) {
      const a = r() * 6.283;
      const d = Math.sqrt(r()) * 72;
      out.push({
        t: sank - 34 + r() * 36,
        from: new Vector3(
          at.x + Math.cos(a) * d * 1.5,
          0,
          at.z + Math.sin(a) * d
        ),
        v: new Vector3((r() - 0.5) * 2, 1 + r() * 2.5, (r() - 0.5) * 2),
      });
    }
    return out;
  }

  private matrixOf(f: SimFrame, half: Half): Matrix4 {
    const b =
      f.bodies.find((p) => p.part === half) ??
      f.bodies.find((p) => p.part === "whole") ??
      f.bodies[0];
    const g = new PerspectiveCamera();
    applyBodyPose(g, b);
    g.updateMatrix();
    return g.matrix.clone();
  }

  /** The jumping crowd, on or off. */
  setPeople(isOn: boolean): void {
    this.leap.isOn = isOn;
  }

  resize(w: number, h: number, dpr: number): void {
    this.gl.setPixelRatio(dpr);
    this.gl.setSize(w, h, false);
    const pw = Math.max(2, Math.round(w * dpr));
    const ph = Math.max(2, Math.round(h * dpr));
    this.post.resize(pw, ph);
    this.sea.resize(pw * 0.75, ph * 0.75);
    (this.lamps.material as ShaderMaterial).uniforms.uH.value = ph;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Draws the film at `film` seconds; `dt` is how long the water moves. */
  render(film: number, dt: number, isPlaying: boolean): void {
    const m = filmAt(film);
    const isCut =
      m.index !== this.lastIndex || Math.abs(m.t - this.lastT) > 4 * 3.6;
    this.moment = m;
    this.rate = (m.shot.t1 - m.shot.t0) / m.shot.dur;
    if (isCut) {
      this.puffs.clear();
      this.setNight(m.t);
      this.sea.centre(this.seaX(), this.seaZ(), true);
      // Run the water and steam in, on the last seconds before the cut.
      const pre = 5;
      this.owed = 0;
      this.isPreRoll = true;
      for (let s = 0; s < pre; s += 0.05) {
        const t = Math.max(0, m.t - (pre - s) * this.rate);
        this.lastT = Math.max(0, t - 0.05 * this.rate);
        this.setNight(t);
        this.advance(0.05, true);
      }
      this.isPreRoll = false;
      this.lastT = m.t;
      this.shake = 0;
    }
    this.setNight(m.t);
    this.advance(Math.min(dt, 0.1), isPlaying);
    this.lastT = m.t;
    this.lastIndex = m.index;
    this.aim(m);
    this.draw();
  }

  /** Poses everything that follows from the time alone. */
  private setNight(t: number): void {
    const { shared } = this;
    this.frame = sampleTrack(this.track, t);
    this.ahead = sampleTrack(this.track, t + 0.5);
    const f = this.frame;
    const isWhole = f.bodies[0].part === "whole";
    this.whole.handles.root.visible = isWhole;
    this.split.handles.root.visible = !isWhole;
    for (const b of f.bodies) {
      const g = isWhole ? this.whole.handles.whole : this.split.handles[b.part];
      applyBodyPose(g, b);
      g.updateMatrixWorld(true);
      this.frames[b.part].uPartInv.value.copy(g.matrixWorld).invert();
    }
    const main = isWhole ? this.whole.handles.whole : this.split.handles.stern;
    if (isWhole)
      for (const k of ["bow", "stern"] as const)
        this.frames[k].uPartInv.value.copy(this.frames.whole.uPartInv.value);
    else
      this.frames.whole.uPartInv.value.copy(this.frames.stern.uPartInv.value);
    shared.uShipInv.value.copy(this.frames.whole.uPartInv.value);
    this.home.set(main.position.x, 0, main.position.z);
    shared.uPower.value = f.power;
    for (const model of [this.whole, this.split]) {
      model.handles.setPower(f.power);
      model.handles.setFlicker(f.power > 0.01 && f.power < 0.98 ? 0.7 : 0);
    }

    // Eyes open to the dark once her lights are gone.
    const broke = this.track.brokeAtT ?? 9240;
    const dark = smooth(broke + 1, broke + 12, t);
    shared.uNight.value.setRGB(
      mix(0.012, 0.03, dark),
      mix(0.02, 0.048, dark),
      mix(0.036, 0.08, dark)
    );
    // First light in the last shot.
    const { shot, u } = this.moment;
    const dawn = shot.isLater ? mix(0.45, 1, u) : 0;
    shared.uDawn.value = dawn;
    if (dawn > 0) shared.uNight.value.setRGB(0.13, 0.115, 0.12);
    this.leap.glow.value = dawn > 0 ? 0.05 : mix(0.09, 0.1, dark);
    this.post.exposure.value = mix(1.15, 2.25, dark);
    const deep = t > 9370;
    shared.uSub.value = deep ? 2.6 : 0;
    this.floor.mesh.visible = deep;
    this.sea.group.visible = !deep;

    // Fire and arcing wires in the tear.
    const since = t - broke;
    const tear =
      since > -1.5 && since < 22 ? Math.exp(-Math.max(0, since) * 0.13) : 0;
    if (tear > 0) {
      const arc = Math.sin(t * 61) * Math.sin(t * 23.7) > 0.45 ? 1.6 : 0.45;
      this.v
        .set(this.breakX + (isWhole ? 0 : 1.5), 17, 0)
        .applyMatrix4(main.matrixWorld);
      shared.uTear.value.set(
        this.v.x,
        Math.max(this.v.y, 1),
        this.v.z,
        tear * arc * smooth(-1.5, 0.3, since) * 2.2
      );
    } else shared.uTear.value.w = 0;

    this.poseFunnels(t, isWhole);
    this.poseRocket(t);

    const berg = icebergPlace(titanic, t);
    this.berg.mesh.visible = t < 3000;
    this.berg.mesh.position.set(berg.x, 0, berg.z);
    this.berg.mesh.rotation.y = 0.4 + t * 0.00004;

    this.crowd.update(t, this.wall, main.matrixWorld, isWhole, f.power);
    this.leap.update(t, this.wall, main.matrixWorld);
    const { berth } = this.leap.plan;
    this.carpathia.update(
      shot.isLater && this.leap.isOn
        ? clamp01((t - RESCUE.from) / (RESCUE.to - RESCUE.from))
        : null,
      berth.x,
      berth.z,
      this.wall
    );
    for (const model of [this.whole, this.split])
      this.crowd.boats.forEach((b, i) => {
        if (b.isOut) model.handles.boats.hide(i);
        else model.handles.boats.stow(i);
      });
    this.debris.mesh.visible = t > broke - 1 && !deep;
    if (this.debris.mesh.visible) this.debris.update(t, this.wall);

    const lamp = this.lamps.geometry.attributes.position as BufferAttribute;
    this.crowd.lanterns.forEach((l, i) => lamp.setXYZ(i, l.x, l.y, l.z));
    this.v.set(86, 48, 0).applyMatrix4(main.matrixWorld);
    lamp.setXYZ(
      20,
      this.v.x,
      isWhole && f.power > 0.1 ? this.v.y : -999,
      this.v.z
    );
    for (let i = 21; i < 24; i += 1) lamp.setXYZ(i, 0, -999, 0);
    lamp.needsUpdate = true;
    this.lamps.visible = !deep;

    // Her light in the haze: nine lamps along her, dimmed by the sea.
    this.post.air.forEach((a, i) => {
      this.v
        .set(mix(-84, 74, i / (AIR_LAMPS - 1)), 25, 0)
        .applyMatrix4(main.matrixWorld);
      a.set(
        this.v.x,
        this.v.y,
        this.v.z,
        deep ? 0 : mix(0.3, 1, clamp01(this.v.y / 5 + 0.5))
      );
    });
  }

  private poseFunnels(t: number, isWhole: boolean): void {
    [this.whole, this.split].forEach((model, k) => {
      model.handles.funnels.forEach((g, i) => {
        const e = this.events.find(
          (x) => x.kind === "funnel-falls" && x.index === i
        );
        const at = this.funnelAt[k][i];
        const s = e ? t - e.t : -1;
        g.quaternion.copy(at.q);
        g.position.copy(at.p);
        g.visible = s < FUNNEL_FALL_S + 9;
        const guys = model.handles.funnelGuys[i];
        if (guys) guys.visible = s < 0.25;
        if (s <= 0 || (k === 0) !== isWhole) return;
        // Its foot gives way; it goes over to starboard and a little forward.
        const u = Math.min(1, s / FUNNEL_FALL_S);
        const a = 1.72 * u * u * (0.6 + 0.4 * u);
        this.v.set(1, 0, -0.24).normalize();
        g.quaternion.premultiply(new Quaternion().setFromAxisAngle(this.v, a));
        g.position.y -= 2.4 * u * u;
        g.position.z += 5 * u * u;
        const sink = Math.max(0, s - FUNNEL_FALL_S);
        g.position.y -= sink * sink * 0.32 + sink * 0.7;
      });
    });
  }

  private poseRocket(t: number): void {
    const { shared } = this;
    shared.uFlash.value.setRGB(0, 0, 0);
    for (const e of this.events) {
      if (e.kind !== "rocket") continue;
      const s = t - e.t;
      if (s < 0 || s > 14) continue;
      const u = clamp01(s / ROCKET_UP_S);
      this.rocketAt.set(
        this.home.x + 62 + u * 16,
        34 + 98 * (1 - (1 - u) * (1 - u)),
        this.home.z + 12 + u * 22
      );
      if (s < ROCKET_UP_S) {
        shared.uFlashPos.value.copy(this.rocketAt);
        shared.uFlash.value.setRGB(0.12, 0.07, 0.03);
        continue;
      }
      const b = s - ROCKET_UP_S;
      const k = 3.4 * Math.exp(-b * 5) + 2.1 * Math.exp(-b * 0.4);
      shared.uFlashPos.value.copy(this.rocketAt).setY(this.rocketAt.y - b * 5);
      shared.uFlash.value.setRGB(0.86 * k, 0.94 * k, 1.05 * k);
    }
  }

  private seaX(): number {
    return this.home.x;
  }
  private seaZ(): number {
    return this.home.z;
  }

  /** How many to let go this step, for a rate a second. */
  private due(key: string, perS: number, dt: number): number {
    const n = (this.spill.get(key) ?? 0) + perS * dt;
    const k = Math.floor(n);
    this.spill.set(key, n - k);
    return Math.min(k, 90);
  }

  /** Steps the water, steam and spray. */
  private advance(dt: number, isPlaying: boolean): void {
    if (!(dt > 0)) return;
    this.wall += dt;
    this.shared.uTime.value = this.wall;
    const splats: Splat[] = [];
    const t = this.moment.t;
    if (t < 9370) this.sea.centre(this.seaX(), this.seaZ(), false);
    this.emit(dt, isPlaying ? this.rate : 0, splats);
    this.puffs.step(dt);
    this.shake *= Math.exp(-dt * 1.4);
    if (t >= 9370) return;
    this.owed = Math.min(this.owed + dt, 0.1);
    while (this.owed >= STEP_S) {
      this.owed -= STEP_S;
      // More pushes than the shader takes: a fresh handful each step.
      const pick: Splat[] = [];
      if (splats.length <= MAX_SPLATS) pick.push(...splats);
      else {
        const more = splats.length / MAX_SPLATS;
        for (let i = 0; i < MAX_SPLATS; i += 1) {
          const s = splats[Math.floor(this.rand() * splats.length)];
          pick.push({
            ...s,
            push: s.push * more,
            foam: s.foam * more,
            churn: s.churn * more,
          });
        }
      }
      this.sea.step(this.gl, STEP_S, pick);
    }
  }

  private puff(p: Partial<Puff> & Pick<Puff, "x" | "y" | "z">): void {
    this.puffs.add({
      vx: 0,
      vy: 0,
      vz: 0,
      life: 3,
      size: 1,
      grow: 0,
      r: 1,
      g: 1,
      b: 1,
      alpha: 0.5,
      glow: 0,
      gravity: 0,
      drag: 0.4,
      ...p,
    });
  }

  private emit(dt: number, rate: number, splats: Splat[]): void {
    const r = this.rand;
    const f = this.frame;
    const t = f.t;
    const isWhole = f.bodies[0].part === "whole";

    const jit = (a: number) => (r() - 0.5) * 2 * a;
    const model = isWhole ? this.whole : this.split;
    const mats = f.bodies.map((b) =>
      isWhole
        ? this.whole.handles.whole.matrixWorld
        : this.split.handles[b.part].matrixWorld
    );

    // ---- steam and smoke at the funnels
    const steam = t > 600 && t < 3000;
    for (let i = 0; i < 3; i += 1) {
      const g = model.handles.funnels[i];
      const fell = this.events.find(
        (e) => e.kind === "funnel-falls" && e.index === i
      );
      if (fell && t > fell.t) continue;
      const top = titanic.funnels[i].topZ - titanic.funnels[i].baseZ;
      const n = this.due(`steam${i}`, steam ? 95 : t < 9230 ? 7 : 0, dt);
      for (let k = 0; k < n; k += 1) {
        this.v
          .set(
            jit(steam ? 0.7 : 2) + (steam ? 3 : 0),
            top + 0.5,
            jit(steam ? 0.7 : 1.6)
          )
          .applyMatrix4(g.matrixWorld);
        if (this.v.y < 2) continue;
        this.puff(
          steam
            ? {
                x: this.v.x,
                y: this.v.y,
                z: this.v.z,
                vx: jit(2.4) - 1,
                vy: 23 + r() * 9,
                vz: jit(2.4),
                life: 4 + r() * 3.5,
                size: 0.9,
                grow: 3.3 + r(),
                alpha: 0.42,
                drag: 0.55,
                wind: -2.6,
                r: 1.5,
                g: 1.5,
                b: 1.55,
              }
            : {
                x: this.v.x,
                y: this.v.y,
                z: this.v.z,
                vx: jit(0.6),
                vy: 2.2 + r(),
                vz: jit(0.6),
                life: 9 + r() * 6,
                size: 1.8,
                grow: 1.1,
                alpha: 0.2,
                drag: 0.15,
                wind: -1.8,
                r: 0.3,
                g: 0.28,
                b: 0.28,
              }
        );
      }
    }

    // ---- water off the pumps, falling down her side
    if (t < 9100 && isWhole) {
      for (const [x, z] of [
        [-14, 14.2],
        [22, 14.2],
      ] as const) {
        const n = this.due(`pump${x}`, 34, dt);
        for (let k = 0; k < n; k += 1) {
          this.v.set(x + jit(0.2), 13.6, z).applyMatrix4(mats[0]);
          if (this.v.y > 0.6)
            this.puff({
              x: this.v.x,
              y: this.v.y,
              z: this.v.z,
              vx: jit(0.3),
              vy: 0.4,
              vz: 2.4 + r(),
              life: 2.4,
              size: 0.16,
              grow: 0.35,
              alpha: 0.5,
              gravity: 9.8,
              drag: 0.1,
              sea: "above",
              streak: 0.05,
            });
        }
        this.v.set(x, 0, z + 4).applyMatrix4(mats[0]);
        splats.push({
          x: this.v.x,
          z: this.v.z,
          r: 1.7,
          push: -5 + jit(9),
          foam: 0.5,
          churn: 0.4,
        });
      }
    }

    // ---- rockets
    for (const e of this.events) {
      if (e.kind !== "rocket") continue;
      const s = t - e.t;
      if (s > 0 && s < ROCKET_UP_S && rate > 0) {
        const n = this.due("rocket", 150, dt);
        for (let k = 0; k < n; k += 1)
          this.puff({
            x: this.rocketAt.x + jit(0.3),
            y: this.rocketAt.y - r() * 4,
            z: this.rocketAt.z + jit(0.3),
            vx: jit(1.4),
            vy: -6 - r() * 12,
            vz: jit(1.4),
            life: 0.5 + r() * 0.8,
            size: 0.24,
            glow: 1,
            r: 14,
            g: 7,
            b: 2.4,
            alpha: 1,
            gravity: 4,
            streak: 0.03,
          });
      }
      if (
        this.lastT < e.t + ROCKET_UP_S &&
        t >= e.t + ROCKET_UP_S &&
        rate > 0
      ) {
        for (let k = 0; k < 150; k += 1) {
          const a = r() * 6.283;
          const c = r() * 2 - 1;
          const v = 26 + r() * 16;
          const q = Math.sqrt(1 - c * c) * v;
          this.puff({
            x: this.rocketAt.x,
            y: this.rocketAt.y,
            z: this.rocketAt.z,
            vx: Math.cos(a) * q,
            vy: c * v + 5,
            vz: Math.sin(a) * q,
            life: 3.5 + r() * 4,
            size: 0.62 + r() * 0.5,
            glow: 1,
            r: 13,
            g: 15,
            b: 18,
            alpha: 1,
            gravity: 3.4,
            drag: 0.9,
            streak: 0.05,
          });
        }
        for (let k = 0; k < 26; k += 1)
          this.puff({
            x: this.rocketAt.x + jit(5),
            y: this.rocketAt.y + jit(5),
            z: this.rocketAt.z + jit(5),
            vx: jit(5),
            vy: jit(4),
            vz: jit(5),
            life: 8,
            size: 5,
            grow: 2.4,
            alpha: 0.16,
            drag: 0.7,
            wind: -1.5,
          });
      }
    }

    // ---- people going in, feet first and every other way
    if (t > this.lastT && t < 9370) {
      let heard = 0;
      this.leap.hits(this.lastT, t, (o, x, z) => {
        const hard = Math.min(1.6, 0.5 + o.p0.y / 22);
        splats.push({ x, z, r: 1.5, push: -26 * hard, foam: 1.6, churn: 1.2 });
        splats.push({ x, z, r: 2.6, push: 12 * hard, foam: 0.5, churn: 0.4 });
        this.spray(x, z, 3 + 2.4 * hard, 7, Math.sign(o.v0.z) * 0.3);
        if (!this.isPreRoll && heard < 2) {
          heard += 1;
          this.onSplash?.(
            this.v2.set(x, 0, z).distanceTo(this.camera.position)
          );
        }
      });
    }

    // ---- where she meets the sea
    f.bodies.forEach((b, i) => {
      const m = mats[i];
      const next = this.ahead.bodies.find((x) => x.part === b.part);
      const from = b.part === "bow" ? this.breakX : -136;
      const to = b.part === "stern" ? this.breakX : 128;
      const n = 18;
      let lastY = NaN;
      let deepest = Infinity;
      let shallow = -Infinity;
      for (let k = 0; k <= n; k += 1) {
        const x = mix(from, to, k / n);
        const inBridge = x > -80 && x < 72;
        const deck = 19.66 + sheerAt(x) + (inBridge ? 8.5 : 2.6);
        const half =
          14.1 *
          Math.pow(clamp01(1 - Math.pow(Math.abs(x + 4) / 136, 3.4)), 0.6);
        this.v.set(x, deck, 0).applyMatrix4(m);
        const y = this.v.y;
        // Her speed there: this point now and half a second on.
        let dy = 0;
        if (next) {
          const sp = Math.sin(b.pitch);
          const sq = Math.sin(next.pitch);
          dy = (next.z - b.z - x * (sq - sp)) * 2 * rate;
        }
        deepest = Math.min(deepest, y);
        shallow = Math.max(shallow, y);
        const px = this.v.x;
        const pz = this.v.z;
        this.v2.set(x, 4, 0).applyMatrix4(m);
        const isIn = y > 0 && this.v2.y < 0;
        const hard = Math.min(9, Math.abs(dy));
        if (isIn) {
          for (const sd of [-1, 1]) {
            // The hull through the surface: a push as she drops or lifts.
            if (hard > 0.25)
              splats.push({
                x: px + jit(5),
                z: pz + sd * (half + 1.5 + r() * 2),
                r: 4 + hard * 0.5,
                push: dy * 0.7 + jit(hard * 7),
                foam: hard * 0.22,
                churn: hard * 0.22,
              });
            else if (r() < 0.2)
              splats.push({
                x: px + jit(6),
                z: pz + sd * (half + 0.8),
                r: 2.2,
                push: jit(1.6),
                foam: 0.02,
                churn: 0.01,
              });
            if (hard > 1.2 && r() < hard * dt * 9)
              this.spray(
                px + jit(6),
                pz + sd * (half + 1.5),
                Math.min(15, 3 + hard * 1.9),
                3,
                sd
              );
          }
        }
        // The sea running over her deck edge: white water, all the time.
        if (k > 0 && lastY * y < 0 && this.wall > 0) {
          const step = (to - from) / n;
          const u = lastY / (lastY - y);
          const cx = x - step + step * u;
          const strong = 0.5 + Math.min(4, hard * 0.8);
          for (let q = 0; q < 7; q += 1) {
            this.v2
              .set(cx + jit(7), deck - r() * 4, jit(half + 1))
              .applyMatrix4(m);
            splats.push({
              x: this.v2.x,
              z: this.v2.z,
              r: 2.2 + r() * 2.5,
              push: jit(13 * strong),
              foam: 0.42 * strong,
              churn: 0.32 * strong,
            });
          }
          const c = this.due(`edge${i}`, rate > 0 ? 26 * strong : 5, dt);
          for (let q = 0; q < c; q += 1) {
            this.v2.set(cx + jit(5), deck, jit(half + 0.5)).applyMatrix4(m);
            this.spray(this.v2.x, this.v2.z, 1.8 + strong * 1.1, 1, 0);
          }
        }
        lastY = y;
      }
      // All of this half under: her air comes boiling up over her.
      if (
        shallow < 0 &&
        shallow > -260 &&
        t < 9370 &&
        !this.moment.shot.isLater
      ) {
        const k = Math.exp(shallow / 70) * (rate > 0 ? 1 : 0.4);
        this.v2.set((from + to) / 2, 15, 0).applyMatrix4(m);
        for (let q = 0; q < 14; q += 1)
          splats.push({
            x: this.v2.x + jit(34),
            z: this.v2.z + jit(17),
            r: 3 + r() * 5,
            push: (r() * 40 - 18) * k,
            foam: 2.2 * k,
            churn: 2 * k,
          });
        const c = this.due(`boil${i}`, 130 * k, dt);
        for (let q = 0; q < c; q += 1)
          this.spray(
            this.v2.x + jit(30),
            this.v2.z + jit(14),
            3 + 5 * k * r(),
            1,
            0
          );
      }
      // Bubbles streaming off what is under, for the shots from below.
      if (deepest < -4 && this.camera.position.y < 0) {
        const c = this.due(`air${i}`, t > 9370 ? 260 : 130, dt);
        for (let q = 0; q < c; q += 1) {
          const x = t > 9370 ? mix(from, to, r()) : mix(35, 124, r());
          const inBridge = x < 72;
          this.v2
            .set(x, (inBridge ? 28 : 21) - r() * 10, jit(13))
            .applyMatrix4(m);
          if (this.v2.y > -0.5) continue;
          this.puff({
            x: this.v2.x,
            y: this.v2.y,
            z: this.v2.z,
            vx: jit(0.7),
            vy: 1.5 + r() * 3,
            vz: jit(0.7),
            life: 3 + r() * 4,
            size: 0.05 + r() * r() * 0.28,
            grow: 0.05,
            alpha: 0.5,
            gravity: -0.6,
            drag: 0.5,
            sea: "below",
            r: 2.2,
            g: 2.4,
            b: 2.4,
          });
        }
      }
    });

    // ---- a funnel comes down
    model.handles.funnels.forEach((g, i) => {
      const e = this.events.find(
        (x) => x.kind === "funnel-falls" && x.index === i
      );
      const s = e ? t - e.t : -1;
      if (s > 0 && s < 1.6) {
        const n = this.due(`soot${i}`, 90, dt);
        for (let k = 0; k < n; k += 1) {
          this.v.set(jit(4), r() * 3, jit(3)).applyMatrix4(g.matrixWorld);
          this.puff({
            x: this.v.x,
            y: Math.max(0.5, this.v.y),
            z: this.v.z,
            vx: jit(3),
            vy: 2 + r() * 4,
            vz: jit(3),
            life: 4 + r() * 3,
            size: 1.4,
            grow: 1.8,
            alpha: 0.42,
            r: 0.4,
            g: 0.36,
            b: 0.34,
            drag: 0.9,
          });
          if (r() < 0.4) this.spark(this.v.x, this.v.y, this.v.z, 9);
        }
      }
      if (s > FUNNEL_FALL_S - 1.3 && s < FUNNEL_FALL_S + 1.6) {
        for (let k = 0; k < 6; k += 1) {
          this.v.set(jit(3), r() * 24, 0).applyMatrix4(g.matrixWorld);
          if (this.v.y > 3) continue;
          splats.push({
            x: this.v.x,
            z: this.v.z,
            r: 4 + r() * 3,
            push: s < FUNNEL_FALL_S ? -46 : 40 * r(),
            foam: 3,
            churn: 3,
          });
          if (rate > 0)
            this.spray(
              this.v.x + jit(3),
              this.v.z + jit(4),
              11 + r() * 7,
              3,
              0
            );
          this.shake = Math.max(this.shake, 0.5);
        }
      }
    });

    // ---- the break
    const since = t - (this.track.brokeAtT ?? 9240);
    if (since > -2 && since < 14) {
      const half = isWhole
        ? this.whole.handles.whole
        : this.split.handles.stern;
      const n = this.due(
        "break",
        since < 0 ? 110 : 300 * Math.exp(-since * 0.16),
        dt
      );
      for (let k = 0; k < n; k += 1) {
        this.v
          .set(this.breakX + jit(4), 6 + r() * 24, jit(13.5))
          .applyMatrix4(half.matrixWorld);
        if (this.v.y < 0.5) this.v.y = 0.5 + r() * 2;
        const kind = r();
        if (kind < 0.72) this.spark(this.v.x, this.v.y, this.v.z, 13);
        else if (kind < 0.86)
          this.puff({
            x: this.v.x,
            y: this.v.y,
            z: this.v.z,
            vx: jit(5),
            vy: 3 + r() * 8,
            vz: jit(8),
            life: 4 + r() * 4,
            size: 1 + r() * 2,
            grow: 1.5 + r() * 2.5,
            alpha: 0.24,
            r: 0.32,
            g: 0.29,
            b: 0.28,
            drag: 0.8,
            wind: -1,
          });
        else
          this.puff({
            x: this.v.x,
            y: this.v.y,
            z: this.v.z,
            vx: jit(5),
            vy: 5 + r() * 12,
            vz: jit(8),
            life: 3 + r() * 3,
            size: 0.8 + r() * 1.6,
            grow: 1.6 + r() * 3,
            alpha: 0.2,
            drag: 0.9,
            wind: -1,
            r: 1.4,
            g: 1.4,
            b: 1.4,
          });
      }
      if (since > 0.4 && since < 11)
        // The sea rushing into both halves, thrown up between them.
        for (let k = 0; k < 8; k += 1) {
          this.v
            .set(this.breakX + jit(7), 6, jit(17))
            .applyMatrix4(half.matrixWorld);
          splats.push({
            x: this.v.x,
            z: this.v.z,
            r: 3 + r() * 4,
            push: jit(20),
            foam: 0.6,
            churn: 0.9,
          });
          if (rate > 0 && r() < 0.35)
            this.spray(this.v.x, this.v.z, 6 + r() * 9, 2, 0);
        }
      if (since > 0 && since < 3) this.shake = Math.max(this.shake, 0.9);
    }

    // ---- the deep: snow in the lamps, and the mud when she lands
    if (t > 9370) {
      const n = this.due("snow", 420, dt);
      const c = this.camera.position;
      for (let k = 0; k < n; k += 1)
        this.puff({
          x: c.x + jit(45),
          y: c.y + jit(32),
          z: c.z + jit(45),
          vx: jit(0.3),
          vy: jit(0.3),
          vz: jit(0.3),
          life: 1.6,
          size: 0.035 + r() * 0.05,
          glow: 1,
          r: 0.22,
          g: 0.3,
          b: 0.33,
          alpha: 1,
        });
      const land = this.events.find((e) => e.kind === "bow-lands");
      const s = land ? t - land.t : -1;
      const bow = f.bodies.findIndex((b) => b.part === "bow");
      if (s > -0.3 && s < 9 && bow >= 0) {
        const m2 = this.due("mud", s < 2 ? 260 : 50, dt);
        for (let k = 0; k < m2; k += 1) {
          const x = mix(this.breakX, 128, r());
          this.v.set(x, 2, 0).applyMatrix4(mats[bow]);
          const a = r() * 6.283;
          const v = 6 + r() * 24;
          this.puff({
            x: this.v.x + Math.cos(a) * 6,
            y: -titanic.seaDepthM + 1.5 + r() * 4,
            z: this.v.z + Math.sin(a) * 15,
            vx: Math.cos(a) * v,
            vy: 1 + r() * 5,
            vz: Math.sin(a) * v,
            life: 7 + r() * 6,
            size: 2 + r() * 4,
            grow: 2 + r() * 3,
            alpha: 0.26,
            drag: 0.75,
            glow: 0,
            r: 1.5,
            g: 1.3,
            b: 1.05,
          });
        }
        if (s < 0.6) this.shake = Math.max(this.shake, 0.8);
      }
    }
  }

  private spark(x: number, y: number, z: number, v: number): void {
    const r = this.rand;
    this.puff({
      x,
      y,
      z,
      vx: (r() - 0.5) * v * 1.6,
      vy: r() * v,
      vz: (r() - 0.5) * v * 1.6,
      life: 0.5 + r() * 1.5,
      size: 0.09 + r() * 0.08,
      glow: 1,
      r: 34,
      g: 15,
      b: 4,
      alpha: 1,
      gravity: 9.8,
      drag: 0.3,
      sea: "above",
      streak: 0.035,
    });
  }

  /** A burst of white water, thrown up. */
  private spray(
    x: number,
    z: number,
    up: number,
    n: number,
    side: number
  ): void {
    const r = this.rand;
    for (let k = 0; k < n; k += 1) {
      const v = up * (0.45 + r() * 0.75);
      this.puff({
        x: x + (r() - 0.5) * 3,
        y: 0.2,
        z: z + (r() - 0.5) * 3,
        vx: (r() - 0.5) * up * 0.6,
        vy: v,
        vz: (r() - 0.5) * up * 0.6 + side * up * 0.35,
        life: 0.8 + (v / 9.8) * 2,
        size: 0.2 + r() * 0.3 + up * 0.03,
        grow: 0.5 + up * 0.13 * r(),
        alpha: 0.12 + r() * 0.2,
        streak: r() < 0.5 ? 0.09 : 0,
        gravity: 9.8,
        drag: 0.25,
        sea: "above",
        r: 1.5,
        g: 1.55,
        b: 1.6,
      });
    }
  }

  private aim(m: FilmMoment): void {
    const { view, camera } = this;
    const isWhole = this.frame.bodies[0].part === "whole";
    const input: ShotInput = {
      u: m.u,
      t: m.t,
      home: this.home,
      place: (x, y, z, part) => {
        const g =
          isWhole || !part
            ? isWhole
              ? this.whole.handles.whole
              : this.split.handles.stern
            : this.split.handles[part];
        return new Vector3(x, y, z).applyMatrix4(g.matrixWorld);
      },
      boat: (i) => this.crowd.boats[i].position,
      fetch: (i) => this.leap.plan.boats[i],
      berth: this.leap.isOn ? this.leap.plan.berth : null,
    };
    m.shot.view(input, view);
    if (this.orbit) {
      const o = this.orbit;
      const c = Math.cos(o.pitch) * o.dist;
      view.pos.set(
        view.look.x + Math.cos(o.yaw) * c,
        view.look.y + Math.sin(o.pitch) * o.dist,
        view.look.z + Math.sin(o.yaw) * c
      );
      view.shake = 0;
    }
    const w = this.wall;
    const h = view.shake;
    camera.position.copy(view.pos);
    camera.position.x +=
      (Math.sin(w * 0.71) + Math.sin(w * 1.63 + 1) * 0.5) * h;
    camera.position.y +=
      (Math.sin(w * 0.53 + 2) + Math.sin(w * 1.27) * 0.4) * h;
    const k = this.shake * this.shake;
    camera.position.x += Math.sin(w * 47) * k * 0.22;
    camera.position.y += Math.sin(w * 39 + 1) * k * 0.28;
    if (view.pos.y > 0 && camera.position.y < 0.6) camera.position.y = 0.6;
    camera.up.set(0, 1, 0);
    camera.lookAt(view.look);
    const near = camera.position.y < -100 ? 1 : 0.8;
    // Narrow screens keep the width of the shot.
    const fov =
      camera.aspect >= 1.5
        ? view.fov
        : (2 *
            Math.atan(
              (Math.tan((view.fov * Math.PI) / 360) * 1.5) /
                Math.max(0.62, camera.aspect)
            ) *
            180) /
          Math.PI;
    const lens = Math.min(88, fov);
    if (camera.fov !== lens || camera.near !== near) {
      camera.fov = lens;
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    // A cut dips to black.
    const edge = Math.min(m.into, m.shot.dur - m.into);
    this.post.fade.value = smooth(0, 0.35, edge);
  }

  /** The present view as an orbit about what it looks at. */
  orbitFromView(): OrbitView {
    const d = this.v.copy(this.camera.position).sub(this.view.look);
    const dist = Math.max(1, d.length());
    return { yaw: Math.atan2(d.z, d.x), pitch: Math.asin(d.y / dist), dist };
  }

  private draw(): void {
    const { gl, camera } = this;
    const c = camera.position;
    this.sky.update(c.x, c.y, c.z, c.y < 0);
    this.puffs.sort(camera);
    if (this.sea.group.visible) this.sea.mirror(gl, this.scene, camera);
    gl.setRenderTarget(this.post.target);
    gl.clear();
    gl.render(this.scene, camera);
    this.post.render(gl, camera);
  }

  /** `isLast`: the canvas goes too, so its context is given back now. */
  dispose(isLast = false): void {
    this.whole.dispose();
    this.split.dispose();
    for (const m of this.copies) m.dispose();
    for (const i of this.insides) i.dispose();
    for (const d of [
      this.crowd,
      this.leap,
      this.carpathia,
      this.debris,
      this.berg,
      this.floor,
      this.puffs,
      this.sea,
      this.sky,
      this.post,
    ])
      d.dispose();
    this.shared.uNoise.value.dispose();
    this.lamps.geometry.dispose();
    (this.lamps.material as ShaderMaterial).dispose();
    this.gl.dispose();
    if (isLast) this.gl.forceContextLoss();
  }
}
