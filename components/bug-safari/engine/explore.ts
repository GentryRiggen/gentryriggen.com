/**
 * A walk through a place: bugs go about their lives, a finger held on one
 * catches it softly, stones lift, and now and then a bug needs help. Nothing
 * here can be lost: a bug that hops away keeps how nearly caught it was.
 */
import * as THREE from "three";
import { BUGS, type BugId, type Way } from "@/lib/bug-safari/bugs";
import { isRareId, type RareId } from "@/lib/bug-safari/rare";
import { rareChance } from "@/lib/bug-safari/rareTrail";
import {
  CREEPS_AT,
  hideLevel,
  spotsFor,
  type HideLevel,
} from "@/lib/bug-safari/hiding";
import { helpsIn, type Help, type HelpId } from "@/lib/bug-safari/helps";
import {
  buildHabitat,
  fogOf,
  type Habitat,
  type Hide,
  type Perch,
  type SceneId,
} from "./habitats";
import { disposeTree, pose, type BugModel, type Motion } from "./kit";
import { skyEnvironment } from "./light";
import { buildBug } from "./models";
import { createSparkles } from "./sparkle";
import type { Mode, PointerInfo, Stage } from "./stage";
import { createTool, type ToolId } from "./tools";

/** How big each one is drawn: true sizes would hide an ant beside a moth. */
export const DRAWN: Record<BugId, number> = {
  ladybug: 0.85,
  monarch: 1.0,
  bumblebee: 0.95,
  grasshopper: 1.3,
  mantis: 1.5,
  dragonfly: 1.45,
  damselfly: 1.3,
  strider: 1.15,
  divingbeetle: 1.15,
  caddisfly: 1.05,
  pillbug: 1.0,
  stagbeetle: 1.35,
  snail: 1.25,
  hermitcrab: 1.5,
  fiddlercrab: 1.4,
  sandhopper: 1.05,
  tigerbeetle: 1.1,
  globeskimmer: 1.35,
  jumpingspider: 1.05,
  stickinsect: 1.9,
  firefly: 0.95,
  lunamoth: 1.2,
  cricket: 1.15,
  orbweaver: 1.0,
  cicada: 1.15,
  morpho: 1.25,
  hercules: 1.6,
  leafcutter: 1.1,
  orchidmantis: 1.15,
  giraffeweevil: 1.1,
  earthworm: 1.5,
  gardenant: 0.9,
  earwig: 1.05,
  centipede: 1.4,
  millipede: 1.4,
  slug: 1.5,
  housefly: 0.85,
  molecricket: 1.35,
  inchworm: 1.1,
  shieldbug: 1,
  thornbug: 0.7,
  acornweevil: 1,
  mosquito: 0.9,
  scorpion: 1.6,
  tarantula: 1.6,
  fogbeetle: 1.1,
  velvetmite: 0.8,
  honeypotant: 1.1,
  antlion: 1.05,
  dungbeetle: 1.2,
  jewelbeetle: 1.1,
  whirligig: 0.8,
  waterboatman: 0.95,
  dragonflynymph: 1.2,
  waterscorpion: 1.25,
  springtail: 0.7,
  rosymaplemoth: 1.05,
  elephanthawkmoth: 1.15,
  atlasmoth: 1.6,
  cockchafer: 1.1,
  lacewing: 1,
  glowworm: 1.05,
  headlightbeetle: 1.2,
  railroadworm: 1.4,
  leafinsect: 1.3,
  deadleafbutterfly: 1.15,
  tortoisebeetle: 0.8,
  peacockspider: 1,
};

const FLY_SPEED: Partial<Record<BugId, number>> = {
  dragonfly: 3.4,
  globeskimmer: 2.6,
  damselfly: 2.1,
  bumblebee: 1.7,
  firefly: 0.9,
  lunamoth: 1.3,
  monarch: 1.4,
  morpho: 1.6,
};

/** Where the five bob in a Water Rescue, across the pond. */
const RESCUE_SPOTS: readonly (readonly [number, number])[] = [
  [-3.3, 0.35],
  [-1.55, -0.95],
  [0.1, 0.45],
  [1.75, -1.05],
  [3.35, 0.3],
];

/** Where each hiding bug was lately, kept between visits. */
const lately = new Map<BugId, number[]>();
/** Ordinary ones caught since the rare one last came, this visit to the game. */
const misses = new Map<BugId, number>();

const HOLD_SECONDS = 1.15;
const HELP_SECONDS = 1.7;

export interface HoldInfo {
  x: number;
  y: number;
  /** 0 to 1. */
  progress: number;
  isHelp: boolean;
}

export interface ExploreEvents {
  onCatch: (id: BugId, isRare: boolean) => void;
  onHelp: (help: Help) => void;
  /** A bug in trouble is here. */
  onTrouble: (help: Help) => void;
  /** Every frame while a finger holds a bug, then null. */
  onHold: (info: HoldInfo | null) => void;
  /** A stone was lifted. */
  onPeek: (isFound: boolean) => void;
  /** It sprang away once. */
  onDodge: (id: BugId) => void;
  onGrab: (id: BugId) => void;
  onSwoop: () => void;
}

export interface ExploreOptions {
  scene: SceneId;
  bugs: readonly BugId[];
  /** How often a bug was met: the more, the harder it hides. */
  timesOf?: (id: BugId) => number;
  /** The rare colour being looked for here; no other one gets in its way. */
  trail?: RareId | null;
  /**
   * Hide a bug for somebody: `at` is null while its spot is being picked,
   * then the spot it was given, for the one who looks.
   */
  hiding?: { id: BugId; at: number | null; onSpot?: () => void };
  /** In the garden a tap says hello; there's nothing to catch. */
  isGarden: boolean;
  isReduced: boolean;
  /** Off for the title's quiet view. */
  isLive?: boolean;
  /** Always the rare colour where there is one (tests and pictures). */
  isRareSure?: boolean;
  /** Water Rescue: only these, all waiting for a boat from the start. */
  rescues?: readonly Help[];
  events: ExploreEvents;
}

type Doing = "rest" | "go" | "air" | "hop" | "wait" | "caught" | "leave";

interface Critter {
  id: BugId;
  /** In its rare colour. */
  isRare: boolean;
  way: Way;
  model: BugModel;
  holder: THREE.Group;
  scale: number;
  doing: Doing;
  pos: THREE.Vector3;
  from: THREE.Vector3;
  to: THREE.Vector3;
  heading: number;
  timer: number;
  /** 0 to 1 through a hop, a swoop or leaving. */
  part: number;
  span: number;
  motion: Motion;
  want: Motion;
  held: number;
  /** Was on its back, and is being turned over. */
  isTurned: boolean;
  /** Seconds until it creeps off, once nobody is looking. */
  creep: number;
  hasDodged: boolean;
  hide: Hide | null;
  perch: Perch | null;
  help: Help | null;
  seed: number;
  /** The leaf it was saved on. */
  raft: THREE.Group | null;
}

export interface Explore extends Mode {
  critters: () => { id: BugId; x: number; y: number; help: HelpId | null }[];
  /** Moves the view so this kind of bug is in the middle (tests). */
  lookAt: (id: BugId) => void;
  openHides: () => void;
  /** The spot the hidden bug sits on now. */
  spot: () => number;
}

export function createExplore(options: ExploreOptions) {
  return (stage: Stage): Explore => {
    const { events, isGarden, isReduced } = options;
    const isLive = options.isLive ?? true;
    const habitat: Habitat = buildHabitat(options.scene, stage.quality);
    const scene = new THREE.Scene();
    scene.background = habitat.background;
    scene.fog = fogOf(options.scene);
    scene.environment = skyEnvironment(stage.renderer, habitat.look);
    scene.environmentIntensity = options.scene === "night" ? 0.7 : 0.6;
    scene.add(habitat.group);
    const sparkles = createSparkles();
    scene.add(sparkles.points);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);

    const critters: Critter[] = [];
    const later: { at: number; run: () => void }[] = [];
    let clock = 0;
    let width = 1;
    let height = 1;
    let panX = 0;
    let panSpeed = 0;
    let panLimit = 5;
    let reach = 1;

    const rand = Math.random;
    const between = (a: number, b: number) => a + rand() * (b - a);

    const wet = (x: number, z: number, room = 1.12) => {
      const w = habitat.water;
      if (!w) return false;
      return ((x - w.x) / w.rx) ** 2 + ((z - w.z) / w.rz) ** 2 < room;
    };

    const dryPoint = (): THREE.Vector3 => {
      const b = habitat.bounds;
      for (let i = 0; i < 40; i += 1) {
        const x = between(-b.x + 0.6, b.x - 0.6);
        const z = between(b.back + 0.7, b.front);
        if (wet(x, z, 1.25)) continue;
        if (options.scene === "log" && z < -1.6) continue;
        if (habitat.hides.some((h) => Math.hypot(h.at.x - x, h.at.z - z) < 1.1))
          continue;
        return new THREE.Vector3(x, 0.03, z);
      }
      return new THREE.Vector3(between(-b.x, b.x), 0.03, b.front);
    };
    const wetPoint = (): THREE.Vector3 => {
      const w = habitat.water;
      if (!w) return dryPoint();
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 0.78;
      return new THREE.Vector3(
        w.x + Math.cos(a) * w.rx * r,
        -0.07,
        w.z + Math.sin(a) * w.rz * r
      );
    };
    const airPoint = (): THREE.Vector3 =>
      new THREE.Vector3(between(-7, 7), between(1.1, 2.5), between(-2.4, 1.4));

    const waysOf = (id: BugId): Way => {
      const way = BUGS[id].way;
      if (way === "water" && !habitat.water) return "crawl";
      if (way === "perch" && !habitat.perches[id]) return "crawl";
      if (way === "hide" && isGarden) return "crawl";
      return way;
    };

    const levelOf = (id: BugId): HideLevel =>
      hideLevel(options.timesOf?.(id) ?? 0);

    /** Somewhere to hide: harder each time, and not where it was lately. */
    const pickPerch = (
      id: BugId,
      isUnseen?: (perch: Perch) => boolean
    ): Perch | null => {
      const all = habitat.perches[id] ?? [];
      const recent = lately.get(id) ?? [];
      let from = spotsFor(all.length, levelOf(id), recent);
      if (isUnseen) from = from.filter((i) => isUnseen(all[i]));
      if (!from.length) return null;
      const i = from[Math.floor(rand() * from.length)];
      lately.set(id, [...recent, i].slice(-4));
      return all[i];
    };

    const facePerch = (c: Critter, perch: Perch) => {
      c.pos.copy(perch.at);
      c.holder.quaternion.copy(perch.facing);
    };

    const add = (
      id: BugId,
      opts: { help?: Help; hide?: Hide; isNear?: boolean } = {}
    ): Critter => {
      // Never two at once, and only for somebody who knows it well.
      const isRare =
        !isGarden &&
        !opts.help &&
        isRareId(id) &&
        !options.hiding &&
        (!options.trail || options.trail === id) &&
        (options.timesOf?.(id) ?? 0) >= 3 &&
        !critters.some((other) => other.isRare) &&
        (options.isRareSure ||
          rand() < rareChance(misses.get(id) ?? 0, options.trail === id));
      const model = buildBug(id, isRare);
      const holder = new THREE.Group();
      holder.add(model.root);
      const scale = DRAWN[id];
      model.root.scale.setScalar(scale);
      scene.add(holder);
      // One in trouble stays put, whatever it does otherwise.
      const way = opts.help ? "crawl" : opts.hide ? "hide" : waysOf(id);
      const c: Critter = {
        id,
        isRare,
        way,
        model,
        holder,
        scale,
        doing: "rest",
        pos: new THREE.Vector3(),
        from: new THREE.Vector3(),
        to: new THREE.Vector3(),
        heading: between(-1.2, 1.2),
        timer: between(0.2, 2.5),
        part: 0,
        span: 1,
        motion: { walk: 0, fly: 0, shy: 0 },
        want: { walk: 0, fly: 0, shy: 0 },
        held: 0,
        isTurned: false,
        creep: 9,
        hasDodged: false,
        hide: null,
        perch: null,
        help: opts.help ?? null,
        seed: rand() * 100,
        raft: null,
      };
      if (opts.help) {
        c.pos.copy(opts.help.id === "raft" ? wetPoint() : dryPoint());
        c.pos.x = THREE.MathUtils.clamp(
          c.pos.x,
          panX - 3.4 * reach,
          panX + 3.4 * reach
        );
        if (opts.help.id !== "raft" && wet(c.pos.x, c.pos.z))
          c.pos.z = habitat.bounds.front;
        c.doing = "wait";
        c.heading = between(0.4, 1.4);
      } else if (way === "hide") {
        // One each, while there are enough to go round.
        const empty = habitat.hides.filter(
          (hide) => !critters.some((one) => one.hide === hide)
        );
        const from = empty.length ? empty : habitat.hides;
        const free = opts.hide ?? from[Math.floor(rand() * from.length)];
        c.hide = free;
        c.pos.copy(free.at);
        c.pos.y = 0.06;
        c.doing = "wait";
      } else if (way === "perch") {
        const given = options.hiding?.at;
        c.perch =
          typeof given === "number"
            ? (habitat.perches[id]?.[given] ?? pickPerch(id))
            : pickPerch(id);
        if (c.perch) facePerch(c, c.perch);
        c.doing = "wait";
      } else if (way === "fly") {
        c.pos.copy(airPoint());
        if (!opts.isNear) c.pos.x = panX + (rand() < 0.5 ? -1 : 1) * 9;
        c.doing = "air";
        c.want.fly = 1;
        c.motion.fly = 1;
        c.to.copy(airPoint());
      } else if (way === "water") {
        c.pos.copy(wetPoint());
      } else {
        c.pos.copy(dryPoint());
      }
      critters.push(c);
      return c;
    };

    const remove = (c: Critter) => {
      if (c.raft) {
        scene.remove(c.raft);
        disposeTree(c.raft);
      }
      const i = critters.indexOf(c);
      if (i >= 0) critters.splice(i, 1);
      scene.remove(c.holder);
      c.model.dispose();
    };

    // --------------------------------------------------------- who is here

    if (options.rescues) {
      options.rescues.forEach((help) => add(help.bug, { help }));
    } else if (options.hiding) {
      add(options.hiding.id);
    } else if (isGarden) {
      [...options.bugs]
        .sort(() => rand() - 0.5)
        .slice(0, 10)
        .forEach((id) => add(id, { isNear: true }));
    } else {
      options.bugs.forEach((id) => add(id, { isNear: true }));
      // A second one or two of whoever roams, and a surprise under a stone.
      const roamers = options.bugs.filter((id) =>
        ["fly", "crawl", "water"].includes(waysOf(id))
      );
      if (roamers.length)
        add(roamers[Math.floor(rand() * roamers.length)], { isNear: true });
      const hasHider = options.bugs.some((id) => waysOf(id) === "hide");
      const crawlers = options.bugs.filter((id) =>
        ["crawl", "hop"].includes(waysOf(id))
      );
      if (!hasHider && crawlers.length && habitat.hides.length) {
        add(crawlers[Math.floor(rand() * crawlers.length)], {
          hide: habitat.hides[Math.floor(rand() * habitat.hides.length)],
        });
      }
    }
    let nextTrouble =
      isGarden || !isLive || options.rescues || options.hiding
        ? Infinity
        : 14 + rand() * 8;

    // Hiding one for somebody: a yellow dot on every spot it could sit.
    const isPicking = options.hiding?.at === null;
    const dots = new THREE.Group();
    if (isPicking && options.hiding) {
      const shape = new THREE.SphereGeometry(0.08, 12, 10);
      const paint = new THREE.MeshBasicMaterial({
        color: "#ffc83a",
        depthTest: false,
        transparent: true,
        opacity: 0.9,
        fog: false,
      });
      for (const perch of habitat.perches[options.hiding.id] ?? []) {
        const dot = new THREE.Mesh(shape, paint);
        dot.position.copy(perch.at);
        dot.renderOrder = 10;
        dots.add(dot);
      }
      scene.add(dots);
    }
    /** Its own spot has no dot: that's where the bug is, waving. */
    const showDots = () => {
      const c = critters[0];
      const mine = c ? (habitat.perches[c.id] ?? []).indexOf(c.perch!) : -1;
      dots.children.forEach((dot, i) => {
        dot.visible = i !== mine;
      });
    };
    showDots();
    /** Puts it on the spot nearest the finger, if there is one close by. */
    const pickSpot = (x: number, y: number) => {
      const c = critters[0];
      const all = habitat.perches[c?.id] ?? [];
      let best = -1;
      let bestD = 80;
      all.forEach((perch, i) => {
        const v = perch.at.clone().project(camera);
        const d = Math.hypot(
          ((v.x + 1) / 2) * width - x,
          ((1 - v.y) / 2) * height - y
        );
        if (d < bestD) {
          best = i;
          bestD = d;
        }
      });
      if (!c || best < 0) return;
      c.perch = all[best];
      facePerch(c, c.perch);
      showDots();
      sparkles.burst(c.pos, 24, 1.4);
      options.hiding?.onSpot?.();
    };

    const centre = new THREE.Vector3();
    /** Where the bug is on the screen, and how big. */
    const onScreen = (c: Critter) => {
      centre.copy(c.pos);
      if (c.way === "perch") centre.z += 0.1;
      else centre.y += 0.28 * c.scale;
      const depth = camera.position.distanceTo(centre);
      const v = centre.clone().project(camera);
      const perUnit =
        height / (2 * Math.tan((camera.fov * Math.PI) / 360) * depth);
      return {
        x: ((v.x + 1) / 2) * width,
        y: ((1 - v.y) / 2) * height,
        r: Math.max(56, 0.62 * c.scale * perUnit),
      };
    };

    const isReachable = (c: Critter) =>
      c.doing !== "caught" &&
      c.doing !== "leave" &&
      !(c.hide && c.hide.open < 0.35);

    // --------------------------------------------------------- the finger

    let finger: {
      id: number;
      x: number;
      y: number;
      startX: number;
      startY: number;
      moved: number;
      panFrom: number;
      lastX: number;
    } | null = null;
    let grabbed: Critter | null = null;
    let tool: { id: ToolId; node: THREE.Group } | null = null;

    const toolFor = (c: Critter): ToolId => {
      if (c.help)
        return ({ flip: "stick", sip: "drop", raft: "leaf" } as const)[
          c.help.id
        ];
      return c.way === "fly" || c.way === "water" ? "net" : "jar";
    };
    const dropTool = () => {
      if (tool) scene.remove(tool.node);
      tool = null;
    };
    const tools = new Map<ToolId, THREE.Group>();
    const takeTool = (id: ToolId) => {
      if (tool?.id === id) return;
      dropTool();
      let node = tools.get(id);
      if (!node) {
        node = createTool(id);
        tools.set(id, node);
      }
      scene.add(node);
      tool = { id, node };
    };

    const nearest = (x: number, y: number): Critter | null => {
      let best: Critter | null = null;
      let bestD = Infinity;
      for (const c of critters) {
        if (!isReachable(c)) continue;
        const s = onScreen(c);
        // A bug needing help is easiest to reach, then a real near miss.
        const d = Math.hypot(s.x - x, s.y - y) / (s.r * (c.help ? 1.4 : 1.15));
        if (d < 1 && d < bestD) {
          best = c;
          bestD = d;
        }
      }
      return best;
    };

    const ray = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const tapGround = (x: number, y: number) => {
      ray.setFromCamera(
        new THREE.Vector2((x / width) * 2 - 1, 1 - (y / height) * 2),
        camera
      );
      for (const hide of habitat.hides) {
        const v = hide.at.clone();
        v.y = 0.3;
        v.project(camera);
        const sx = ((v.x + 1) / 2) * width;
        const sy = ((1 - v.y) / 2) * height;
        const unit =
          height /
          (2 *
            Math.tan((camera.fov * Math.PI) / 360) *
            camera.position.distanceTo(hide.at));
        if (Math.hypot(sx - x, (sy - y) * 1.3) < Math.max(52, unit * 0.95)) {
          if (hide.wantOpen) return;
          hide.wantOpen = true;
          const isFound = critters.some(
            (c) => c.hide === hide && c.doing === "wait"
          );
          later.push({ at: clock + 0.35, run: () => events.onPeek(isFound) });
          later.push({
            at: clock + 9,
            run: () => {
              hide.wantOpen = false;
            },
          });
          return;
        }
      }
      const hit = new THREE.Vector3();
      if (ray.ray.intersectPlane(groundPlane, hit) && Math.abs(hit.z) < 6) {
        hit.y = 0.15;
        sparkles.burst(hit, 5, 0.7);
      }
    };

    const letGo = () => {
      grabbed = null;
      dropTool();
      events.onHold(null);
    };

    const catchIt = (c: Critter) => {
      c.doing = "caught";
      c.part = 0;
      c.from.copy(c.pos);
      c.hide = null;
      events.onSwoop();
      sparkles.burst(c.pos.clone().setY(c.pos.y + 0.4), 26, 1.7);
    };

    const helpIt = (c: Critter) => {
      const help = c.help;
      if (!help) return;
      c.help = null;
      c.isTurned = help.id === "flip";
      c.doing = "leave";
      c.part = 0;
      c.from.copy(c.pos);
      sparkles.burst(c.pos.clone().setY(c.pos.y + 0.4), 40, 2);
      if (help.id === "raft") {
        c.raft = createTool("leaf");
        c.raft.position.set(c.pos.x, -0.06, c.pos.z);
        c.from.y = 0.02;
        scene.add(c.raft);
      }
      events.onHelp(help);
      if (!options.rescues) nextTrouble = clock + 34 + rand() * 20;
      letGo();
    };

    const spring = (c: Critter, far: number) => {
      c.doing = "hop";
      c.part = 0;
      c.span = isReduced ? 0.8 : 0.55;
      c.from.copy(c.pos);
      for (let i = 0; i < 20; i += 1) {
        const a = rand() * Math.PI * 2;
        c.to.set(
          THREE.MathUtils.clamp(
            c.pos.x + Math.cos(a) * far,
            panX - 3.6 * reach,
            panX + 3.6 * reach
          ),
          0.03,
          THREE.MathUtils.clamp(
            c.pos.z + Math.sin(a) * far * 0.6,
            habitat.bounds.back + 1,
            habitat.bounds.front
          )
        );
        if (!wet(c.to.x, c.to.z) && c.to.distanceTo(c.pos) > far * 0.5) break;
      }
      c.heading = Math.atan2(c.to.x - c.pos.x, c.to.z - c.pos.z);
    };

    // ------------------------------------------------------- bugs' own lives

    const turn = (c: Critter, to: number, k: number) => {
      const d = Math.atan2(Math.sin(to - c.heading), Math.cos(to - c.heading));
      c.heading += d * Math.min(1, k);
    };

    const live = (c: Critter, dt: number, t: number) => {
      const calm = c === grabbed ? 0.28 : 1;
      c.timer -= dt * calm;
      c.want.walk = 0;
      switch (c.doing) {
        case "rest": {
          c.want.fly = 0;
          if (c.timer > 0) break;
          if (c.way === "fly") {
            c.doing = "air";
            c.to.copy(airPoint());
            c.timer = between(4, 9);
          } else if (c.way === "hop" && rand() < 0.6) {
            spring(c, between(1.2, 2.6));
          } else {
            c.doing = "go";
            c.to.copy(c.way === "water" ? wetPoint() : dryPoint());
            // Short strolls: far enough to watch, not to lose.
            const step = c.to.clone().sub(c.pos);
            if (step.length() > 4) c.to.copy(c.pos).add(step.setLength(4));
            c.timer = 9;
          }
          break;
        }
        case "go": {
          const dx = c.to.x - c.pos.x;
          const dz = c.to.z - c.pos.z;
          const d = Math.hypot(dx, dz);
          if (
            d < 0.12 ||
            c.timer <= 0 ||
            (c.way !== "water" &&
              wet(c.pos.x + dx / d / 3, c.pos.z + dz / d / 3))
          ) {
            c.doing = "rest";
            c.timer = between(1, 3.6);
            break;
          }
          turn(c, Math.atan2(dx, dz), dt * 4);
          let speed =
            c.id === "snail"
              ? 0.22
              : c.id === "leafcutter"
                ? 0.8
                : c.id === "tigerbeetle"
                  ? 3
                  : 0.55;
          let walk = c.id === "snail" ? 1 : 0.55;
          if (c.id === "strider") {
            // A push, then a long glide.
            const push = (t * 0.9 + c.seed) % 1;
            speed = 2.6 * Math.exp(-push * 4.5);
            walk = push < 0.4 ? 1 : 0.1;
          } else if (c.id === "divingbeetle") {
            speed = 1.1;
            walk = 1;
          }
          const move = Math.min(d, speed * dt * calm);
          c.pos.x += Math.sin(c.heading) * move;
          c.pos.z += Math.cos(c.heading) * move;
          c.want.walk = walk * calm;
          break;
        }
        case "air": {
          c.want.fly = 1;
          const speed = (FLY_SPEED[c.id] ?? 1.5) * calm;
          const step = c.to.clone().sub(c.pos);
          const d = step.length();
          if (d < 0.25) {
            if (c.perch) {
              c.pos.copy(c.perch.at);
              c.doing = "rest";
              c.timer = between(3, 6.5);
              c.perch = null;
              break;
            }
            // Hover a moment, then on; often down to a flower to rest.
            const near = habitat.flowers.filter(
              (f) => Math.abs(f.at.x - c.pos.x) < 5 && f.at.z > -3.6
            );
            if (near.length && rand() < 0.6) {
              c.perch = near[Math.floor(rand() * near.length)];
              c.to.copy(c.perch.at);
            } else c.to.copy(airPoint());
            break;
          }
          turn(c, Math.atan2(step.x, step.z), dt * 3.2);
          c.pos.addScaledVector(
            step.normalize(),
            Math.min(d, speed * dt * Math.min(1, 0.35 + d))
          );
          break;
        }
        case "hop": {
          c.part = Math.min(1, c.part + dt / c.span);
          const k = c.part;
          c.pos.lerpVectors(c.from, c.to, k);
          c.pos.y = 0.03 + Math.sin(k * Math.PI) * 0.95;
          c.want.walk = 0;
          if (k >= 1) {
            c.doing = "rest";
            c.timer = between(1.5, 4);
          }
          break;
        }
        case "wait": {
          if (isPicking) c.want.walk = 0.8;
          // A bug that is known well creeps off when it isn't watched, and
          // gives itself away with a little step now and then.
          if (c.way !== "perch" || !c.perch || !isLive || options.hiding) break;
          if (levelOf(c.id) < CREEPS_AT) break;
          if ((t + c.seed) % 7 < 0.5) c.want.walk = 0.5;
          const edge =
            Math.tan((camera.fov * Math.PI) / 360) *
              12.5 *
              reach *
              camera.aspect +
            0.8;
          const isUnseen = (perch: Perch) => Math.abs(perch.at.x - panX) > edge;
          if (c.held > 0 || !isUnseen(c.perch)) c.creep = 9;
          else c.creep -= dt;
          if (c.creep > 0) break;
          c.creep = 9;
          const next = pickPerch(c.id, isUnseen);
          if (!next) break;
          c.perch = next;
          facePerch(c, next);
          break;
        }
        case "caught":
          break;
        case "leave": {
          // On its boat it shakes itself dry first.
          c.part += dt / (c.raft ? 4.2 : 2.6);
          const flies = c.model.wings.length > 0;
          const restFor = c.raft ? 0.5 : 0.25;
          c.want.fly = !flies
            ? 0
            : c.raft && c.part < restFor
              ? Math.max(0, Math.sin(c.part * 40)) * 0.8
              : 1;
          if (c.raft && c.part < restFor) c.pos.copy(c.from);
          if (c.raft && flies)
            c.raft.scale.setScalar(
              1 - THREE.MathUtils.smoothstep(c.part, 0.75, 1)
            );
          c.want.walk = flies || c.raft ? 0 : 1;
          if (!flies && c.part > restFor) {
            // No wings: it sails away on its boat, or walks off home.
            const k = (c.part - restFor) / (1 - restFor);
            c.pos.x = c.from.x + k * k * (c.raft ? 5 : 2.2);
            c.heading += (Math.PI / 2 - c.heading) * Math.min(1, dt * 5);
            if (c.raft) c.raft.position.x = c.pos.x;
            const left = 1 - THREE.MathUtils.smoothstep(c.part, 0.8, 1);
            c.holder.scale.setScalar(Math.max(0.01, left));
            c.raft?.scale.setScalar(Math.max(0.01, left));
          }
          if (flies && c.part > restFor) {
            const k = (c.part - restFor) / (1 - restFor);
            c.pos.set(
              c.from.x + k * 2.4,
              c.from.y + k * k * 5.5 + k * 0.6,
              c.from.z - k * 1.2
            );
          }
          if (c.part >= 1) remove(c);
          break;
        }
      }
    };

    const settle = (c: Critter, dt: number, t: number) => {
      const k = Math.min(1, dt * 6);
      c.motion.walk += (c.want.walk - c.motion.walk) * k;
      c.motion.fly += (c.want.fly - c.motion.fly) * k;
      c.motion.shy += (c.want.shy - c.motion.shy) * k;
      c.want.shy = 0;
      pose(c.model, t + c.seed, c.motion);
      const p = c.pos;
      const root = c.model.root;
      let bob = 0;
      if (c.motion.fly > 0.05 && c.doing !== "leave") {
        bob = Math.sin(t * 3.1 + c.seed) * 0.14 * c.motion.fly;
      }
      c.holder.position.set(p.x, p.y + bob, p.z);
      if (c.way !== "perch" || c.doing === "caught") {
        // A crab goes sideways.
        const aside = c.id === "fiddlercrab" ? -Math.PI / 2 : 0;
        c.holder.rotation.set(
          -0.16 * c.motion.fly,
          c.heading + aside,
          0,
          "YXZ"
        );
      }
      if (c.doing === "hop")
        c.holder.rotation.x = -0.5 * Math.cos(c.part * Math.PI);
      if (c.hide) c.holder.visible = c.hide.open > 0.06;
      root.rotation.z = 0;
      root.position.y = 0;
      const wasHelp = c.doing === "leave" ? Math.min(1, c.part * 6) : c.held;
      if (c.help?.id === "flip" || (c.doing === "leave" && c.isTurned)) {
        const over = 1 - wasHelp;
        root.rotation.z = Math.PI * over + Math.sin(t * 5) * 0.13 * over;
        root.position.y = 0.42 * c.scale * over;
        c.motion.walk = Math.max(c.motion.walk, over);
      }
      if (c.help?.id === "sip") {
        root.rotation.x = 0.1;
        c.motion.fly = Math.max(0, Math.sin(t * 1.4) - 0.75) * 0.5;
      } else root.rotation.x = 0;
      if (c.help?.id === "raft") {
        c.holder.position.y = -0.24 + Math.sin(t * 2.2) * 0.04 + c.held * 0.2;
        root.rotation.z = Math.sin(t * 3) * 0.16;
        c.motion.walk = 1;
      }
    };

    const update = (dt: number, t: number) => {
      clock += dt;
      for (let i = later.length - 1; i >= 0; i -= 1) {
        if (later[i].at > clock) continue;
        const [job] = later.splice(i, 1);
        job.run();
      }
      habitat.update(t, dt);
      sparkles.update(dt);
      if (isPicking && !isReduced)
        dots.children.forEach((dot, i) =>
          dot.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.18)
        );

      if (clock > nextTrouble && !grabbed) {
        nextTrouble = Infinity;
        const all = helpsIn(options.scene as never);
        const help = all[Math.floor(rand() * all.length)];
        if (help) {
          add(help.bug, { help });
          events.onTrouble(help);
        }
      }

      // Ground bugs give each other room.
      const walking = critters.filter(
        (c) =>
          (c.doing === "rest" || c.doing === "go") &&
          c.way !== "fly" &&
          c.way !== "perch"
      );
      for (const a of walking)
        for (const b of walking) {
          const dx = a.pos.x - b.pos.x;
          const dz = a.pos.z - b.pos.z;
          const d = Math.hypot(dx, dz);
          const room = (a.scale + b.scale) * 0.55;
          if (a === b || d >= room || d < 0.001) continue;
          a.pos.x += (dx / d) * dt * 0.5;
          a.pos.z = Math.min(
            habitat.bounds.front + 0.3,
            a.pos.z + (dz / d) * dt * 0.5
          );
        }
      for (const c of [...critters]) {
        live(c, dt, t);
        settle(c, dt, t);
      }

      // The hold: the ring fills while the finger stays with the bug.
      if (finger && !grabbed && finger.moved < 12) {
        const c = nearest(finger.x, finger.y);
        if (c && c.held > 0) grabbed = c;
      }
      if (grabbed) {
        const c = grabbed;
        const s = onScreen(c);
        const isOn =
          finger !== null &&
          Math.hypot(s.x - finger.x, s.y - finger.y) < s.r * 1.75;
        c.want.shy = c.id === "pillbug" || c.id === "hermitcrab" ? 1 : 0.4;
        if (isOn)
          c.held = Math.min(
            1,
            c.held + dt / (c.help ? HELP_SECONDS : HOLD_SECONDS)
          );
        else c.held = Math.max(0.02, c.held - dt * 0.35);
        if (tool) {
          const lift = 1 - c.held;
          const y = Math.max(0, c.pos.y);
          const size = Math.max(0.75, c.scale * 0.85);
          tool.node.scale.setScalar(
            tool.id === "net" || tool.id === "jar" ? size : 1
          );
          if (tool.id === "drop")
            tool.node.position.set(
              c.pos.x + Math.sin(c.heading) * 0.55,
              y + 0.3 + lift * 0.9,
              c.pos.z + Math.cos(c.heading) * 0.55
            );
          else if (tool.id === "leaf")
            tool.node.position.set(
              c.pos.x + lift * 2.2,
              -0.1,
              c.pos.z + lift * 0.6
            );
          else if (tool.id === "stick")
            tool.node.position.set(
              c.pos.x + 0.35 + lift * 0.4,
              y + 0.2 + lift * 0.4,
              c.pos.z + 0.35 + lift * 0.3
            );
          else
            tool.node.position.set(
              c.pos.x,
              y + (c.way === "perch" ? -0.4 : 0) + 0.25 + lift * 1.5,
              c.pos.z + (c.way === "perch" ? 0.2 : 0)
            );
          tool.node.rotation.z = tool.id === "net" ? lift * 0.4 : 0;
        }
        const canDodge = (c.way === "hop" || c.id === "dragonfly") && !c.hide;
        if (canDodge && !c.hasDodged && c.held > 0.5) {
          c.hasDodged = true;
          if (c.id === "dragonfly") {
            c.doing = "air";
            c.perch = null;
            c.to.copy(airPoint());
            c.to.x = THREE.MathUtils.clamp(
              c.pos.x + (rand() < 0.5 ? -2.4 : 2.4),
              panX - 3 * reach,
              panX + 3 * reach
            );
          } else spring(c, 2.2);
          events.onDodge(c.id);
          letGo();
        } else if (c.held >= 1) {
          if (c.help) helpIt(c);
          else catchIt(c);
        } else {
          events.onHold({
            x: s.x,
            y: s.y,
            progress: c.held,
            isHelp: c.help !== null,
          });
        }
      }
      for (const c of critters) {
        if (c !== grabbed && c.held > 0 && c.doing !== "caught")
          c.held = Math.max(0, c.held - dt * 0.12);
      }

      const caught = critters.find((c) => c.doing === "caught");
      if (caught) {
        const c = caught;
        const before = c.part;
        c.part += dt / 1.05;
        const k = Math.min(1, c.part);
        // Up into the light, tool and all, toward the player.
        const rise = THREE.MathUtils.smoothstep(k, 0.25, 1);
        const goal = new THREE.Vector3(
          camera.position.x,
          camera.position.y - 1.6,
          camera.position.z - 4.6
        );
        c.pos.lerpVectors(c.from, goal, rise * 0.82);
        if (tool) {
          tool.node.position.set(
            c.pos.x,
            c.pos.y - 0.05 + 0.2 * (1 - Math.min(1, k * 4)),
            c.pos.z
          );
          tool.node.rotation.z = 0;
        }
        events.onHold(null);
        if (before < 1 && c.part >= 1) {
          const { id, isRare } = c;
          const hide = c.way === "hide";
          remove(c);
          letGo();
          if (!options.hiding)
            later.push({ at: clock + (hide ? 10 : 4), run: () => add(id) });
          if (isRareId(id) && (options.timesOf?.(id) ?? 0) >= 3)
            misses.set(id, isRare ? 0 : (misses.get(id) ?? 0) + 1);
          events.onCatch(id, isRare);
        }
      }

      // The view: a drag slides it, a finger near the edge nudges it.
      if (!finger) {
        panX += panSpeed * dt;
        panSpeed *= Math.exp(-dt * 4);
      } else if (grabbed) {
        const edge = finger.x / width;
        if (edge > 0.85) panX += dt * 2.2;
        if (edge < 0.15) panX -= dt * 2.2;
      }
      if (!isLive && !isReduced) panX = Math.sin(t * 0.09) * 2.6;
      panX = THREE.MathUtils.clamp(panX, -panLimit, panLimit);
      const breath = isReduced ? 0 : Math.sin(t * 0.35) * 0.05;
      camera.position.set(
        panX,
        0.9 + 3.5 * reach + breath,
        -0.6 + 10.6 * reach
      );
      camera.lookAt(panX, 0.95, -0.6);
    };

    const mode: Explore = {
      scene,
      camera,
      exposure: habitat.exposure,
      update,
      resize(w, h) {
        width = w;
        height = h;
        camera.aspect = w / h;
        // A tall phone steps back, so there's still a patch to look at.
        reach = THREE.MathUtils.clamp(0.74 / camera.aspect, 1, 1.3);
        camera.updateProjectionMatrix();
        const half =
          Math.tan((camera.fov * Math.PI) / 360) * 11.5 * reach * camera.aspect;
        panLimit = Math.max(0, habitat.bounds.x + 0.8 - half);
        if (options.rescues) {
          // Every one of them in view, whatever the screen, and none under
          // a lily pad.
          panLimit = 0;
          const wide = Math.min(1, (half - 0.9) / 3.4);
          critters.forEach((c, i) => {
            if (!c.help) return;
            const [x, z] = RESCUE_SPOTS[i % RESCUE_SPOTS.length];
            if (c.help.id === "raft") {
              c.pos.set(x * wide, -0.07, z);
              return;
            }
            // On dry land, beside the stones and leaves and not on them.
            const room = (at: number) =>
              Math.min(
                9,
                ...habitat.hides.map((h) =>
                  Math.hypot(h.at.x - x * wide, h.at.z - at)
                )
              );
            const best = [z, z - 0.8, z + 0.9, z - 1.4, z + 1.5]
              .filter((at) => at > -1.6 && at < habitat.bounds.front)
              .reduce((a, b) => (room(a) >= 1.5 || room(a) >= room(b) ? a : b));
            c.pos.set(x * wide, 0.03, best);
          });
        }
        camera.position.set(panX, 0.9 + 3.5 * reach, -0.6 + 10.6 * reach);
        camera.lookAt(panX, 0.95, -0.6);
        camera.updateMatrixWorld();
      },
      down(p: PointerInfo) {
        if (!isLive || finger) return;
        finger = {
          id: p.id,
          x: p.x,
          y: p.y,
          startX: p.x,
          startY: p.y,
          moved: 0,
          panFrom: panX,
          lastX: p.x,
        };
        panSpeed = 0;
        if (isPicking) return;
        const c = nearest(p.x, p.y);
        if (!c) return;
        if (isGarden) {
          c.doing = "caught";
          c.from.copy(c.pos);
          events.onGrab(c.id);
          sparkles.burst(c.pos.clone().setY(c.pos.y + 0.4), 18, 1.4);
          return;
        }
        grabbed = c;
        takeTool(toolFor(c));
        events.onGrab(c.id);
      },
      move(p) {
        if (!finger || finger.id !== p.id) return;
        finger.moved = Math.max(
          finger.moved,
          Math.hypot(p.x - finger.startX, p.y - finger.startY)
        );
        if (!grabbed && finger.moved > 8) {
          const unit =
            (2 * Math.tan((camera.fov * Math.PI) / 360) * 11.5 * reach) /
            height;
          panX = finger.panFrom - (p.x - finger.startX) * unit;
          panSpeed = THREE.MathUtils.clamp(
            (finger.lastX - p.x) * unit * 30,
            -9,
            9
          );
        }
        finger.lastX = p.x;
        finger.x = p.x;
        finger.y = p.y;
      },
      up(p) {
        if (!finger || finger.id !== p.id) return;
        const wasTap = finger.moved < 12;
        finger = null;
        if (grabbed && grabbed.doing !== "caught") letGo();
        else if (isPicking) {
          if (wasTap) pickSpot(p.x, p.y);
        } else if (!grabbed && wasTap && !isGarden) tapGround(p.x, p.y);
      },
      wheel(delta) {
        panSpeed = THREE.MathUtils.clamp(panSpeed + delta * 0.02, -9, 9);
      },
      critters: () =>
        critters.filter(isReachable).map((c) => {
          const s = onScreen(c);
          return { id: c.id, x: s.x, y: s.y, help: c.help?.id ?? null };
        }),
      lookAt(id) {
        const c = critters.find((one) => one.id === id);
        if (!c) return;
        panX = c.pos.x;
        // Shown to somebody: it stays there long enough to be found.
        c.creep = 40;
      },
      spot() {
        const c = critters[0];
        return c?.perch ? (habitat.perches[c.id] ?? []).indexOf(c.perch) : -1;
      },
      openHides() {
        for (const hide of habitat.hides) hide.wantOpen = true;
      },
      dispose() {
        for (const c of critters) {
          c.model.dispose();
          if (c.raft) disposeTree(c.raft);
        }
        disposeTree(dots);
        habitat.dispose();
        scene.environment?.dispose();
        sparkles.points.geometry.dispose();
        (sparkles.points.material as THREE.PointsMaterial).map?.dispose();
        (sparkles.points.material as THREE.Material).dispose();
        for (const node of tools.values())
          node.traverse((n) => {
            const m = n as THREE.Mesh;
            if (m.isMesh) (m.material as THREE.Material).dispose();
          });
      },
    };
    return mode;
  };
}
