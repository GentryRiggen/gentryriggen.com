import {
  Color,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  Vector3,
  WebGLRenderer,
  type DataTexture,
} from "three";
import {
  driftOf,
  newDrive,
  paceOf,
  roadAt,
  STEP,
  type Drive,
} from "@/lib/tides-out/drive";
import { type CarId } from "@/lib/tides-out/cars";
import { SEA_JOBS, type JobId, type SeaId } from "@/lib/tides-out/ids";
import { kindOf, seaOf } from "@/lib/tides-out/jobs";
import { clamp, ease, lerp, smooth, turnTo } from "@/lib/tides-out/math";
import { anyCar, theirLook, type CarLook } from "@/lib/tides-out/looks";
import { ALL_PIECES, hasPiece, withPiece } from "@/lib/tides-out/far/pieces";
import type { World } from "@/lib/tides-out/world";
import { happen, type HappeningId } from "@/lib/tides-out/happen";
import { makeOpen } from "@/lib/tides-out/open";
import {
  lookNow,
  newProgress,
  statsOf,
  type Progress,
} from "@/lib/tides-out/progress";
import type { RegionId } from "@/lib/tides-out/regions";
import { frameAt } from "@/lib/tides-out/rides";
import { FULL } from "@/lib/tides-out/seas";
import {
  driveAt,
  newSession,
  renewWonk,
  setWonk,
  startRun,
  steerTo,
  statsHere,
  stepSession,
  type Session,
  type SessionEvent,
} from "@/lib/tides-out/session";
import {
  canyonFloor,
  canyonMid,
  makeCanyon,
  makeSea,
} from "@/lib/tides-out/world";
import { AIR } from "./air";
import { Bits, stuffOf } from "./bits";
import { CarView } from "./car";
import { Shoal } from "./crowd";
import { Specks, Tracks, type Speck } from "./fx";
import { HOME_LAMPS } from "./models/home";
import { noiseTexture } from "./noise";
import { Post } from "./post";
import {
  landAt,
  isLandOpen,
  LANDS,
  type LandWorld,
  type LevelId,
  type PlaceId,
  type PuffKind,
  type Way,
} from "@/lib/tides-out/lands";
import { comeFrom, enterLand } from "@/lib/tides-out/lands/enter";
import { awakeKey } from "@/lib/tides-out/lands/middle";
import { LAND_LOOKS } from "./lands";
import { DoorView } from "./lands/door";
import { LandScene } from "./lands/LandScene";
import type { Scenery } from "./scenery";
import { arrowGeometry, SeaScene } from "./SeaScene";
import { Stock } from "./stock";
import { chainLink } from "./chain";
import { puff } from "./trail";
import { waveTop } from "./water";
import { WONKS, type WonkId } from "@/lib/tides-out/wonk";
import { Wonky } from "./wonk/Wonky";
import { Happenings } from "./happenings";
import {
  ashore,
  board,
  newHunt,
  syncHunt,
  type HuntEvent,
} from "@/lib/tides-out/titanic/hunt";
import { SHIP, shipScale } from "@/lib/tides-out/titanic/ship";
import { TitanicView } from "./titanic/view";

export type Stage = "title" | "drain" | "drive" | "garage";

export interface Stick {
  x: number;
  y: number;
}

export interface Host {
  onEvents(events: readonly SessionEvent[], s: Session): void;
  /** About ten times a second. */
  onBeat(s: Session, stage: Stage): void;
  onPulled(n: number): void;
  onDrained(): void;
}

const DRAIN_S = 7.5;
const QUICK_S = 3.4;
/** Where she waits, on the slipway, with the chain behind her. */
const PARK = { x: 306, z: 0 };

const EYE = new Vector3();
const AT = new Vector3();
const WAY = new Vector3();
const HER = new Vector3();
const LEAN = new Vector3();
const UP = new Vector3(0, 1, 0);
const SPIN = new Quaternion();
const DUSTY = new Color();
const GOLD = new Color(0xffd05a);
const PEARL = new Color(0xfff6ec);
const WHITE = new Color(0xf7fbfa);
const SPARKS = [0x58c8ff, 0xffb030, 0xff5ab8].map((c) => new Color(c));
const LEVEL = { yaw: 0, sx: 1, sy: 1, sz: 1 } as const;
const CRUMB = new Color(0xffc52e);
const ZED = new Color(0xbfd6ff);
type PuffLook = [Speck, Color, number, number, number, number, number];
/** Shape, colour, size, seconds, pull down, and how hard: out and up. */
const PUFFS: Readonly<Record<Exclude<PuffKind, "party">, PuffLook>> = {
  dust: ["dust", WHITE, 4, 0.9, 2, 14, 8],
  star: ["star", GOLD, 3.4, 0.7, 14, 18, 14],
  crumb: ["blob", CRUMB, 1.7, 0.8, 40, 20, 20],
  splash: ["drop", WHITE, 1.8, 0.8, 40, 18, 24],
  zed: ["bubble", ZED, 3, 1.6, -4, 3, 8],
};
const POOF = new Color(0xc79bff);
const PARTY = [0xf2571a, 0xffb52e, 0x12a5a0, 0xfff3dc, 0xef4c8b].map(
  (c) => new Color(c)
);

/** The picture and the time in it. React only says what to do. */
export class Engine {
  readonly stick: Stick = { x: 0, y: 0 };
  isTurbo = false;
  /** Set for one step by the horn. */
  private isPing = false;
  isCalm = false;
  /** A result is up, at the side of a wide screen. */
  hasCard = false;
  private aside = -1;
  /** What the garage covers (px): from the right, or from the bottom. */
  private get panel(): { w: number; h: number } {
    const { w, h } = this.size;
    return w > h ? { w: Math.min(w * 0.54, 528), h: 0 } : { w: 0, h: h * 0.6 };
  }
  /** For the numbers on the posts. */
  font = "sans-serif";
  isPaused = false;
  /** Where the mirror goes on the page (px), in a run from the wave. */
  mirror: { x: number; y: number; w: number; h: number } | null = null;
  stage: Stage = "title";
  session!: Session;
  private view!: Scenery;
  private readonly renderer: WebGLRenderer;
  private readonly camera = new PerspectiveCamera(52, 1, 0.5, 6000);
  private readonly rear = new PerspectiveCamera(62, 2.6, 0.5, 6000);
  private readonly stock = new Stock();
  private readonly specks = new Specks();
  /** Steers a little by herself, round what is in the way. */
  isHelped = true;
  private readonly bits = new Bits();
  private readonly car = new CarView(this.stock);
  /** What she is when she isn't a car. */
  private readonly wonky = new Wonky(this.stock, this.specks, this.car);
  /** Whatever is happening by itself. */
  private readonly happenings = new Happenings(
    this.stock,
    this.specks,
    this.car
  );
  /** The open sea bed stays as it was left while she is off on a job. */
  private home: { view: Scenery; session: Session } | null = null;
  /** The door in its sand. */
  private door: DoorView | null = null;
  /** The land she stepped out of to the garage. */
  private away: { view: Scenery; session: Session } | null = null;
  /** Somebody else's car, for a bit. */
  private swapped: { car: CarId; look: CarLook } | null = null;
  /** The Titanic, her yard and her lost parts: only in the open. */
  private titanic: TitanicView | null = null;
  private readonly noise: DataTexture;
  private readonly tracks = new Tracks(0x2a1c10);
  private readonly arrow: Mesh;
  private arrowYaw = 0;
  private readonly chain: Shoal;
  private progress: Progress = newProgress();
  private readonly thumb: Stick = { x: 0, y: 0 };
  private camYaw = Math.PI;
  private readonly look = new Vector3();
  private isCut = true;
  private shake = 0;
  /** How she turns, eased; the camera's lean, and its spring on landing. */
  private lead = 0;
  private roll = 0;
  private dip = 0;
  private dipV = 0;
  private dipped = 0;
  private hold = 0;
  private left = 0;
  private beat = 0;
  private t = 0;
  /** Seconds in this stage; heaves so far, and since the last one. */
  private stageT = 0;
  private leftAt: { x: number; z: number; yaw: number } | null = null;
  private overAt: { run: object; yaw: number } | null = null;
  private heaves = 0;
  private heaveT = 9;
  private drainS = DRAIN_S;
  private awake = -1;
  private raf = 0;
  private last = 0;
  private slow = 0;
  private quick = 0;
  private ratio = 1;
  /** Glow, sun rays and grading; null where the device can't keep up. */
  private post: Post | null = null;
  private size = { w: 1, h: 1 };
  /** What the garage is showing off. */
  spin = 0;
  /** Up over her or down by the ground, how near, and the part looked at. */
  private rise = 0.2;
  private near = 1;
  private spotOn: Parameters<CarView["spot"]>[0] | null = null;
  /** The garage looks at what is being changed; null, all of her. */
  lookAt(part: Parameters<CarView["spot"]>[0] | null): void {
    if (part === this.spotOn) return;
    this.spotOn = part;
    this.near = 1;
    this.rise = part === "wheel" ? 0.12 : part === "low" ? 0.1 : 0.2;
    // Round the short way to where it is seen best.
    const yaw = part ? this.car.spot(part).yaw : 0.7;
    this.spin += turnTo(this.spin, this.openYaw(yaw));
  }
  /** As near to `want` as she can be seen from with no lamp post in front. */
  private openYaw(want: number): number {
    const { world } = this.view;
    const { drive: d } = this.session;
    const home = world.marks.find((m) => m.id === "lighthouse");
    const lamps = home
      ? HOME_LAMPS.map(([x, z]) => ({ x: home.x - x, z: home.z - z, r: 1.9 }))
      : [];
    const isShut = (off: number) => {
      const a = d.yaw + want + off;
      for (let far = 8 * this.car.size; far <= 34; far += 2) {
        const x = d.x + Math.cos(a) * far;
        const z = d.z + Math.sin(a) * far;
        for (const one of [...lamps, ...world.solidsNear(x, z)])
          if (Math.hypot(one.x - x, one.z - z) < one.r + 1.8 + far * 0.12)
            return true;
      }
      return false;
    };
    const tries = [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1];
    return want + (tries.find((off) => !isShut(off)) ?? 0);
  }
  /** A finger on the floor: round her, and up and down. */
  turn(across: number, up: number): void {
    this.spin += across;
    this.rise = clamp(this.rise + up, 0.02, 1.1);
  }
  zoom(by: number): void {
    this.near = clamp(this.near * by, 0.45, 1.6);
  }
  /** A small picture of her in `look`, for "My builds". */
  snap(look: CarLook): string {
    const { car, camera: cam, renderer: r } = this;
    const { drive: d } = this.session;
    const was = this.worn;
    const [fov, size] = [cam.fov, car.size];
    const at = cam.position.clone();
    const turned = cam.quaternion.clone();
    car.dress(this.progress.car, look);
    car.size = car.goal;
    car.update(d, () => d.y, 1 / 60);
    const far = (car.reach * car.size + 1) / Math.tan(0.24);
    cam.fov = 30;
    cam.clearViewOffset();
    this.aside = -1;
    const mid = d.y + car.tall * car.size * 0.42;
    const a = d.yaw + 0.8;
    cam.position.set(
      d.x + Math.cos(a) * far * 0.95,
      mid + far * 0.28,
      d.z + Math.sin(a) * far * 0.95
    );
    cam.lookAt(d.x, mid, d.z);
    cam.updateProjectionMatrix();
    r.render(this.view.scene, cam);
    const small = document.createElement("canvas");
    small.width = 280;
    small.height = 210;
    const { width: w, height: h } = r.domElement;
    // The middle of it, 4 to 3.
    const high = Math.min(h, (w * 3) / 4);
    small
      .getContext("2d")
      ?.drawImage(
        r.domElement,
        (w - (high * 4) / 3) / 2,
        (h - high) / 2,
        (high * 4) / 3,
        high,
        0,
        0,
        280,
        210
      );
    car.dress(this.progress.car, was);
    car.size = size;
    cam.fov = fov;
    cam.position.copy(at);
    cam.quaternion.copy(turned);
    cam.updateProjectionMatrix();
    return small.toDataURL("image/jpeg", 0.82);
  }
  /** The hydraulics, or a bang from the pipes, to show what was put on. */
  hop(): void {
    this.car.hop();
  }
  pop(): void {
    this.car.pop();
  }

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly host: Host
  ) {
    const r = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer = r;
    r.toneMapping = NeutralToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    r.info.autoReset = false;
    this.post = Post.make(r);
    this.ratio = Math.min(window.devicePixelRatio || 1, this.post ? 1.75 : 2);
    this.noise = noiseTexture();
    AIR.uGrain.value = this.noise;
    AIR.uGrainOn.value = 1;
    this.arrow = new Mesh(
      arrowGeometry(),
      new MeshStandardMaterial({
        color: 0xf2571a,
        emissive: 0xf2571a,
        emissiveIntensity: 0.45,
        roughness: 0.4,
      })
    );
    this.arrow.visible = false;
    this.chain = new Shoal(
      chainLink(),
      new MeshStandardMaterial({
        color: 0xb9b3a8,
        metalness: 0.8,
        roughness: 0.35,
      }),
      40
    );
    this.resize();
  }

  // ---- What React asks for

  setProgress(p: Progress): void {
    this.progress = p;
    this.dress();
    if (!this.view) return;
    this.session.stats = statsOf(p);
    const home = this.home?.session;
    if (home?.hunt) syncHunt(this.home!.view.world, home.hunt, p.titanic);
    if (home) this.layPieces(home, this.home!.view.world);
    this.view.setStars((k) => p.stars[`${this.view.world.sea.id}-${k}`] ?? 0);
    if (this.view instanceof LandScene) this.view.setLands(p.lands);
    const { land } = this.session;
    if (land?.id === "middle")
      for (const { id } of LANDS)
        land.n[awakeKey(id)] = isLandOpen(p, id) ? 1 : 0;
  }
  /** Of the cars to find, only what she hasn't got. */
  private layPieces(s: Session, w: World): void {
    const got = this.progress.pieces;
    s.pieces = (w.open?.pieces ?? []).filter((p) => !hasPiece(got, p.car, p.i));
  }
  private dress(): void {
    const { car, look } = this.swapped ?? {
      car: this.progress.car,
      look: lookNow(this.progress),
    };
    this.car.dress(car, look);
    this.worn = look;
  }
  private towing = 0;
  private worn: CarLook = lookNow(newProgress());

  /** "title": the sea is full to the brim, and she waits on the chain. */
  open(stage: "title" | "drive"): void {
    this.toOpen();
    this.go(stage);
    if (stage === "title") this.park();
  }

  /** Back in the open, just as it was. */
  private toOpen(): void {
    if (!this.home) {
      this.show3d(
        new SeaScene(
          makeOpen(Math.random()),
          this.stock,
          this.specks,
          this.noise,
          this.renderer,
          this.font
        )
      );
      const w = this.view.world;
      this.titanic = new TitanicView(w, this.stock, this.specks, w.open!.dock);
      this.view.scene.add(this.titanic.group);
      this.fresh();
      this.home = { view: this.view, session: this.session };
      const { world, scene } = this.view;
      const at = world.open!.door;
      this.door = new DoorView(
        this.stock,
        this.specks,
        { ...at, y: world.ground(at.x, at.z) },
        0xb9a7ff
      );
      scene.add(this.door.root);
    } else if (this.view !== this.home.view) {
      this.show3d(this.home.view);
      this.session = this.home.session;
      this.session.secrets = this.session.secrets.filter(
        (x) => !this.progress.secrets.includes(x.id)
      );
    }
    this.session.stats = statsOf(this.progress);
  }

  private load(sea: SeaId, isCanyon: boolean): void {
    const seed = Math.random();
    const world = isCanyon ? makeCanyon(sea, seed) : makeSea(sea, seed);
    this.show3d(
      new SeaScene(
        world,
        this.stock,
        this.specks,
        this.noise,
        this.renderer,
        this.font
      )
    );
    this.fresh();
    this.setProgress(this.progress);
  }

  /** Puts another world up. */
  private show3d(view: Scenery): void {
    this.chain.mesh.visible = !(view instanceof LandScene);
    const mine = [
      this.car.root,
      this.wonky.group,
      this.happenings.group,
      this.specks.points,
      this.bits.group,
      this.tracks.mesh,
      this.arrow,
      this.chain.mesh,
    ];
    const old = this.view;
    old?.scene.remove(...mine);
    if (old && old !== this.home?.view && old !== this.away?.view)
      old.dispose();
    this.view = view;
    view.scene.add(...mine);
    this.specks.clear();
    this.bits.clear();
    this.tracks.clear();
    this.renderer.compile(view.scene, this.camera);
  }

  private fresh(): void {
    this.session = newSession(
      this.view.world,
      statsOf(this.progress),
      Math.random(),
      this.progress.secrets
    );
    this.layPieces(this.session, this.view.world);
    if (this.view.world.open)
      this.session.hunt = newHunt(
        this.view.world,
        this.progress.titanic,
        Math.random
      );
    // What a job comes back to.
    if (this.home?.view === this.view) this.home.session = this.session;
  }

  /** The player is the Titanic just now. */
  get isShip(): boolean {
    return !!this.session.hunt?.isAboard && !this.session.run;
  }
  /** Up onto the bridge. */
  boardShip(): void {
    const { session: s, view } = this;
    if (!s.hunt || s.run) return;
    this.endSwap();
    const events: HuntEvent[] = [];
    board(view.world, s.hunt, s.drive, events);
    if (events.length === 0) return;
    this.camYaw = s.drive.yaw;
    for (const e of events) this.show(e);
    this.host.onEvents(events, s);
  }
  /** Back in her own car. */
  leaveShip(): void {
    const { hunt, drive: d } = this.home?.session ?? this.session;
    if (!hunt?.isAboard) return;
    const events: HuntEvent[] = [];
    ashore(this.home!.view.world, hunt, d, events);
    (this.home!.view as SeaScene).mend();
    for (const e of events) this.show(e);
    this.host.onEvents(events, this.session);
    this.isCut = true;
  }

  private go(stage: Stage): void {
    this.stage = stage;
    this.stageT = 0;
    this.isCut = true;
    this.left = 0;
    this.camYaw = this.session.drive.yaw;
    this.view.isAfloat = false;
    this.view.whirl = 0;
    this.awake = -1;
    const { drive: d } = this.session;
    this.view.cut(d.x, d.z);
  }

  /** On the slipway, facing away from the sea, the chain made fast. */
  private park(): void {
    const y = this.view.world.ground(PARK.x, PARK.z);
    this.session.drive = newDrive(PARK.x, y, PARK.z, 0);
    this.session.level = FULL;
    this.heaves = 0;
    this.heaveT = 9;
  }

  /** One heave on the chain; the last one has it. */
  pull(isAll = false): void {
    if (this.stage !== "title" || this.heaveT < 0.45) return;
    this.heaves = isAll ? 3 : this.heaves + 1;
    this.heaveT = 0;
    this.car.thump(0.6);
    const { x, z } = PARK;
    this.specks.burst(
      18,
      {
        kind: "drop",
        x: x - 36,
        y: FULL + 1,
        z,
        size: 1.6,
        life: 0.9,
        fall: 40,
        color: WHITE,
      },
      16,
      26
    );
    this.dust(x - 3, z, 12, 10);
    this.shake = Math.max(this.shake, 0.4 + 0.2 * this.heaves);
    this.host.onPulled(this.heaves);
    if (this.heaves < 3) return;
    this.drainS = isAll ? QUICK_S : DRAIN_S;
    this.stage = "drain";
    this.stageT = 0;
  }

  /** Straight to the bottom. */
  skipDrain(): void {
    if (this.stage === "drain")
      this.stageT = Math.max(this.stageT, this.drainS);
  }

  /** Through the door: a land, or one of its levels; `from`: the level she
   *  has just come out of. */
  land(
    land: PlaceId,
    level: LevelId | null,
    from: LevelId | Way | null = null
  ): void {
    const spec = landAt(land);
    const look = LAND_LOOKS[land];
    if (!spec) return;
    this.leaveShip();
    this.endSwap();
    this.dropAway();
    const { world, session } = enterLand(
      spec,
      level,
      statsOf(this.progress),
      Math.random()
    );
    const { home } = this;
    if (!level) comeFrom(session, from);
    // Whatever she was told to stay, she stays.
    const wonk = home?.session.wonk;
    if (!level && wonk && wonk.lasts > 1e6) setWonk(session, wonk.id);
    this.show3d(
      new LandScene(
        world,
        land,
        look,
        this.stock,
        this.specks,
        this.noise,
        this.renderer,
        this.font,
        !level
      )
    );
    if (this.view instanceof LandScene) this.view.car = this.car;
    this.session = session;
    this.setProgress(this.progress);
    this.go("drive");
  }
  private dropAway(): void {
    const { away } = this;
    this.away = null;
    if (away && away.view !== this.view) away.view.dispose();
  }

  /** Out in the open; after a job, by the board it was taken from. */
  free(): void {
    const { world } = this.view;
    if (this.session.land) {
      // Out of the door in the sand, the way she went in.
      this.toOpen();
      const w = this.view.world;
      const at = w.open!.door;
      this.session.drive = driveAt(w, {
        x: at.x - 40 * Math.cos(at.yaw),
        z: at.z - 40 * Math.sin(at.yaw),
        yaw: at.yaw + Math.PI,
      });
      this.session.atDoor = true;
    } else if (!world.open) {
      this.toOpen();
      const w = this.view.world;
      const b = w.open!.boards.find((q) => q.sea === world.sea.id);
      if (b)
        this.session.drive = driveAt(w, {
          x: b.x + 24 * Math.cos(b.yaw),
          z: b.z + 24 * Math.sin(b.yaw),
          // Along it: straight ahead, it would be in front of the camera.
          yaw: b.yaw + Math.PI / 2,
        });
    }
    this.go("drive");
  }

  /** Off the map: straight there. */
  travel(to: RegionId): void {
    this.endSwap();
    this.dropAway();
    this.toOpen();
    const w = this.view.world;
    this.session.drive = driveAt(w, w.open!.doors[to]);
    renewWonk(this.session);
    this.tracks.clear();
    this.specks.clear();
    this.go("drive");
  }

  job(id: JobId): void {
    this.leaveShip();
    const isWave = kindOf(id) === "wave";
    const sea = seaOf(id);
    const { world } = this.view;
    this.endSwap();
    // A job is for a car.
    if (this.home) setWonk(this.home.session, null);
    this.dropAway();
    if (
      world.open ||
      this.session.land ||
      world.isCanyon !== isWave ||
      world.sea.id !== sea
    )
      this.load(sea, isWave);
    else this.fresh();
    startRun(this.session, id);
    this.tracks.clear();
    this.specks.clear();
    this.go("drive");
  }

  garage(isOn: boolean): void {
    if (isOn && this.stage !== "garage") {
      this.leaveShip();
      this.endSwap();
      if (this.session.land)
        this.away = { view: this.view, session: this.session };
      this.toOpen();
      // The garage is at home, clear of rocks; she is put back afterwards.
      const { x, z, yaw } = this.session.drive;
      this.leftAt = { x, z, yaw };
      this.session.drive = driveAt(this.view.world, this.view.world.start);
      renewWonk(this.session);
      this.poseWonk();
      this.go("garage");
      this.spin = 0.7;
      this.spotOn = "side";
      this.lookAt(null);
      this.near = 1;
      this.rise = 0.2;
    } else if (!isOn && this.stage === "garage") {
      if (this.leftAt)
        this.session.drive = driveAt(this.view.world, this.leftAt);
      this.leftAt = null;
      const { away } = this;
      if (away) {
        this.show3d(away.view);
        setWonk(away.session, this.session.wonk?.id ?? null);
        this.session = away.session;
        this.away = null;
        this.setProgress(this.progress);
      }
      renewWonk(this.session);
      this.go("drive");
    }
  }

  /** Her own car again. */
  private endSwap(): void {
    if (!this.swapped) return;
    this.swapped = null;
    this.dress();
  }

  /**
   * Makes her one of the wonky things, for so many seconds or until told;
   * null: a car again. Out of a job only. What starts is told by the
   * session ("wonkon") on its next step; what is stopped here, here.
   */
  wonk(id: WonkId | null, lasts?: number): void {
    const { session: s } = this;
    if (s.run) return;
    const was = s.wonk;
    setWonk(s, id, lasts);
    if (this.stage === "garage") this.poseWonk();
    if (s.land && this.home) setWonk(this.home.session, id, lasts);
    if (!was || id) return;
    this.show({ kind: "wonkoff", id: was.id });
    this.host.onEvents([{ kind: "wonkoff", id: was.id }], s);
  }

  private poseWonk(): void {
    const { wonk, drive } = this.session;
    if (wonk) WONKS[wonk.id].show?.(drive, wonk);
  }

  /** Makes one of them happen, if there is room for it: tests, pictures. */
  happenNow(id: HappeningId): boolean {
    const { session: s } = this;
    if (!s.play || s.run) return false;
    return happen(
      {
        w: s.world,
        p: s.play,
        d: s.drive,
        size: this.car.size,
        isHonk: false,
        driven: [],
        steer: steerTo,
      },
      id,
      []
    );
  }

  honk(): void {
    this.isPing = this.stage === "drive";
    this.car.honk();
    if (this.isShip) this.titanic?.toot();
  }

  /** What she is in just now: a mystery box may have swapped it. */
  get wearing(): { car: CarId; look: CarLook } {
    return this.swapped ?? { car: this.progress.car, look: this.worn };
  }

  /** Something new about her: down she comes, in a cloud of paper. */
  ta(isNewCar: boolean): void {
    const { drive: d } = this.session;
    if (isNewCar) {
      this.leaveShip();
      this.endSwap();
    }
    this.car.thump(isNewCar ? 1 : 0.45);
    if (isNewCar) this.party(d.x, d.y + 5, d.z, 40);
  }
  /** Shows off what comes out of the back, in the garage. */
  blow(): void {
    this.blowT = 1.6;
  }
  private blowT = 0;

  // ---- Time

  start(): void {
    if (this.raf) return;
    this.last = 0;
    const frame = (now: number) => {
      this.raf = requestAnimationFrame(frame);
      const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : STEP;
      this.last = now;
      if (this.isPaused) return;
      this.watch(dt);
      this.tick(dt);
      this.render();
    };
    this.raf = requestAnimationFrame(frame);
  }
  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** Fewer dots when the device can't keep up. */
  private watch(dt: number): void {
    this.quick = this.quick * 0.95 + dt * 0.05;
    this.slow = this.quick > 0.023 ? this.slow + dt : 0;
    if (this.slow < 1.6 || this.ratio <= 0.8) return;
    this.slow = 0;
    if (this.post && (this.ratio < 1.35 || this.quick > 0.04)) {
      // Sharp comes before shiny; far too slow, and it goes at once.
      this.post.dispose();
      this.post = null;
    } else this.ratio = Math.max(0.8, this.ratio * 0.85);
    this.resize();
  }

  resize(): void {
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    this.size = { w, h };
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h, false);
    this.post?.resize(Math.floor(w * this.ratio), Math.floor(h * this.ratio));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.isCut = true;
  }

  /** Moves everything on by `dt`; tests call it straight. */
  tick(dt: number): void {
    this.t += dt;
    this.stageT += dt;
    this.heaveT += dt;
    this.shake *= Math.exp(-dt * 6);
    if (this.stage === "title" || this.stage === "drain") this.haul(dt);
    else if (this.stage === "drive") this.drive(dt);
    this.beat -= dt;
    if (this.beat <= 0) {
      this.beat = 0.1;
      this.host.onBeat(this.session, this.stage);
    }
    const { view, session: s } = this;
    const { drive: d } = s;
    const { world } = view;
    this.aim(dt);
    if (this.post) {
      const isRush = this.stage === "drive" && !this.isCalm;
      const go = isRush && (d.isTurbo || d.push > 0 || d.ride) ? 1 : 0;
      this.post.rush += (go - this.post.rush) * ease(go ? 5 : 3, dt);
    }
    this.camera.getWorldDirection(WAY);
    this.stock.car.value.set(d.x, d.z, Math.min(1.4, paceOf(d) / 40 + 0.3));
    this.stock.time.value = this.t;
    this.stock.sand.copy(view.mood.sandHigh);
    if (this.awake >= 0) this.awake += dt;
    view.update(
      dt,
      this.t,
      s,
      this.camera.position,
      WAY,
      this.awake,
      this.stage === "drive"
    );
    const road = (x: number, z: number, y: number) =>
      view.isAfloat ? d.y : roadAt(world, x, z, y).y;
    this.renderer.toneMappingExposure = view.mood.exposure;
    this.car.goal = statsHere(s).size ?? 1;
    if (view === this.home?.view) this.door?.update(dt, this.t, d.x, d.z);
    const { isShip } = this;
    view.size = isShip ? 4.4 * shipScale(s.stats) : this.car.size;
    const path = d.ride ? (world.rides?.[d.ride.i].path ?? null) : null;
    this.car.update(d, road, dt, path);
    this.wonky.update(d, s.wonk, dt, this.t, (x, z) => road(x, z, d.y + 2));
    this.happen(d, dt);
    // A level can have her be something else (the middle of a snowball).
    this.car.root.visible = !isShip && !s.land?.n.hidden;
    if (isShip && this.stage === "drive") this.plough(d, shipScale(s.stats));
    if (view === this.home?.view)
      this.titanic?.update(dt, this.t, s, this.camera.position, WAY);
    if (this.stage === "drive" && !view.isAfloat && !isShip) {
      if (this.wonky.hasWheels && !s.land?.n.bare) {
        this.tracks.bank.copy(view.mood.sandHigh);
        this.tracks.update(d, paceOf(d), world.ground, dt);
      }
      this.kick(d, dt);
      if (this.wonky.hasBody && d.downT < 0 && (paceOf(d) > 12 || d.ride))
        puff(
          this.specks,
          this.worn.trail,
          (out) => this.car.tail(out),
          { x: d.vx, z: d.vz },
          {
            dt,
            t: this.t,
            isFast: d.isTurbo || d.push > 0 || !!d.ride,
            size: this.car.size,
          }
        );
    }
    if (this.stage === "garage" && this.blowT > 0) {
      this.blowT -= dt;
      puff(
        this.specks,
        this.worn.trail,
        (out) => this.car.tail(out),
        { x: -90 * Math.cos(d.yaw), z: -90 * Math.sin(d.yaw) },
        { dt, t: this.t, isFast: true, size: this.car.size }
      );
    }
    this.point(d, dt);
    this.bits.update(dt, world.ground);
    this.specks.update(dt, (this.size.h * this.renderer.getPixelRatio()) / 2);
  }

  private drive(dt: number): void {
    const { session: s, view } = this;
    if (this.hold > 0) {
      // A hit is felt: time stops for a blink.
      this.hold -= dt;
      return;
    }
    // The thumb is never quite still: follow it, a breath behind.
    const k = ease(20, dt);
    this.thumb.x += (this.stick.x - this.thumb.x) * k;
    this.thumb.y += (this.stick.y - this.thumb.y) * k;
    if (this.stick.x === 0 && this.stick.y === 0)
      this.thumb.x = this.thumb.y = 0;
    const gas = Math.min(1, Math.hypot(this.thumb.x, this.thumb.y));
    const way = Math.atan2(this.thumb.x, -this.thumb.y);
    const input = {
      yaw:
        gas > 0.05
          ? // A little to the side turns her less than that little.
            this.camYaw +
            way *
              (s.land?.level?.cam
                ? 1
                : 0.78 + 0.22 * Math.min(1, Math.abs(way) / 1.6))
          : s.drive.yaw,
      gas: gas > 0.05 ? gas : 0,
      isTurbo: this.isTurbo,
      isPing: false,
    };
    this.left = Math.min(0.1, this.left + dt);
    const events: SessionEvent[] = [];
    while (this.left >= STEP) {
      this.left -= STEP;
      input.isPing = this.isPing;
      this.isPing = false;
      s.isHelped = this.isHelped;
      if (this.isAdrift()) this.adrift();
      else events.push(...stepSession(s, input));
    }
    if (events.length > 0) {
      for (const e of events) this.show(e);
      this.host.onEvents(events, s);
    }
    const isAfloat = this.isAdrift();
    if (isAfloat && !view.isAfloat) this.awake = 0;
    view.isAfloat = isAfloat;
  }

  /** The sea has her: she lost to the tide, or to the wave. */
  private isAdrift(): boolean {
    const { run, drive: d, level } = this.session;
    if (!run?.end || run.end.isWin) return false;
    return run.kind === "wave" || (run.kind === "treasure" && level > d.y - 9);
  }
  private adrift(): void {
    const { session: s, view, t } = this;
    const { drive: d } = s;
    const run = s.run!;
    d.isAir = false;
    d.turn = d.turnV = 0;
    d.t += STEP;
    const k = ease(3, STEP);
    if (run.kind === "wave") {
      // Up on top of it, all the way home.
      const { sea } = view.world;
      run.waveX = Math.min(run.waveX + 34 * STEP, 2440);
      const x = run.waveX - 4;
      const y =
        canyonFloor(x) + waveTop(t, d.z - canyonMid(sea, run.waveX - 7)) + 0.6;
      d.x += (x - d.x) * k;
      d.z += (canyonMid(sea, x) + 10 * Math.sin(t * 0.7) - d.z) * k;
      d.y += (y - d.y) * ease(9, STEP);
      d.yaw += 0.5 * Math.sin(t * 0.6) * STEP;
      d.vx = 34;
      d.vz = 0;
      return;
    }
    s.level = Math.min(FULL - 5, s.level + 2.4 * STEP);
    d.vx *= 0.97;
    d.vz *= 0.97;
    d.x += d.vx * STEP;
    d.z += d.vz * STEP;
    d.y += (s.level - 1.5 + 0.5 * Math.sin(t * 1.9) - d.y) * k;
    d.yaw += 0.22 * STEP;
  }

  /** Weeds, crates and barrels: straight through them, in a cloud. */
  private plough(d: Drive, k: number): void {
    this.sincePlough += 1;
    if (this.sincePlough < 5 || d.isAir) return;
    this.sincePlough = 0;
    let n = 0;
    const gone = (at: Vector3) => {
      n += 1;
      if (n > 3) return;
      this.dust(at.x, at.z, 4, 14);
    };
    const sea = this.view as SeaScene;
    for (const u of [-24, -8, 8, 24, 34])
      sea.plough(
        d.x + Math.cos(d.yaw) * u * k,
        d.z + Math.sin(d.yaw) * u * k,
        SHIP.beam * k,
        gone
      );
    if (n > 0 && paceOf(d) > 20) this.shake = Math.max(this.shake, 0.25);
  }
  private sincePlough = 0;

  /** The chain, the heaves, and the sea going down the hole. */
  private haul(dt: number): void {
    const { session: s, view } = this;
    const { drive: d } = s;
    const { world } = view;
    const isOut = this.stage === "drain";
    const jerk =
      this.heaveT < 1
        ? Math.sin(Math.min(1, this.heaveT / 0.16) * 1.5708) *
          (isOut ? 1 : 1 - smooth(0.2, 0.9, this.heaveT))
        : isOut
          ? 1
          : 0;
    const k = isOut ? smooth(0, this.drainS, this.stageT) : 0;
    const x = PARK.x + jerk * (isOut ? 12 : 5);
    d.vx = this.heaveT < 0.9 ? 26 : 0;
    d.x += (x - d.x) * ease(22, dt);
    d.y = world.ground(d.x, d.z);
    if (this.heaveT < 0.7) this.dust(d.x - 3, d.z, 1, 9);
    // Round she comes, to see.
    const turn = smooth(0.35, 0.85, this.stageT / this.drainS);
    d.yaw = isOut ? -Math.PI * turn : 0;
    s.level = isOut
      ? FULL - (FULL + 42) * smooth(0.12, 1, this.stageT / this.drainS) ** 1.25
      : FULL;
    view.whirl = isOut ? smooth(0, 0.2, k) * (1 - 0.3 * smooth(0.8, 1, k)) : 0;

    // Links from her tail down into the sea.
    this.chain.start();
    if (!isOut || this.stageT < 0.7) {
      const sag = 2.2 * (1 - jerk) + 0.2;
      const shiver = this.heaveT < 0.8 ? 0.25 * Math.sin(this.t * 60) : 0;
      let px = d.x - 5.5;
      let py = d.y + 1.6;
      for (let i = 0; i < 34; i += 1) {
        const u = (i + 1) / 34;
        const qx = d.x - 5.5 - u * 62;
        const line = lerp(
          d.y + 1.6,
          world.ground(qx, 0) + 0.4,
          Math.min(1, u * 2.2)
        );
        const qy = Math.max(
          world.ground(qx, 0) + 0.45,
          line -
            Math.sin(Math.min(1, u * 2.4) * Math.PI) * sag +
            shiver * (1 - u)
        );
        this.chain.put(
          (px + qx) / 2,
          (py + qy) / 2,
          0,
          0,
          1,
          Math.atan2(qy - py, qx - px),
          i % 2 ? Math.PI / 2 : 0
        );
        px = qx;
        py = qy;
      }
    }
    this.chain.done();
    if (isOut && this.stageT < this.drainS && Math.random() < dt * 30)
      this.specks.burst(
        1,
        {
          kind: "dust",
          x: 0,
          y: Math.max(2, s.level * 0.3),
          z: 0,
          size: 9,
          life: 1.4,
          grow: 1,
          color: WHITE,
        },
        22,
        18
      );
    if (isOut && this.stageT >= this.drainS + 0.25) {
      s.level = -40;
      view.whirl = 0;
      const at = { ...d };
      this.fresh();
      this.session.drive = newDrive(at.x, at.y, at.z, Math.PI);
      this.stage = "drive";
      this.stageT = 0;
      this.left = 0;
      this.camYaw = Math.PI;
      this.host.onDrained();
    }
  }

  // ---- What is seen of it

  private dust(x: number, z: number, n: number, out: number): void {
    const { mood, world } = this.view;
    this.specks.burst(
      n,
      {
        kind: "dust",
        x,
        y: world.ground(x, z) + 0.6,
        z,
        size: 3.4,
        life: 0.9,
        grow: 0.9,
        color: DUSTY.copy(mood.sandHigh),
      },
      out,
      6
    );
  }

  /** Sand off the wheels; spray where it is wet. */
  private kick(d: Drive, dt: number): void {
    const pace = paceOf(d);
    if (d.isAir || d.ride || pace < 9) return;
    this.sparks(d, dt);
    const isWet = d.depth > 0.1;
    const ice = this.view.world.ice(d.x, d.z);
    const many = isWet ? 60 : d.slide > 9 ? 70 : pace > 30 ? 26 : 9;
    if (Math.random() > many * dt) return;
    // Chips of ice.
    const isChip = ice > 0.5 && Math.random() < 0.6;
    const c = Math.cos(d.yaw);
    const s = Math.sin(d.yaw);
    const side = Math.random() < 0.5 ? -2.4 : 2.4;
    this.specks.add({
      kind: isWet || isChip ? "drop" : "dust",
      x: d.x - c * 3.2 - s * side,
      y: d.y + 0.6 + (isWet ? d.depth : 0),
      z: d.z - s * 3.2 + c * side,
      vx: -d.vx * 0.12 + (Math.random() - 0.5) * 8,
      vy: isWet ? 14 + 8 * Math.random() : 3 + 3 * Math.random(),
      vz: -d.vz * 0.12 + (Math.random() - 0.5) * 8,
      size: isWet ? 1.3 : isChip ? 0.7 : 2.4 + 1.6 * Math.random(),
      life: isWet ? 0.7 : 0.8,
      fall: isWet ? 40 : 2,
      grow: isWet ? 0 : 1.3,
      color: isWet || ice > 0.5 ? WHITE : DUSTY.copy(this.view.mood.sandHigh),
    });
  }

  /** A long slide throws sparks: blue, then gold, then pink. */
  private sparks(d: Drive, dt: number): void {
    const n = driftOf(d);
    if (n === 0) return;
    const c = Math.cos(d.yaw);
    const s = Math.sin(d.yaw);
    for (const side of [-2.4, 2.4]) {
      if (Math.random() > (34 + 14 * n) * dt) continue;
      this.specks.add({
        kind: "star",
        x: d.x - c * 3 - s * side,
        y: d.y + 0.7,
        z: d.z - s * 3 + c * side,
        vx: d.vx * 0.45 + (Math.random() - 0.5) * 16,
        vy: 7 + 9 * Math.random(),
        vz: d.vz * 0.45 + (Math.random() - 0.5) * 16,
        size: 1.5 + 0.35 * n,
        life: 0.34,
        fall: 40,
        color: SPARKS[n - 1],
      });
    }
  }

  /** To bits, and she goes on through them. */
  private crash(e: Extract<SessionEvent, { kind: "crash" }>): void {
    this.bits.smash(e.what, e, e.vx, e.vz);
    const { dust } = stuffOf(e.what);
    this.specks.burst(
      Math.round(5 + 2 * Math.min(5, e.r)),
      {
        kind: "dust",
        x: e.x,
        y: e.y + e.r * 0.6,
        z: e.z,
        size: 2 + 0.9 * Math.min(4, e.r),
        life: 0.75,
        grow: 1,
        color: DUSTY.set(dust),
      },
      9 + 2 * e.r,
      9
    );
    // The big ones are felt.
    this.shake = Math.max(this.shake, Math.min(0.6, 0.1 + 0.09 * e.r));
    if (e.r > 3 && !this.isCalm) this.hold = 0.035;
  }

  private show(e: SessionEvent): void {
    const { specks, session: s } = this;
    const { drive: d } = s;
    this.titanic?.show(e, d);
    const at = { x: d.x, y: d.y + 2.5, z: d.z };
    switch (e.kind) {
      case "land":
        this.car.thump(e.hard);
        this.dipV -= 5 + 24 * e.hard;
        if (e.hard > 0.2) this.dust(d.x, d.z, 6 + 16 * e.hard, 8 + 16 * e.hard);
        if (e.hard > 0.45) this.shake = Math.max(this.shake, e.hard * 0.8);
        break;
      case "trick":
        specks.burst(
          10 + 10 * e.turns,
          {
            kind: "star",
            ...at,
            size: 3.6,
            life: 0.8,
            fall: 20,
            color: GOLD,
          },
          26,
          24
        );
        break;
      case "botch":
        this.hold = 0.05;
        this.shake = 1;
        specks.burst(
          8,
          { kind: "star", ...at, y: d.y + 7, size: 2.6, life: 1, color: PEARL },
          8,
          5
        );
        break;
      case "bump":
        this.shake = Math.max(this.shake, e.hard);
        specks.burst(
          8,
          {
            kind: "dust",
            x: e.x,
            y: d.y + 2,
            z: e.z,
            size: 2.4,
            life: 0.5,
            grow: 1,
            color: PEARL,
          },
          14,
          8
        );
        break;
      case "crash":
        this.crash(e);
        break;
      case "zoom":
        specks.burst(
          8 + 7 * e.n,
          {
            kind: "star",
            ...at,
            size: 2 + 0.5 * e.n,
            life: 0.5,
            fall: 24,
            color: SPARKS[e.n - 1],
          },
          20,
          12
        );
        break;
      case "pad":
      case "spout":
        specks.burst(
          16,
          {
            kind: e.kind === "pad" ? "star" : "drop",
            ...at,
            size: e.kind === "pad" ? 2.8 : 1.8,
            life: 0.7,
            fall: 30,
            color: e.kind === "pad" ? GOLD : WHITE,
          },
          20,
          20
        );
        break;
      case "spat":
        specks.burst(
          34,
          {
            kind: "drop",
            x: 0,
            y: 4,
            z: 0,
            size: 2.2,
            life: 1.2,
            fall: 45,
            color: WHITE,
          },
          22,
          48
        );
        break;
      case "pearl":
        specks.burst(
          e.item === "chest" ? 16 : 4,
          {
            kind: "star",
            x: e.x,
            y: e.y,
            z: e.z,
            size: 2.4,
            life: 0.5,
            color: e.item === "pearl" ? PEARL : GOLD,
          },
          10,
          9
        );
        break;
      case "dig":
      case "secret":
        this.hold = 0.05;
        this.dust(e.x, e.z, 18, 20);
        this.party(e.x, d.y + 3, e.z, 26);
        break;
      case "tip":
      case "bank":
        this.party(d.x, d.y + 5, d.z, 14 + 6 * (e.kind === "tip" ? e.n : 3));
        break;
      case "gate":
        specks.burst(
          8,
          { kind: "star", ...at, size: 2.6, life: 0.5, color: GOLD },
          16,
          12
        );
        break;
      case "fish":
      case "slop":
        specks.burst(
          14,
          {
            kind: "drop",
            ...at,
            size: 1.4,
            life: 0.7,
            fall: 45,
            color: WHITE,
          },
          14,
          18
        );
        break;
      case "hit":
        this.hold = 0.09;
        this.shake = 1;
        this.party(e.x, d.y + 3, e.z, 20);
        break;
      case "piece": {
        const y = this.view.world.ground(e.x, e.z);
        this.hold = 0.08;
        this.car.thump(1);
        // Her own copy is a frame behind: this one was still to get.
        const isLast =
          withPiece(this.progress.pieces, e.car, e.i)[e.car] === ALL_PIECES;
        this.party(e.x, y + 5, e.z, isLast ? 120 : 40);
        if (isLast) this.shake = 0.6;
        break;
      }
      case "ride":
        this.party(d.x, d.y + 5, d.z, 16);
        break;
      case "off":
        if (!this.view.world.rides?.[e.i].shot) break;
        this.shake = 1;
        this.party(d.x, d.y, d.z, 40);
        specks.burst(
          26,
          {
            kind: "dust",
            ...at,
            size: 7,
            life: 1.2,
            grow: 1.4,
            color: WHITE,
          },
          24,
          14
        );
        break;
      case "boing":
        this.car.thump(1);
        specks.burst(
          12,
          { kind: "star", ...at, y: d.y, size: 3, life: 0.6, color: GOLD },
          22,
          8
        );
        break;
      case "knock":
        if (e.hard < 0.12) break;
        if (e.hard > 0.5) this.shake = Math.max(this.shake, 0.5 * e.hard);
        specks.burst(
          3 + Math.round(6 * e.hard),
          {
            kind: "star",
            x: e.x,
            y: e.y,
            z: e.z,
            size: 2.8,
            life: 0.45,
            color: PEARL,
          },
          18,
          14
        );
        break;
      case "score":
        this.hold = 0.06;
        this.party(e.x, this.view.world.ground(e.x, e.z) + 6, e.z, 60);
        break;
      case "hoop":
        this.party(e.x, e.y, e.z, 24);
        break;
      case "bonk":
        this.shake = Math.max(this.shake, 0.3 + 0.6 * e.hard);
        this.hold = Math.max(this.hold, 0.04);
        specks.burst(
          12,
          {
            kind: "star",
            x: (e.x + d.x) / 2,
            y: d.y + 3,
            z: (e.z + d.z) / 2,
            size: 4,
            life: 0.6,
            color: GOLD,
          },
          20,
          16
        );
        break;
      case "surprise":
        this.party(e.x, e.y, e.z, 60);
        if (e.id === "swap") {
          let car = anyCar(Math.random);
          while (car === this.progress.car) car = anyCar(Math.random);
          this.swapped = { car, look: theirLook(Math.random, car) };
          this.dress();
        }
        break;
      case "happen":
        this.shake = Math.max(this.shake, this.happenings.show(e));
        break;
      case "wonkon":
      case "wonkoff":
        this.poof(d.x, d.y + 3, d.z);
        break;
      case "surpriseover":
        if (e.id !== "swap") break;
        this.party(d.x, d.y + 3, d.z, 30);
        this.endSwap();
        break;
      case "parton":
        this.shake = Math.max(this.shake, 0.7);
        break;
      case "aboard":
        this.camYaw = d.yaw;
        break;
      case "present":
        this.party(e.x, this.view.world.ground(e.x, e.z) + 6, e.z, 40);
        break;
      case "over":
        if (e.end.isWin) this.party(d.x, d.y + 6, d.z, 70);
        else if (this.isAdrift())
          specks.burst(
            40,
            {
              kind: "drop",
              ...at,
              size: 2.4,
              life: 1.2,
              fall: 40,
              color: WHITE,
            },
            26,
            34
          );
        break;
      case "goldgnome":
        this.hold = 0.05;
        this.party(e.x, e.y + 4, e.z, 50);
        break;
      case "won":
        this.hold = 0.08;
        this.shake = 0.6;
        this.party(d.x, d.y + 6, d.z, 80);
        break;
      case "fell":
        // Straight there: no long swoop back up.
        this.isCut = true;
        this.puffs("dust", d.x, d.y - 3, d.z, 16);
        break;
      case "puff":
        this.puffs(e.what, e.x, e.y, e.z, e.n);
        break;
      default:
    }
  }
  /** Whoever is about, and one corner down without its wheel. */
  private happen(d: Drive, dt: number): void {
    const { happenings, car, stage, session: s } = this;
    if (s.play) s.play.isWheeled = car.tyres !== null;
    happenings.update(dt, stage === "drive" ? s.play : null, d);
    if (car.lost !== happenings.lost) car.thump(0.8);
    car.lost = happenings.lost;
    if (car.lost < 0) return;
    const w = car.wheelsAt[0];
    if (!w || s.wonk) return;
    car.place({
      ...LEVEL,
      up: -0.3,
      pitch: -0.09 * Math.sign(w.x),
      roll: 0.13 * Math.sign(w.z) + 0.03 * Math.sin(this.t * 23),
    });
  }

  /** What a land asks for, by name. */
  private puffs(
    what: PuffKind,
    x: number,
    y: number,
    z: number,
    n: number
  ): void {
    if (what === "party") return this.party(x, y, z, n);
    const [kind, color, size, life, fall, out, up] = PUFFS[what];
    this.specks.burst(
      n,
      { kind, x, y, z, size, life, fall, color, grow: kind === "dust" ? 1 : 0 },
      out,
      up
    );
  }
  /** A big soft cloud: something went in, and something else comes out. */
  private poof(x: number, y: number, z: number): void {
    const size = 2.6 + 1.6 * this.car.size;
    for (const color of [WHITE, POOF])
      this.specks.burst(
        color === WHITE ? 22 : 14,
        { kind: "blob", x, y, z, size, life: 0.6, grow: 0.9, color },
        27,
        15
      );
    this.party(x, y, z, 25);
  }
  private party(x: number, y: number, z: number, n: number): void {
    for (const color of PARTY)
      this.specks.burst(
        Math.ceil(n / PARTY.length),
        { kind: "paper", x, y, z, size: 1.5, life: 2, fall: 22, color },
        20,
        30
      );
  }

  private point(d: Drive, dt: number): void {
    const goal = this.view.goal ?? this.titanic?.goal ?? null;
    const far = goal ? Math.hypot(goal.x - d.x, goal.z - d.z) : 0;
    const isOn = this.stage === "drive" && goal !== null && far > 16;
    this.arrow.visible = isOn;
    if (!isOn || !goal) return;
    const yaw = Math.atan2(goal.z - d.z, goal.x - d.x);
    this.arrowYaw += turnTo(this.arrowYaw, yaw) * ease(12, dt);
    // Leaning back to face whoever is driving: flat, it is only a line.
    this.arrow.quaternion
      .setFromAxisAngle(
        LEAN.set(1, 0, 0)
          .applyQuaternion(this.camera.quaternion)
          .setY(0)
          .normalize(),
        0.75
      )
      .multiply(SPIN.setFromAxisAngle(UP, -this.arrowYaw));
    this.arrow.position.set(
      d.x,
      d.y +
        4 +
        (this.car.tall + 0.5) * this.car.size +
        this.wonky.up +
        0.4 * Math.sin(this.t * 5),
      d.z
    );
  }

  /** The side to look at her from with the fewest rocks in the way. */
  private clearYaw(d: Drive, far: number): number {
    const { world } = this.view;
    let best = d.yaw + 0.7;
    let least = Infinity;
    for (const off of [0.7, -0.7, 1.4, -1.4, 2.2, -2.2, 3.1]) {
      let blocked = 0;
      for (let u = 0.25; u <= 1; u += 0.25) {
        // It drifts round, so a little further on has to be clear too.
        const yaw = d.yaw + off + 0.15;
        const x = d.x + Math.cos(yaw) * far * u;
        const z = d.z + Math.sin(yaw) * far * u;
        const eye = d.y + 3 + 10 * u;
        if (world.ground(x, z) > eye - 2) blocked += 1;
        for (const one of world.solidsNear(x, z))
          if (
            one.foot + one.h > eye - 2 &&
            Math.hypot(one.x - x, one.z - z) < one.r + 2
          )
            blocked += 1;
      }
      if (blocked < least) {
        least = blocked;
        best = d.yaw + off;
      }
    }
    return best;
  }

  private aim(dt: number): void {
    const { camera: cam, view } = this;
    const { world } = view;
    const s = this.session;
    const { drive: d, run } = s;
    // A tall screen stands further back.
    const tall = clamp((1.15 - cam.aspect) / 0.7, 0, 1);
    const pace = paceOf(d);
    let fov = 50 + tall * 16;
    let quick = 9;
    let roll = 0;
    AIR.uSee.value.w = 0;
    if (
      this.stage === "title" ||
      (this.stage === "drain" && this.stageT < 0.9)
    ) {
      const sway = this.isCalm ? 0 : Math.sin(this.t * 0.16);
      EYE.set(337 + tall * 12, 57 + tall * 5, -19 - tall * 2 + 3 * sway);
      AT.set(292, 46.5 - tall * 5, 4);
      quick = 2.5;
      if (this.isCut) quick = 99;
    } else if (this.stage === "drain") {
      const u = this.stageT / this.drainS;
      const over = smooth(0, 0.3, u) * (1 - smooth(0.62, 0.98, u));
      const back = 30 * (1 + tall * 0.45);
      EYE.set(
        d.x + back - 118 * over,
        d.y + 14 + tall * 6 + 62 * over,
        -46 * over
      );
      AT.set(lerp(d.x - 14, 10, over), lerp(d.y + 3, 4, over), 0);
      quick = this.isCalm ? 6 : 3.2;
    } else if (this.stage === "garage") {
      // All of her, in what the panel leaves (`render` moves her over there).
      const { w, h } = this.size;
      const { panel } = this;
      const room = Math.min((w - panel.w) * 0.94, (h - panel.h) * 1.15) / h;
      fov = 40;
      const spot = this.spotOn && this.car.spot(this.spotOn);
      const reach = spot ? Math.min(spot.far, this.car.reach) : this.car.reach;
      const far =
        ((reach *
          this.car.size ** (spot ? 1 : 0.8) *
          (this.session.wonk ? 1.42 : 1) +
          (spot ? 0 : this.wonky.up * 0.3 + 0.8)) /
          (Math.tan((fov * Math.PI) / 360) * room)) *
        this.near;
      const a =
        this.spin +
        (this.isCalm ? 0 : (spot ? 0.1 : 0.25) * Math.sin(this.t * 0.22));
      const size = this.car.size;
      const mid =
        d.y +
        (spot ? spot.at[1] : this.car.tall * 0.48) * size +
        this.wonky.up * 0.5;
      const c = Math.cos(d.yaw);
      const si = Math.sin(d.yaw);
      const ox = spot ? spot.at[0] * size : 0;
      const oz = spot ? spot.at[2] * size : 0;
      AT.set(d.x + ox * c - oz * si, mid, d.z + ox * si + oz * c);
      const flat = Math.cos(this.rise) * far;
      EYE.set(
        AT.x + Math.cos(d.yaw + a) * flat,
        mid + Math.sin(this.rise) * far,
        AT.z + Math.sin(d.yaw + a) * flat
      );
      EYE.y = Math.max(EYE.y, world.ground(EYE.x, EYE.z) + 0.7);
      quick = 5;
    } else if (
      s.hunt &&
      !run &&
      this.titanic?.watch(s.hunt, d, EYE, AT, tall)
    ) {
      quick = 2.6;
    } else if (s.land?.level?.cam && s.land.wonT <= 0.35) {
      // The level looks at it its own way.
      const c = s.land.level.cam({
        q: s.land,
        d,
        world: world as LandWorld,
        tall,
      });
      EYE.set(...c.eye);
      AT.set(...c.at);
      fov = c.fov ?? fov;
      quick = c.quick ?? 9;
      this.camYaw = Math.atan2(c.at[2] - c.eye[2], c.at[0] - c.eye[0]);
    } else if (run?.phase === "over" || (s.land && s.land.wonT > 0.35)) {
      const over = run ?? s.land!;
      const far = (30 + tall * 14) * Math.max(1, this.car.size);
      if (this.overAt?.run !== over)
        this.overAt = { run: over, yaw: this.clearYaw(d, far) };
      const a =
        (view.isAfloat && run?.kind === "wave" ? 0.5 : this.overAt.yaw) +
        (this.isCalm ? 0 : 0.12 * this.stageT);
      EYE.set(d.x + Math.cos(a) * far, d.y + 13, d.z + Math.sin(a) * far);
      AT.set(d.x, d.y + 1 - 5 * tall, d.z);
      quick = view.isAfloat && run?.kind === "wave" ? 7 : 2.2;
    } else {
      this.camYaw +=
        turnTo(this.camYaw, d.yaw) *
        ease(
          d.ride ? 5 : d.isAir ? 1.2 : 1.6 + 1.4 * Math.min(1, pace / 40),
          dt
        );
      // A tall car, or a giant one, is looked at from further off.
      const big = this.isShip
        ? 3.1 * shipScale(s.stats)
        : (0.5 + 0.5 * this.car.size) *
          (1 + Math.max(0, this.car.tall - 6) * 0.035);
      let far = (24 + tall * 13) * (1 + 0.16 * Math.min(1.5, pace / 55)) * big;
      let up = (9.6 + tall * 6.5) * big;
      const held = this.wonky.up;
      const { back, below } = this.wonky;
      far += held * 0.75 + back + below * 0.7;
      up += held * 0.45 + back * 0.62 + below * 0.1;
      // Over the top of whatever is on the chain.
      this.towing +=
        ((s.hunt?.tow && !run ? 1 : 0) - this.towing) * ease(2, dt);
      far *= 1 + 0.75 * this.towing;
      up *= 1 + 1.05 * this.towing;
      if (this.isShip) up *= 0.86;
      if (run?.kind === "wave") {
        // Not inside the wave: nearer and higher as it comes.
        const room = clamp(d.x - run.waveX - 12, 6, far);
        up += (far - room) * 0.75;
        far = room;
      }
      const c = Math.cos(this.camYaw);
      const si = Math.sin(this.camYaw);
      const down = d.downT >= 0 && world.hole;
      const y = down ? world.ground(22, 0) : d.y;
      // Into the bend: a look round the corner, and she swings out wide.
      const isFree = !d.ride && !d.isAir;
      const bend = isFree ? clamp(this.car.pose.rate, -2.4, 2.4) : 0;
      this.lead += (bend - this.lead) * ease(3.2, dt);
      const aside = this.isCalm ? 0 : this.lead * Math.min(1, pace / 30);
      EYE.set(
        d.x - c * far + si * aside * 1.4,
        y + up,
        d.z - si * far - c * aside * 1.4
      );
      EYE.y = Math.max(EYE.y, world.ground(EYE.x, EYE.z) + 4.5, s.level + 4);
      AT.set(
        d.x + c * 13 - si * aside * 2.6,
        y + 4.4 - tall * 1.5 + held * 0.6 - below * 0.55,
        d.z + si * 13 + c * aside * 2.6
      );
      this.fromSide(d, dt, tall);
      if (!this.isCalm) {
        fov += 11 * Math.min(1.6, pace / 60) ** 2;
        roll = -0.016 * aside;
      }
      if (!this.isShip && this.towing < 0.2) {
        const { size } = this.car;
        const mid = d.y + 2.6 * size + held;
        AIR.uSee.value.set(d.x, mid, d.z, 3.4 + 3.2 * size);
        const away = Math.max(
          1,
          cam.position.distanceTo(HER.set(d.x, d.y, d.z))
        );
        AIR.uSeeTo.value = clamp(1 - (7.5 * size) / away, 0, 0.8);
      }
      quick = d.isAir ? 6 : 10;
      // A spring throws her up faster than that.
      if (s.wonk) quick += Math.min(9, Math.abs(d.vy) / 9);
    }
    const k = this.isCut ? 1 : ease(quick, dt);
    this.isCut = false;
    cam.position.lerp(EYE, k);
    this.look.lerp(AT, k);
    AT.copy(this.look);
    // Down with her when she lands, and up again.
    this.dipV += (-90 * this.dip - 15 * this.dipV) * dt;
    this.dip = clamp(this.dip + this.dipV * dt, -2.4, 1.2);
    if (this.isCalm) this.dip = 0;
    if (!this.isCalm && this.shake > 0.02)
      AT.y += this.shake * 0.8 * Math.sin(this.t * 41);
    // Not left in it: `position` is eased from where it was.
    cam.position.y += this.dip - this.dipped;
    this.dipped = this.dip;
    AT.y += this.dip * 0.5;
    cam.lookAt(AT);
    this.roll += (roll - this.roll) * ease(5, dt);
    if (Math.abs(this.roll) > 1e-4) cam.rotateZ(this.roll);
    if (Math.abs(cam.fov - fov) > 0.03) {
      cam.fov += (fov - cam.fov) * Math.max(ease(5, dt), k === 1 ? 1 : 0);
      cam.updateProjectionMatrix();
    }
  }

  /** Round a loop she is watched from beside it: from behind, it would hide
   *  her. */
  private fromSide(d: Drive, dt: number, tall: number): void {
    const ride = d.ride && this.view.world.rides?.[d.ride.i];
    const f =
      d.ride && ride?.kind === "loop" ? frameAt(ride.path, d.ride.s) : null;
    const want = f ? smooth(0.97, 0.3, f.uy) : 0;
    this.beside += (want - this.beside) * ease(want > this.beside ? 7 : 3, dt);
    if (!f || !ride || this.beside < 0.01) return;
    const c = Math.cos(ride.mouth.yaw);
    const s = Math.sin(ride.mouth.yaw);
    // The next one is over there: not on that side.
    const end = frameAt(ride.path, ride.path.long);
    const over =
      (end.x - ride.mouth.x) * -s + (end.z - ride.mouth.z) * c > 0 ? -1 : 1;
    const far = 1 + 0.7 * tall;
    HER.set(d.x + f.ux * 15, d.y + f.uy * 15, d.z + f.uz * 15);
    AT.lerp(HER, this.beside);
    HER.x += (-c * 30 - s * 50 * over) * far;
    HER.z += (-s * 30 + c * 50 * over) * far;
    HER.y = Math.max(HER.y + 5, this.view.world.ground(HER.x, HER.z) + 6);
    EYE.lerp(HER, this.beside);
  }
  private beside = 0;

  render(): void {
    const { renderer: r, view, mirror } = this;
    const { w: wide, h: high } = this.size;
    // A card at the side, or the garage: she stands in what is left.
    const isGarage = this.stage === "garage";
    const { panel } = this;
    const x0 = isGarage
      ? panel.w / 2
      : this.hasCard && wide > high && wide >= 640
        ? wide * 0.18
        : 0;
    const y0 = isGarage ? panel.h / 2 : 0;
    const key = x0 * 1e4 + y0 + wide / 1e4;
    if (key !== this.aside) {
      this.aside = key;
      if (x0 || y0) this.camera.setViewOffset(wide, high, x0, y0, wide, high);
      else this.camera.clearViewOffset();
    }
    r.info.reset();
    if (this.post) {
      const { mood } = view;
      this.post.draw(r, view.scene, this.camera, {
        way: mood.sunWay,
        hue: mood.sun,
        day: 1 - mood.night,
      });
    } else r.render(view.scene, this.camera);
    if (!mirror || !view.world.isCanyon || this.stage !== "drive") return;
    // What is behind her, in the mirror.
    const { drive: d } = this.session;
    const { x, y, w, h } = mirror;
    this.rear.aspect = w / h;
    this.rear.updateProjectionMatrix();
    const c = Math.cos(this.camYaw);
    const s = Math.sin(this.camYaw);
    this.rear.position.set(d.x + c * 13, d.y + 9.5, d.z + s * 13);
    this.rear.lookAt(d.x - c * 30, d.y + 7, d.z - s * 30);
    const isAuto = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    r.setScissorTest(true);
    r.setViewport(x, this.size.h - y - h, w, h);
    r.setScissor(x, this.size.h - y - h, w, h);
    r.render(view.scene, this.rear);
    r.setScissorTest(false);
    r.setViewport(0, 0, this.size.w, this.size.h);
    r.shadowMap.autoUpdate = isAuto;
  }

  /** For tests and pictures. */
  get info() {
    const { calls, triangles } = this.renderer.info.render;
    return { calls, triangles, ratio: this.ratio };
  }
  /** Which post is number `n` here. */
  jobAt = (n: number): JobId | null => {
    const { id } = this.view.world.sea;
    const kind = SEA_JOBS[id][n - 1];
    return kind ? (`${id}-${kind}` as JobId) : null;
  };
  /** Puts the camera anywhere, for a picture. */
  shot(eye: readonly number[], at: readonly number[], fov = 50): void {
    AIR.uSee.value.w = 0;
    this.camera.position.set(eye[0], eye[1], eye[2]);
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(at[0], at[1], at[2]);
    this.camera.getWorldDirection(WAY);
    this.view.update(
      0.2,
      this.t,
      this.session,
      this.camera.position,
      WAY,
      this.awake,
      false
    );
    this.render();
  }

  dispose(): void {
    this.stop();
    this.post?.dispose();
    if (this.view !== this.home?.view) this.view?.dispose();
    this.home?.view.dispose();
    this.dropAway();
    this.door?.dispose();
    this.wonky.dispose();
    this.happenings.dispose();
    this.titanic?.dispose();
    this.car.dispose();
    this.stock.dispose();
    this.specks.dispose();
    this.bits.dispose();
    this.tracks.dispose();
    this.noise.dispose();
    this.arrow.geometry.dispose();
    (this.arrow.material as MeshStandardMaterial).dispose();
    this.chain.mesh.geometry.dispose();
    (this.chain.mesh.material as MeshStandardMaterial).dispose();
    this.renderer.dispose();
  }
}
