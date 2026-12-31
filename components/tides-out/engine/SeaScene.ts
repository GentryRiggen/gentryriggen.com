import {
  BufferGeometry,
  CircleGeometry,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  FogExp2,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  Scene,
  ShaderMaterial,
  Shape,
  SpotLight,
  Vector3,
  Vector4,
  type DataTexture,
  type Object3D,
  type WebGLRenderer,
} from "three";
import { Zoo, type Creature } from "@/components/shipwreck/unplug/creatures";
import type { SecretId } from "@/lib/tides-out/ids";
import type { LandmarkId, PropId } from "@/lib/tides-out/landmarks";
import { roadAt } from "@/lib/tides-out/drive";
import { dice, ease, TURN } from "@/lib/tides-out/math";
import { REGION_IDS, REGIONS, zoneAt } from "@/lib/tides-out/regions";
import { ZOO_R, type ZooId } from "@/lib/tides-out/seas";
import type { Item, Session } from "@/lib/tides-out/session";
import type { World } from "@/lib/tides-out/world";
import { AIR, shadeMaterial } from "./air";
import { PiecesView } from "./pieces";
import { SHIP } from "@/lib/tides-out/titanic/ship";
import { Park } from "./park";
import { roadPost, roadPosts, roadSigns } from "./roadside";
import { Crowd, Shoal } from "./crowd";
import type { Specks } from "./fx";
import { makeLand, type Land } from "./land";
import { LOOKS, Mood, type SeaLook } from "./look";
import {
  buildItem,
  buildLandmark,
  buildProp,
  buildTopper,
  type Model,
} from "./models";
import { Scatter } from "./scatter";
import { makeSky, type Sky } from "./sky";
import type { Stock } from "./stock";
import { makeSeaWater, type Sea } from "./water";

/** Weeds bend; the rest stand still. */
const WEEDS: readonly PropId[] = ["kelp", "glowkelp", "tubeworm", "fancoral"];

const NOTHING = new Matrix4().makeScale(0, 0, 0);
const PALE = new Color(0xfff3dc);

const WANT = new Float32Array(REGIONS);
/** Dots across the sun's shadow. */
const SHADE = 2048;

/** One world, as it is drawn, with all that moves in it but the buggy. */
export class SeaScene {
  readonly scene = new Scene();
  readonly look: SeaLook;
  /** The light where she is. */
  readonly mood: Mood;
  readonly park: Park | null = null;
  readonly sun: DirectionalLight;
  private readonly fill: HemisphereLight;
  private readonly share = new Float32Array(REGIONS);
  private readonly baked = new Float32Array(REGIONS);
  private sinceBake = 9;
  private wasTinted = false;
  private readonly sky: Sky;
  private readonly land: Land;
  private readonly sea: Sea;
  private readonly uniforms;
  private readonly zoo = new Zoo();
  private readonly creatures: { c: Creature; at: Vector3; r: number }[] = [];
  private readonly crowds: Crowd[] = [];
  private readonly bin: { dispose(): void }[] = [];
  private readonly items: Record<Item["kind"], Shoal>;
  private readonly ponds: Shoal;
  private readonly patches: Shoal;
  private readonly scatter: Scatter;
  private readonly secrets = new Map<SecretId, Object3D>();
  private readonly pieces: PiecesView | null = null;
  private readonly lamp: SpotLight | null = null;
  private readonly mist = new Color();
  private seen = 0;
  /** How big she is. */
  size = 1;
  /** 0 to 1: the whirl of the plug hole. */
  whirl = 0;

  constructor(
    readonly world: World,
    private readonly stock: Stock,
    private readonly specks: Specks,
    noise: DataTexture,
    renderer: WebGLRenderer,
    font: string
  ) {
    const { scene } = this;
    const look = LOOKS[world.sea.id];
    this.look = look;
    const { open } = world;
    this.mood = open ? new Mood() : new Mood([world.sea.id]);
    this.share[0] = 1;
    this.baked[0] = 1;
    this.mood.mix(this.share);
    const { mood } = this;
    this.sky = makeSky(mood, noise, renderer);
    scene.add(this.sky.mesh);
    scene.environment = this.sky.env;
    scene.environmentIntensity = 0.75;
    scene.fog = new FogExp2(look.horizon, look.haze);
    this.fill = new HemisphereLight(look.sky, look.floor, look.skyPower);
    scene.add(this.fill);
    this.sun = new DirectionalLight(look.sun, look.sunPower);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(SHADE, SHADE);
    this.sun.shadow.radius = 2.4;
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -88;
    c.right = c.top = 88;
    c.near = 20;
    c.far = 520;
    this.sun.shadow.bias = -0.0002;
    this.sun.shadow.normalBias = 0.08;
    scene.add(this.sun, this.sun.target);

    this.uniforms = {
      uNoise: { value: noise },
      uTime: { value: 0 },
      uLevel: { value: -40 },
      uPing: { value: new Vector4(0, 0, 0, 0) },
    };
    this.land = makeLand(
      world,
      open ? REGION_IDS.map((id) => LOOKS[id]) : [look],
      this.uniforms
    );
    scene.add(this.land.group);
    this.scatter = this.keep(
      new Scatter(
        world,
        open ? REGION_IDS.map((id) => LOOKS[id]) : [look],
        noise,
        stock.near
      )
    );
    scene.add(this.scatter.group);
    const shared = {
      noise,
      map: this.land.map,
      frame: this.land.frame,
      sun: mood.sunWay,
    };
    this.sea = makeSeaWater(look, shared);
    scene.add(this.sea.mesh);

    if (open || look.night > 0.5) {
      const lamp = new SpotLight(0xfff0c8, 5200, 170, 0.62, 0.7, 1.55);
      scene.add(lamp, lamp.target);
      this.lamp = lamp;
    }

    for (const m of world.marks) {
      const at = new Vector3(m.x, m.foot, m.z);
      if (m.id in ZOO_R) {
        const c2 = this.zoo.make(m.id as ZooId);
        c2.root.position.copy(at);
        c2.root.rotation.y = -m.yaw + Math.PI / 2;
        scene.add(c2.root);
        this.creatures.push({ c: c2, at, r: m.r });
        continue;
      }
      const id = m.id as LandmarkId;
      this.stand(stock.get(id, buildLandmark[id]), m.x, m.foot, m.z, m.yaw);
    }
    if (world.hole) {
      this.stand(stock.get("plugrim", buildLandmark.plugrim), 0, 0, 0, 2.3);
      const dark = new Mesh(
        this.keep(new CircleGeometry(world.hole.r + 1, 40).rotateX(-1.5708)),
        this.keep(new MeshBasicMaterial({ color: 0x020507, fog: false }))
      );
      dark.position.y = -34;
      scene.add(dark);
    }

    const lots = new Map<PropId, World["props"][number][]>();
    for (const p of world.props) {
      const list = lots.get(p.id);
      if (list) list.push(p);
      else lots.set(p.id, [p]);
    }
    if (open) {
      this.park = this.keep(new Park(world, stock, specks, font));
      scene.add(this.park.group);
      // Beside the sand road: markers, and an arrow at each fork.
      this.crowd(stock.get("roadpost", roadPost), roadPosts(world, open.road));
      this.stand(
        stock.get("roadsigns", () => roadSigns(world, open.road)),
        0,
        0,
        0,
        0
      );
    }
    for (const [id, list] of lots) {
      const isWeed = WEEDS.includes(id);
      this.crowd(
        stock.get(id, buildProp[id]),
        list.map((p) => ({
          ...p,
          y: world.ground(p.x, p.z) - 0.15 * p.size,
          of: p,
        })),
        isWeed ? stock.weed : stock.dull,
        isWeed ? stock.weedGlow : stock.glow
      );
    }
    const shade = new InstancedMesh(
      this.keep(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2)),
      this.keep(shadeMaterial()),
      world.props.length
    );
    world.props.forEach((p, i) => {
      const { body } = stock.get(p.id, buildProp[p.id]);
      if (!body.boundingBox) body.computeBoundingBox();
      const { min, max } = body.boundingBox!;
      const wide = Math.min(max.x - min.x, max.z - min.z) * 0.5 * p.size;
      const g = (x: number, z: number) => world.ground(p.x + x, p.z + z);
      const up = new Vector3(g(-1, 0) - g(1, 0), 2, g(0, -1) - g(0, 1));
      this.shades.push(
        new Matrix4().compose(
          new Vector3(p.x, g(0, 0) + 0.06, p.z),
          new Quaternion().setFromUnitVectors(
            new Vector3(0, 1, 0),
            up.normalize()
          ),
          new Vector3().setScalar(Math.min(9, 0.7 + wide * 1.25))
        )
      );
      shade.setMatrixAt(i, this.shades[i]);
    });
    this.shade = shade;
    shade.frustumCulled = false;
    shade.renderOrder = 1;
    scene.add(this.keep(shade));
    for (const isSteep of [false, true]) {
      const list = world.kickers.filter((k) => k.isSteep === isSteep);
      const id = isSteep ? "kicker" : "driftramp";
      if (list.length > 0)
        this.crowd(
          stock.get(id, buildItem[id]),
          list.map((k) => ({ ...k, y: world.ground(k.x, k.z), size: 1 }))
        );
    }
    if (world.pads.length > 0)
      this.crowd(
        stock.get("boostpad", buildItem.boostpad),
        world.pads.map((p) => ({
          ...p,
          y: world.ground(p.x, p.z) + 0.05,
          size: 1,
        }))
      );
    if (world.spouts.length > 0)
      this.crowd(
        stock.get("geyser", buildLandmark.geyser),
        world.spouts.map((p) => ({
          x: p.x,
          y: world.ground(p.x, p.z) - 0.1,
          z: p.z,
          yaw: p.x,
          size: 1,
        }))
      );

    const shoal = (id: Item["kind"], most: number) => {
      const { body } = stock.get(id, buildItem[id]);
      const s = new Shoal(body, stock.gold, most).into(scene);
      this.keep(s.mesh);
      return s;
    };
    this.items = { coin: shoal("coin", 80), goldbar: shoal("goldbar", 8) };
    this.ponds = new Shoal(
      this.keep(new RingGeometry(0.01, 1.15, 40, 5).rotateX(-Math.PI / 2)),
      this.keep(pondMaterial(look, this.uniforms.uTime)),
      26,
      false
    ).into(scene);
    this.ponds.mesh.receiveShadow = true;
    this.ponds.mesh.renderOrder = 2;
    this.keep(this.ponds.mesh);

    this.patches = new Shoal(
      this.keep(new PlaneGeometry(13.5, 10).rotateX(-Math.PI / 2)),
      this.keep(patchMaterial()),
      9,
      false
    ).into(scene);
    this.patches.mesh.renderOrder = 2;
    this.keep(this.patches.mesh);

    const roll = dice(0.37 + world.sea.name.length / 31);
    for (const s of world.secrets) {
      const g = new Group();
      this.stand(
        stock.get(`top-${s.id}`, buildTopper[s.id]),
        0,
        -0.7,
        0,
        0,
        g,
        stock.shiny
      );
      g.position.set(s.x, world.ground(s.x, s.z), s.z);
      g.rotation.set(0.35 * (roll() - 0.5), roll() * TURN, 0.42);
      scene.add(g);
      this.secrets.set(s.id, g);
    }
    if (open) {
      this.pieces = this.keep(new PiecesView(world, stock, specks));
      scene.add(this.pieces.group);
    }
  }

  private keep<T extends { dispose(): void }>(x: T): T {
    this.bin.push(x);
    return x;
  }

  private stand(
    m: Model,
    x: number,
    y: number,
    z: number,
    yaw: number,
    into: Object3D = this.scene,
    paint: MeshStandardMaterial = this.stock.dull
  ): void {
    const add = (g: BufferGeometry, isBody: boolean) => {
      const mesh = new Mesh(g, isBody ? paint : this.stock.glow);
      mesh.castShadow = isBody;
      mesh.receiveShadow = isBody;
      mesh.position.set(x, y, z);
      mesh.rotation.y = -yaw;
      into.add(mesh);
    };
    add(m.body, true);
    if (m.glow) add(m.glow, false);
  }

  private crowd(
    m: Model,
    places: ConstructorParameters<typeof Crowd>[3],
    body: MeshStandardMaterial = this.stock.dull,
    glow: MeshBasicMaterial = this.stock.glow
  ): void {
    const c = this.keep(new Crowd(m, body, glow, places));
    this.crowds.push(c);
    this.scene.add(c.group);
  }

  /** The dark under wheels: it says how high she is, too. */
  private under(s: Session): void {
    const put = (d: Session["drive"], size = 1) => {
      if (d.ride) return;
      const floor = roadAt(this.world, d.x, d.z, d.y);
      const high = Math.max(0, d.y - floor.y);
      if (high < 45)
        this.patches.put(
          d.x,
          floor.y + 0.16,
          d.z,
          d.yaw,
          size * (1 + high * 0.012)
        );
    };
    this.patches.start();
    put(s.drive, this.size);
    if (s.play && this.park) for (const o of this.park.drives(s.play)) put(o);
    this.patches.done();
  }

  /** What was smashed is gone at once, its dark round with it. */
  tidy(): void {
    this.seen = 0;
    this.world.props.forEach((p, i) => {
      if (!!p.isGone === this.bare.has(i)) return;
      if (p.isGone) this.bare.add(i);
      else this.bare.delete(i);
      this.shade.setMatrixAt(i, p.isGone ? NOTHING : this.shades[i]);
      this.shade.instanceMatrix.needsUpdate = true;
    });
  }
  private readonly shade: InstancedMesh;
  private readonly shades: Matrix4[] = [];
  private readonly bare = new Set<number>();
  private smashed = 0;

  /** Something very big goes through the small things on the ground. */
  plough(x: number, z: number, r: number, gone: (at: Vector3) => void): void {
    for (const c of this.crowds) c.flatten(x, z, r, SHIP.over, gone);
    this.seen = 0;
  }
  /** It has gone home, and somebody has tidied up. */
  mend(): void {
    for (const c of this.crowds) c.mend();
  }

  update(
    dt: number,
    t: number,
    s: Session,
    eye: Vector3,
    way: Vector3,
    isShown: boolean
  ): void {
    const { world, scene, uniforms: u } = this;
    const { drive: d } = s;
    u.uTime.value = t;
    u.uLevel.value = s.level;
    this.light(dt, t, s, d);
    AIR.uAirSun.value.copy(this.mood.sunWay);
    AIR.uAirHue.value.copy(this.mood.sun);
    AIR.uAirHot.value = 1 - 0.6 * this.mood.night;
    this.sky.update(t, eye);
    this.sea.set(t, s.level, this.whirl);
    const p = s.ping;
    u.uPing.value.set(p.x, p.z, p.r, p.r < 0 ? 0 : Math.max(0, 1 - p.r / 240));

    this.seen -= dt;
    const { length } = world.broken;
    if (length !== this.smashed) this.tidy();
    this.smashed = length;
    if (this.seen <= 0) {
      this.seen = 0.12;
      for (const c of this.crowds) c.look(eye, way);
      this.park?.look(eye, way);
    }
    for (const c of this.creatures) {
      const far = c.at.distanceTo(eye);
      c.c.root.visible = far < 620;
      if (far < 320) c.c.move?.(t, -1);
    }

    // The sun's shadow goes where she goes.
    const snap = 176 / SHADE;
    const sx = Math.round((d.x + Math.cos(d.yaw) * 26) / snap) * snap;
    const sz = Math.round((d.z + Math.sin(d.yaw) * 26) / snap) * snap;
    this.sun.target.position.set(sx, d.y, sz);
    this.sun.position
      .copy(this.mood.sunWay)
      .multiplyScalar(260)
      .add(this.sun.target.position);
    if (this.lamp) {
      this.lamp.intensity = 5200 * Math.max(0, this.mood.night * 1.2 - 0.2);
      const c = Math.cos(d.yaw);
      const si = Math.sin(d.yaw);
      this.lamp.position.set(d.x + c * 3, d.y + 4.5, d.z + si * 3);
      this.lamp.target.position.set(d.x + c * 40, d.y - 4, d.z + si * 40);
    }

    this.under(s);
    this.scatter.update(eye.x + way.x * 40, eye.z + way.z * 40);
    this.drawItems(s, t, eye, way);
    this.drawPonds();
    for (const [id, o] of this.secrets) {
      const here = s.secrets.find((x) => x.id === id);
      o.visible = !!here;
      if (!here) continue;
      const far = Math.hypot(here.x - d.x, here.z - d.z);
      if (far < 130 && Math.random() < dt * 1.1)
        this.specks.add({
          kind: "star",
          x: here.x + (Math.random() - 0.5) * 3,
          y: o.position.y + 1.6 + 1.6 * Math.random(),
          z: here.z + (Math.random() - 0.5) * 3,
          vy: 1,
          size: 3.4,
          life: 0.7,
          color: PALE,
        });
    }
    this.pieces?.update(dt, t, s.pieces, eye, isShown);
    this.steam(dt, d.x, d.z);
    if (this.park && s.play)
      this.park.update(
        dt,
        t,
        s.play,
        d,
        eye,
        way,
        (x, z, y) => roadAt(world, x, z, y).y
      );
    scene.updateMatrixWorld();
  }

  /** The light and the sky go over to the next place's as she does. */
  private light(dt: number, t: number, s: Session, d: Session["drive"]): void {
    const { mood, share, baked, scene } = this;
    if (!this.park) return;
    zoneAt(d.x, d.z, WANT);
    // The sea in, it is one sea.
    if (s.level > 0) {
      WANT.fill(0);
      WANT[0] = 1;
    }
    let off = 0;
    let moved = 0;
    const k = ease(2.2, dt);
    for (let i = 0; i < REGIONS; i += 1) {
      const go = (WANT[i] - share[i]) * k;
      share[i] += go;
      moved += Math.abs(go);
      off += Math.abs(share[i] - baked[i]);
    }
    const tint = this.park.tint(s.play, t);
    if (moved < 1e-5 && !tint && !this.wasTinted && this.isLit) return;
    this.isLit = true;
    this.wasTinted = !!tint;
    mood.mix(share);
    this.fill.color.copy(mood.sky);
    this.fill.groundColor.copy(mood.floor);
    this.fill.intensity = mood.skyPower;
    this.sun.color.copy(mood.sun);
    this.sun.intensity = mood.sunPower;
    if (tint) {
      this.fill.color.lerp(tint, 0.8);
      this.fill.intensity = 1.8;
      this.sun.intensity *= 0.35;
    }
    const fog = scene.fog as FogExp2;
    fog.color.copy(mood.horizon);
    fog.density = mood.haze * 0.8;
    this.sky.set();
    this.sinceBake += dt;
    if (off < 0.14 || this.sinceBake < 0.5) return;
    this.sinceBake = 0;
    baked.set(share);
    this.sky.bake();
    scene.environment = this.sky.env;
  }
  private isLit = false;

  /** Straight to the light of where she is, no going over. */
  cut(x: number, z: number): void {
    if (!this.park) return;
    zoneAt(x, z, this.share);
    this.baked.fill(9);
    this.sinceBake = 9;
    this.isLit = false;
  }

  private steam(dt: number, x: number, z: number): void {
    const isHot = this.world.sea.id === "smokers" || this.share[2] > 0.5;
    for (const p of this.world.spouts) {
      if (Math.hypot(p.x - x, p.z - z) > 260) continue;
      if (Math.random() > dt * 34) continue;
      const y = this.world.ground(p.x, p.z) + 1;
      const isDrop = Math.random() < 0.5;
      this.specks.add({
        kind: isDrop ? "drop" : "dust",
        x: p.x + (Math.random() - 0.5) * 3,
        y,
        z: p.z + (Math.random() - 0.5) * 3,
        vx: (Math.random() - 0.5) * 9,
        vy: isDrop ? 34 : 24,
        vz: (Math.random() - 0.5) * 9,
        size: isDrop ? 0.9 : 4,
        life: isDrop ? 1.3 : 1.6,
        fall: isDrop ? 52 : 6,
        grow: isDrop ? 0 : 1.7,
        color: this.mist.set(isHot && !isDrop ? 0xcbb7ae : 0xe9f6f7),
      });
    }
  }

  private drawItems(s: Session, t: number, eye: Vector3, way: Vector3): void {
    for (const k of ["coin", "goldbar"] as const) {
      const m = this.items[k];
      m.start();
      s.items.forEach((it, i) => {
        if (it.isGot || it.kind !== k) return;
        const dx = it.x - eye.x;
        const dz = it.z - eye.z;
        const far = Math.hypot(dx, dz);
        if (far > 380 || (far > 40 && dx * way.x + dz * way.z < 0)) return;
        const bob = 0.45 * Math.sin(t * 2.4 + i);
        m.put(
          it.x,
          it.y + bob - (k === "goldbar" ? 0.6 : 0),
          it.z,
          t * 1.5 + i,
          1.15
        );
      });
      m.done();
    }
  }

  private drawPonds(): void {
    const { world, ponds } = this;
    ponds.start();
    for (const p of world.open?.pools ?? [])
      ponds.put(p.x, world.ground(p.x, p.z) + 0.35, p.z, 0, p.r + 1.5);
    ponds.done();
  }

  dispose(): void {
    this.sky.dispose();
    this.land.dispose();
    this.sea.dispose();
    this.zoo.dispose();
    this.sun.shadow.map?.dispose();
    for (const x of this.bin) x.dispose();
  }
}

export function patchMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
    vertexShader: `varying vec2 vU;
void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vU;
void main() {
  vec2 q = pow(abs(vU), vec2(2.6));
  gl_FragColor = vec4(0.05, 0.03, 0.03, 0.62 * (1.0 - smoothstep(0.0, 1.0, q.x + q.y)));
}`,
  });
}

/** Puddles: ragged at the edge, deep in the middle, full of sky. */
function pondMaterial(
  look: SeaLook,
  time: { value: number }
): MeshStandardMaterial {
  const m = new MeshStandardMaterial({
    color: look.deep,
    roughness: 0.05,
    transparent: true,
    depthWrite: false,
    envMapIntensity: 1.6,
  });
  const shallow = { value: new Color(look.shallow) };
  const deep = { value: new Color(look.deep) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
    s.uniforms.uS = shallow;
    s.uniforms.uD = deep;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vPud;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvPud = position.xz;"
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec2 vPud;\nuniform float uTime;\nuniform vec3 uS;\nuniform vec3 uD;"
      )
      .replace(
        "#include <color_fragment>",
        `{
  float a = atan(vPud.y, vPud.x);
  float r = length(vPud);
  float edge = 0.93 + 0.05 * sin(a * 3.0 + 1.0) + 0.04 * sin(a * 7.0) + 0.02 * sin(a * 13.0);
  float in01 = clamp((edge - r) * 2.2, 0.0, 1.0);
  float ring = sin(r * 38.0 - uTime * 3.0) * 0.5 + 0.5;
  diffuseColor.rgb = mix(uS * 0.75, uD, smoothstep(0.0, 0.8, in01)) + 0.05 * ring;
  diffuseColor.a = smoothstep(0.0, 0.05, in01) * mix(0.6, 0.92, in01);
}`
      );
  };
  return m;
}

/** The arrow over the buggy: flat, fat, and easily seen. */
export function arrowGeometry(): BufferGeometry {
  const s = new Shape();
  s.moveTo(2.6, 0);
  s.lineTo(-0.4, 2);
  s.lineTo(-0.1, 0.8);
  s.lineTo(-2.4, 0.8);
  s.lineTo(-2.4, -0.8);
  s.lineTo(-0.1, -0.8);
  s.lineTo(-0.4, -2);
  s.closePath();
  return new ExtrudeGeometry(s, {
    depth: 0.5,
    bevelEnabled: true,
    bevelSize: 0.12,
    bevelThickness: 0.12,
    bevelSegments: 2,
  }).rotateX(Math.PI / 2);
}
