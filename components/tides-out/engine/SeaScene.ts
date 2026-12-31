import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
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
  SRGBColorSpace,
  Vector3,
  Vector4,
  type DataTexture,
  type Object3D,
  type WebGLRenderer,
} from "three";
import { Zoo, type Creature } from "@/components/shipwreck/unplug/creatures";
import { SEA_JOBS, type JobKind, type SecretId } from "@/lib/tides-out/ids";
import type { LandmarkId, PropId } from "@/lib/tides-out/landmarks";
import { roadAt } from "@/lib/tides-out/drive";
import { dice, ease, TURN } from "@/lib/tides-out/math";
import { REGION_IDS, REGIONS, zoneAt } from "@/lib/tides-out/regions";
import { ZOO_R, type ZooId } from "@/lib/tides-out/seas";
import {
  gateAt,
  HITS,
  type ItemKind,
  type Session,
} from "@/lib/tides-out/session";
import type { World } from "@/lib/tides-out/world";
import { canyonFloor, canyonMid } from "@/lib/tides-out/world";
import { AIR, shadeMaterial } from "./air";
import { SHIP } from "@/lib/tides-out/titanic/ship";
import { Pose } from "./pose";
import { Park } from "./park";
import { roadPost, roadPosts, roadSigns } from "./roadside";
import { Crowd, Shoal } from "./crowd";
import type { Specks } from "./fx";
import { makeLand, type Land } from "./land";
import { LOOKS, Mood, type SeaLook } from "./look";
import {
  buildDriver,
  buildItem,
  buildLandmark,
  buildProp,
  buildTopper,
  THIEF_SEAT,
  type ItemId,
  type Model,
} from "./models";
import { Scatter } from "./scatter";
import { makeSky, type Sky } from "./sky";
import type { Stock } from "./stock";
import { makeSeaWater, makeWave, WAVE_H, type Sea, type Wave } from "./water";

/** Weeds bend; the rest stand still. */
const WEEDS: readonly PropId[] = ["kelp", "glowkelp", "tubeworm", "fancoral"];

const NOTHING = new Matrix4().makeScale(0, 0, 0);
const ORANGE = new Color(0xff7a2a);
const TEAL = new Color(0x2fe0d0);
const YELLOW = new Color(0xffc642);
const PALE = new Color(0xfff3dc);

const WANT = new Float32Array(REGIONS);
/** Dots across the sun's shadow. */
const SHADE = 2048;

interface Beam {
  mesh: Mesh;
  m: ShaderMaterial;
}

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
  private readonly sea: Sea | null = null;
  private readonly wave: Wave | null = null;
  private readonly uniforms;
  private readonly zoo = new Zoo();
  private readonly creatures: { c: Creature; at: Vector3; r: number }[] = [];
  private readonly crowds: Crowd[] = [];
  private readonly bin: { dispose(): void }[] = [];
  private readonly items: Record<ItemKind, Shoal[]>;
  private readonly fish: Shoal[];
  private readonly ponds: Shoal;
  private readonly patches: Shoal;
  private readonly scatter: Scatter;
  private readonly buoys: Shoal[];
  private readonly rings: Shoal[];
  private readonly posts = new Map<
    JobKind,
    { sign: Group; draw(stars: number): void; beam: Beam; stars: number }
  >();
  private readonly secrets = new Map<SecretId, Object3D>();
  private readonly beams: Beam[] = [];
  private readonly gate: Mesh;
  private readonly gateM: ShaderMaterial;
  private readonly rivals: { root: Group; pose: Pose }[] = [];
  private readonly thief: { root: Group; pose: Pose };
  private readonly lamp: SpotLight | null = null;
  private readonly spray: Color;
  private readonly mist = new Color();
  private seen = 0;
  /** She bobs in her rubber ring. */
  isAfloat = false;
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
    this.spray = new Color(0xffffff).lerp(mood.horizon, 0.25);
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
    if (world.isCanyon) {
      this.wave = makeWave(look, shared);
      scene.add(this.wave.mesh);
    } else {
      this.sea = makeSeaWater(look, shared);
      scene.add(this.sea.mesh);
    }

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

    const shoal = (id: ItemId, most: number, m = stock.dull) => {
      const model = stock.get(id, buildItem[id]);
      const list = [new Shoal(model.body, m, most).into(scene)];
      if (model.glow)
        list.push(new Shoal(model.glow, stock.glow, most, false).into(scene));
      for (const s of list) this.keep(s.mesh);
      return list;
    };
    this.items = {
      pearl: shoal("pearl", open ? 420 : 260, stock.shiny),
      coin: shoal("coin", open ? 260 : 120, stock.gold),
      goldbar: shoal("goldbar", 60, stock.gold),
      chest: shoal("chest", 12, stock.dull),
    };
    this.fish = (["fish1", "fish2", "fish3"] as const).map(
      (id) => shoal(id, 16, stock.shiny)[0]
    );
    this.buoys = shoal("buoy", 60);
    this.rings = shoal("ring", 2, stock.shiny);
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

    const kinds = SEA_JOBS[world.sea.id];
    const postM = stock.get("jobpost", buildItem.jobpost);
    for (const p of world.posts) {
      const sign = new Group();
      this.stand(postM, 0, 0, 0, 0, sign);
      sign.position.set(p.x, world.ground(p.x, p.z), p.z);
      const n = kinds.indexOf(p.kind) + 1;
      const disc = roundel(n, font);
      this.keep(disc.map);
      const face = new Mesh(
        this.keep(new CircleGeometry(2.4, 36)),
        this.keep(
          new MeshStandardMaterial({
            map: disc.map,
            emissiveMap: disc.map,
            emissive: 0xffffff,
            emissiveIntensity: 0.22 + 0.5 * look.night,
            roughness: 0.5,
          })
        )
      );
      face.name = "face";
      postM.body.computeBoundingBox();
      const top = postM.body.boundingBox!;
      face.position.set(top.max.x + 0.03, top.max.y - 2.4 - 0.15, 0);
      face.rotation.y = Math.PI / 2;
      sign.add(face);
      scene.add(sign);
      const beam = this.beam(YELLOW, 2.6, 34);
      beam.mesh.position.copy(sign.position);
      this.posts.set(p.kind, { sign, draw: disc.draw, beam, stars: -1 });
    }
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
    for (let i = 0; i < 3; i += 1) this.beams.push(this.beam(TEAL, 6, 95));

    this.gateM = this.keep(gateMaterial());
    this.gate = new Mesh(
      this.keep(new PlaneGeometry(24, 15, 1, 1).translate(0, 7.5, 0)),
      this.gateM
    );
    this.gate.renderOrder = 5;
    this.gate.visible = false;
    scene.add(this.gate);

    for (const id of ["rivalcart1", "rivalcart2", "rivalcart3"] as const) {
      const root = new Group();
      this.stand(stock.get(id, buildItem[id]), 0, 0, 0, 0, root, stock.shiny);
      root.visible = false;
      scene.add(root);
      this.rivals.push({ root, pose: new Pose() });
    }
    const root = new Group();
    this.stand(
      stock.get("thiefbuggy", buildItem.thiefbuggy),
      0,
      0,
      0,
      0,
      root,
      stock.shiny
    );
    const who = new Group();
    who.position.set(...THIEF_SEAT);
    this.stand(
      stock.get("drive-octopus", buildDriver.octopus),
      0,
      0,
      0,
      0,
      who,
      stock.shiny
    );
    root.add(who);
    root.visible = false;
    scene.add(root);
    this.thief = { root, pose: new Pose() };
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

  private beam(color: Color, r: number, tall: number): Beam {
    const m = this.keep(beamMaterial(color));
    const mesh = new Mesh(
      this.keep(
        new CylinderGeometry(r * 1.25, r, tall, 24, 1, true).translate(
          0,
          tall / 2,
          0
        )
      ),
      m
    );
    mesh.renderOrder = 5;
    mesh.visible = false;
    this.scene.add(mesh);
    return { mesh, m };
  }

  /** What has been won here, on the posts. */
  setStars(starsOf: (kind: JobKind) => number): void {
    for (const [kind, p] of this.posts) {
      const n = starsOf(kind);
      if (n === p.stars) continue;
      p.stars = n;
      p.draw(n);
      p.beam.m.uniforms.uColor.value = n === 0 ? YELLOW : TEAL;
    }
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
    if (!this.isAfloat) put(s.drive, this.size);
    if (s.play && this.park) for (const o of this.park.drives(s.play)) put(o);
    for (const o of s.run?.rivals ?? []) put(o.drive);
    if (s.run?.thief && s.run.hits < HITS) put(s.run.thief.drive);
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

  /** Where the arrow over the buggy points, or null. */
  goal: Vector3 | null = null;
  private readonly at = new Vector3();

  update(
    dt: number,
    t: number,
    s: Session,
    eye: Vector3,
    way: Vector3,
    awake: number,
    isShown: boolean
  ): void {
    const { world, scene, uniforms: u } = this;
    const { run, drive: d } = s;
    u.uTime.value = t;
    u.uLevel.value = s.level;
    this.light(dt, t, s, d);
    AIR.uAirSun.value.copy(this.mood.sunWay);
    AIR.uAirHue.value.copy(this.mood.sun);
    AIR.uAirHot.value = 1 - 0.6 * this.mood.night;
    this.sky.update(t, eye);
    this.sea?.set(t, s.level, this.whirl);
    if (this.wave && run) {
      const x = run.waveX - 7;
      const mid = canyonMid(world.sea, x);
      this.wave.set(
        t,
        x,
        mid,
        (canyonMid(world.sea, x + 20) - mid) / 20,
        canyonFloor(x)
      );
      if (Math.abs(x - d.x) < 260)
        for (let i = 0; i < 4; i += 1) {
          const isMist = i > 1;
          this.specks.add({
            kind: isMist ? "dust" : "drop",
            x: x + 13 + 4 * Math.random(),
            y: world.ground(x + 13, mid) + WAVE_H * (0.2 + 0.8 * Math.random()),
            z: mid + (Math.random() - 0.5) * 78,
            vx: 38 + 20 * Math.random(),
            vy: 8 * Math.random(),
            size: isMist ? 7 + 5 * Math.random() : 0.6 + 0.7 * Math.random(),
            life: 0.9,
            fall: 24,
            grow: 1,
            color: this.spray,
          });
        }
    }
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
      if (far < 320) c.c.move?.(t, awake);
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
    this.drawRun(s, t, dt);
    for (const [, q] of this.posts) {
      const isOn = !run && isShown;
      q.beam.mesh.visible = isOn;
      q.beam.m.uniforms.uTime.value = t;
      const { x, z } = q.sign.position;
      // They turn to whoever comes.
      q.sign.rotation.y = -Math.atan2(eye.z - z, eye.x - x);
      q.sign.visible = !run;
    }
    for (const [id, o] of this.secrets) {
      const here = s.secrets.find((x) => x.id === id);
      o.visible = !!here && !run;
      if (!here || run) continue;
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
    for (const k of Object.keys(this.items) as ItemKind[])
      for (const m of this.items[k]) {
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
            it.y + bob - (k === "chest" ? 1.6 : k === "goldbar" ? 0.6 : 0),
            it.z,
            k === "pearl" ? 0 : t * 1.5 + i,
            k === "pearl" ? 1 + 0.08 * Math.sin(t * 4 + i) : 1.15
          );
        });
        m.done();
      }
  }

  private shine(i: number, color: Color, x: number, z: number, t: number) {
    const b = this.beams[i];
    b.mesh.visible = true;
    b.mesh.position.set(x, this.world.ground(x, z) - 2, z);
    b.m.uniforms.uTime.value = t;
    b.m.uniforms.uColor.value = color;
  }

  private drawRun(s: Session, t: number, dt: number): void {
    const { run, drive: d } = s;
    const { world, at } = this;
    for (const b of this.beams) b.mesh.visible = false;
    for (const f of this.fish) f.start();
    for (const b of this.buoys) b.start();
    this.ponds.start();
    this.gate.visible = false;
    this.goal = null;
    const point = (x: number, z: number) =>
      (this.goal = at.set(x, world.ground(x, z) + 4, z));
    const isOn = run && run.phase !== "over";

    if (world.pool)
      this.ponds.put(
        world.pool.x,
        world.ground(world.pool.x, world.pool.z) + 0.35,
        world.pool.z,
        0,
        world.pool.r + 1.5
      );
    for (const p of world.open?.pools ?? [])
      this.ponds.put(p.x, world.ground(p.x, p.z) + 0.35, p.z, 0, p.r + 1.5);
    if (isOn && run.kind === "treasure") {
      const left = run.limit - run.t;
      if (run.carried > 0 || left < 30) {
        this.shine(0, TEAL, world.home.x, world.home.z, t);
        if (Math.hypot(d.x - world.home.x, d.z - world.home.z) > world.home.r)
          point(world.home.x, world.home.z);
      }
    }
    if (isOn && run.kind === "race") {
      const n = world.sea.race.gates.length;
      for (let i = 0; i < n; i += 1) {
        const g = gateAt(world, i);
        for (const side of [-12.5, 12.5]) {
          const x = g.x - Math.sin(g.yaw) * side;
          const z = g.z + Math.cos(g.yaw) * side;
          for (const b of this.buoys)
            b.put(
              x,
              world.ground(x, z),
              z,
              g.yaw + (side > 0 ? 0 : Math.PI),
              1,
              0.06 * Math.sin(t * 2 + i)
            );
        }
      }
      const g = gateAt(world, run.passed);
      this.gate.visible = true;
      this.gate.position.set(g.x, world.ground(g.x, g.z), g.z);
      this.gate.rotation.y = -g.yaw - Math.PI / 2;
      this.gateM.uniforms.uTime.value = t;
      point(g.x, g.z);
    }
    if (run?.kind === "rescue") {
      run.puddles.forEach((p, i) => {
        const y = world.ground(p.x, p.z);
        this.ponds.put(p.x, y + 0.2, p.z, i, 6.5);
        if (p.fish < 0) return;
        // Hop, flop, and a rest.
        const k = (t * 0.7 + i * 0.37) % 1;
        const up = k < 0.4 ? Math.sin((k / 0.4) * Math.PI) : 0;
        const a = i * 2.1 + Math.floor(t * 0.7 + i * 0.37) * 1.9;
        const go = (k < 0.4 ? k / 0.4 - 0.5 : 0.5) * 4;
        this.fish[p.fish].put(
          p.x + Math.cos(a) * go,
          y + 0.7 + up * 5,
          p.z + Math.sin(a) * go,
          a,
          1.15,
          k < 0.4 ? Math.cos((k / 0.4) * Math.PI) * 1.1 : 0,
          k < 0.4 ? 0 : 0.5 * Math.sin(t * 16 + i)
        );
        if (k > 0.4 && k < 0.4 + dt * 0.9)
          this.specks.burst(
            5,
            {
              kind: "drop",
              x: p.x,
              y: y + 0.4,
              z: p.z,
              size: 0.7,
              life: 0.6,
              fall: 40,
              color: this.spray,
            },
            7,
            12
          );
      });
      if (world.pool && run.tank.length > 0) {
        this.shine(0, TEAL, world.pool.x, world.pool.z, t);
        if (run.tank.length >= 4 || run.puddles.every((p) => p.fish < 0))
          point(world.pool.x, world.pool.z);
      }
      if (isOn && !this.goal) {
        let near = Infinity;
        for (const p of run.puddles) {
          const far = Math.hypot(p.x - d.x, p.z - d.z);
          if (p.fish < 0 || far > near) continue;
          near = far;
          point(p.x, p.z);
        }
      }
    }
    if (isOn && run.kind === "hunt") {
      let i = 0;
      for (const b of run.buried) {
        if (b.isDug || b.shownTo < 0) continue;
        const y = world.ground(b.x, b.z);
        if (i < 3) this.shine(i, YELLOW, b.x, b.z, t);
        i += 1;
        if (Math.random() < dt * 12)
          this.specks.add({
            kind: "bubble",
            x: b.x + (Math.random() - 0.5) * 6,
            y: y + 0.4,
            z: b.z + (Math.random() - 0.5) * 6,
            vy: 9 + 5 * Math.random(),
            size: 1 + 1.4 * Math.random(),
            life: 1.5,
            color: PALE,
          });
      }
    }
    this.rivals.forEach((o, i) => {
      const r = run?.rivals[i];
      o.root.visible = !!r;
      if (r) o.pose.set(o.root, r.drive, (x, z) => world.ground(x, z), dt);
    });
    const thief = run?.thief;
    this.thief.root.visible = !!thief && run!.hits < HITS;
    if (thief && run!.hits < HITS) {
      this.thief.pose.set(
        this.thief.root,
        thief.drive,
        (x, z) => world.ground(x, z),
        dt
      );
      if (thief.drive.push > 0) this.thief.root.rotateY(Math.sin(t * 17) * 0.5);
      if (isOn) {
        this.shine(0, ORANGE, thief.drive.x, thief.drive.z, t);
        point(thief.drive.x, thief.drive.z);
      }
    }
    if (isOn && run.kind === "wave") {
      this.shine(0, TEAL, world.home.x, 0, t);
    }

    // The fish she carries look out of the back.
    if (run?.kind === "rescue")
      run.tank.forEach((f, i) => {
        const c = Math.cos(d.yaw);
        const si = Math.sin(d.yaw);
        const back = -4.4 - (i > 1 ? 1.1 : 0);
        const side = i % 2 ? 0.7 : -0.7;
        this.fish[f].put(
          d.x + c * back - si * side,
          d.y + 4.3 + 0.3 * Math.abs(Math.sin(t * 5 + i)),
          d.z + si * back + c * side,
          d.yaw,
          0.62,
          0.9 + 0.2 * Math.sin(t * 6 + i)
        );
      });
    for (const f of this.fish) f.done();
    for (const b of this.buoys) b.done();
    this.ponds.done();
    for (const r of this.rings) {
      r.start();
      if (this.isAfloat) r.put(d.x, d.y + 0.8, d.z, d.yaw, 1);
      r.done();
    }
  }

  dispose(): void {
    this.sky.dispose();
    this.land.dispose();
    this.sea?.dispose();
    this.wave?.dispose();
    this.zoo.dispose();
    this.sun.shadow.map?.dispose();
    for (const x of this.bin) x.dispose();
  }
}

/** A race-number roundel, with the stars won under it. */
function roundel(n: number, font: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const c = canvas.getContext("2d")!;
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const disc = (r: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(128, 128, r, 0, TURN);
    c.fill();
  };
  const draw = (stars: number) => {
    disc(128, "#12343b");
    disc(118, stars > 0 ? "#0b8f8a" : "#f2571a");
    disc(98, "#fff3dc");
    c.fillStyle = "#12343b";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `130px ${font}`;
    c.fillText(String(n), 122, 112);
    for (let i = 0; i < 3; i += 1) {
      c.fillStyle = i < stars ? "#ffb52e" : "#cfc3a8";
      c.beginPath();
      for (let k = 0; k < 10; k += 1) {
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        const r = k % 2 ? 8 : 18;
        c.lineTo(88 + i * 40 + Math.cos(a) * r, 192 + Math.sin(a) * r);
      }
      c.fill();
    }
    map.needsUpdate = true;
  };
  return { map, draw };
}

function beamMaterial(color: Color): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: { uColor: { value: color }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vU;
varying vec3 vN2;
varying vec3 vE;
varying float vFade;
void main() {
  vU = uv;
  vec4 e = modelViewMatrix * vec4(position, 1.0);
  vN2 = normalMatrix * normal;
  vE = -e.xyz;
  // Standing in it, the whole screen would be its colour.
  vFade = smoothstep(16.0, 60.0, distance(cameraPosition.xz, modelMatrix[3].xz));
  gl_Position = projectionMatrix * e;
}`,
    fragmentShader: `uniform vec3 uColor;
uniform float uTime;
varying vec2 vU;
varying vec3 vN2;
varying vec3 vE;
varying float vFade;
void main() {
  float soft = pow(abs(dot(normalize(vN2), normalize(vE))), 1.6);
  float up = pow(1.0 - vU.y, 1.7);
  float run = 0.8 + 0.2 * sin(vU.y * 26.0 - uTime * 3.0);
  gl_FragColor = vec4(uColor * soft * up * run * 0.2 * vFade, 1.0);
  #include <colorspace_fragment>
}`,
  });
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

/** The gate to go for: a shimmer between its two buoys, arrows in it. */
function gateMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: ORANGE } },
    vertexShader: `varying vec2 vU;
void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime;
uniform vec3 uColor;
varying vec2 vU;
void main() {
  float side = smoothstep(0.0, 0.05, vU.x) * smoothstep(1.0, 0.95, vU.x);
  float edge = smoothstep(0.1, 0.0, vU.x) + smoothstep(0.9, 1.0, vU.x);
  float up = 1.0 - smoothstep(0.1, 0.95, vU.y);
  float v = fract(vU.y * 2.4 - abs(vU.x - 0.5) * -1.6 - uTime * 0.7);
  float chev = smoothstep(0.45, 0.5, v) * smoothstep(0.72, 0.67, v) * smoothstep(0.32, 0.26, abs(vU.x - 0.5));
  gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.93, 0.75), chev), side * up * (0.2 + 0.4 * edge + 0.5 * chev));
  #include <colorspace_fragment>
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
