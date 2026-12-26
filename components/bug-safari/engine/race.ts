/**
 * A slow bug race down four sandy lanes. Bugs stop for snacks, nap, and go
 * the wrong way; a cheer wakes and hurries the one you picked. Everybody
 * gets there in the end.
 */
import * as THREE from "three";
import type { BugId } from "@/lib/bug-safari/bugs";
import type { Dawdle } from "@/lib/bug-safari/race";
import { buildHabitat, fogOf } from "./habitats";
import {
  ball,
  disposeTree,
  limb,
  matte,
  paint,
  pose,
  type BugModel,
  type Motion,
} from "./kit";
import { skyEnvironment } from "./light";
import { buildBug } from "./models";
import { createSparkles } from "./sparkle";
import type { Mode, Stage } from "./stage";

const LANES = [-1.75, -0.6, 0.55, 1.7];
const START = -7;
const END = 7;
const COLORS = ["#cf4257", "#f2b632", "#4aa8e0", "#5fae3a"];

export interface RaceEvents {
  onOff: () => void;
  onHalf: () => void;
  onDawdle: (id: BugId, what: Dawdle) => void;
  onSprint: (id: BugId) => void;
  onStep: () => void;
  /** All in, in the order they came. */
  onDone: (order: BugId[]) => void;
}

export interface Race extends Mode {
  cheer: () => void;
}

interface Racer {
  id: BugId;
  model: BugModel;
  holder: THREE.Group;
  motion: Motion;
  want: Motion;
  x: number;
  pace: number;
  /** From a cheer: fades. */
  boost: number;
  hop: number;
  doing: Dawdle | null;
  left: number;
  next: number;
  turn: number;
  isIn: boolean;
}

export function createRace(options: {
  /** The first is the one cheered for. */
  racers: readonly BugId[];
  isReduced: boolean;
  events: RaceEvents;
}) {
  return (stage: Stage): Race => {
    const { events, isReduced } = options;
    const habitat = buildHabitat("beach", stage.quality);
    const scene = new THREE.Scene();
    scene.background = habitat.background;
    const fog = fogOf("beach");
    scene.fog = fog;
    scene.environment = skyEnvironment(stage.renderer, habitat.look);
    scene.environmentIntensity = 0.6;
    scene.add(habitat.group);
    const sparkles = createSparkles();
    scene.add(sparkles.points);

    // The track: a raked patch, lanes of pebbles, two lines and some flags.
    const track = new THREE.Group();
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(17.5, 0.24, 5),
      matte("#e9cf94", { roughness: 1 })
    );
    bed.receiveShadow = true;
    track.add(bed);
    const pebble = matte("#fff6df");
    for (let lane = 0; lane <= 4; lane += 1)
      for (let i = 0; i < 27; i += 1)
        track.add(
          ball(
            [0.1, 0.06, 0.08],
            [-8.3 + i * 0.64, 0.13, -2.35 + lane * 1.15],
            pebble,
            true
          )
        );
    const checks = paint(64, (g, w, h) => {
      for (let i = 0; i < 2; i += 1)
        for (let j = 0; j < 8; j += 1) {
          g.fillStyle = (i + j) % 2 ? "#26331f" : "#fffdf3";
          g.fillRect((i * w) / 2, (j * h) / 8, w / 2, h / 8);
        }
    });
    for (const x of [START + 0.7, END]) {
      const line = new THREE.Mesh(
        new THREE.PlaneGeometry(0.5, 4.6),
        new THREE.MeshStandardMaterial(
          x === END ? { map: checks } : { color: "#fffdf3" }
        )
      );
      line.rotation.x = -Math.PI / 2;
      line.position.set(x, 0.135, 0);
      line.receiveShadow = true;
      track.add(line);
    }
    const wood = matte("#8a5a2c");
    const arch = new THREE.Group();
    for (const z of [-2.6, 2.6])
      arch.add(
        limb(
          [
            [0, 0, z],
            [0, 2.5, z],
          ],
          [0.08, 0.06],
          wood
        )
      );
    for (let i = 0; i < 9; i += 1) {
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.46, 3),
        matte(COLORS[i % 4], { side: THREE.DoubleSide })
      );
      const z = -2.3 + i * 0.575;
      flag.position.set(0, 2.2 - Math.cos((z / 2.6) * 1.4) * 0.35, z);
      flag.rotation.set(Math.PI, 0, 0);
      flag.scale.x = 0.2;
      flag.castShadow = true;
      arch.add(flag);
    }
    arch.position.x = END;
    track.add(arch);
    scene.add(track);
    // Whatever the tide left on the track has been carried off it.
    const clear = new THREE.Box3(
      new THREE.Vector3(-8.9, -1, -2.6),
      new THREE.Vector3(8.9, 3, 2.6)
    );
    for (const thing of habitat.group.children) {
      const box = new THREE.Box3().setFromObject(thing);
      if (box.max.x - box.min.x < 6 && box.intersectsBox(clear))
        thing.visible = false;
    }

    const racers: Racer[] = options.racers.map((id, i) => {
      const model = buildBug(id);
      pose(model, 0, { walk: 0, fly: 0, shy: 0 });
      const size = new THREE.Box3()
        .setFromObject(model.root)
        .getSize(new THREE.Vector3());
      // All about the same length, whoever they are.
      const scale = Math.min(1.5, 1.35 / size.z, 1.25 / (size.x * 0.75));
      model.root.scale.setScalar(scale);
      const holder = new THREE.Group();
      holder.add(model.root);
      holder.position.set(
        START,
        0.13,
        LANES[(i * 2 + 2 + (i > 1 ? 1 : 0)) % 4]
      );
      holder.rotation.y = Math.PI / 2;
      scene.add(holder);
      return {
        id,
        model,
        holder,
        motion: { walk: 0, fly: 0, shy: 0 },
        want: { walk: 0, fly: 0, shy: 0 },
        x: START,
        pace: 0.62 + Math.random() * 0.2,
        boost: 0,
        hop: 0,
        doing: null,
        left: 0,
        next: 1.5 + Math.random() * 3,
        turn: 0,
        isIn: false,
      };
    });
    const mine = racers[0];
    // A ring under the one you picked, so it's never lost.
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.86, 48),
      new THREE.MeshBasicMaterial({ color: "#e8642c", transparent: true })
    );
    ring.rotation.x = -Math.PI / 2;
    scene.add(ring);

    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
    let back = 11;
    let look = START + 2;
    let half = 4;
    let clock = 0;
    let isOff = false;
    let isHalf = false;
    let stepIn = 0;
    const order: BugId[] = [];

    const dawdles: Dawdle[] = ["snack", "nap", "back", "spin"];

    const run = (r: Racer, dt: number) => {
      r.boost = Math.max(0, r.boost - dt * 0.55);
      r.hop = Math.max(0, r.hop - dt * 3);
      r.next -= dt;
      r.want.shy = 0;
      if (r.doing) {
        r.left -= dt;
        if (r.left <= 0) r.doing = null;
      } else if (r.next < 0 && !r.isIn && r.x < END - 1.2) {
        r.next = 3.4 + Math.random() * 4;
        if (r.boost < 0.4) {
          if (Math.random() < 0.24) {
            r.boost = 1.1;
            events.onSprint(r.id);
          } else {
            r.doing = dawdles[Math.floor(Math.random() * 4)];
            r.left = 1.6 + Math.random() * 1.2;
            events.onDawdle(r.id, r.doing);
          }
        }
      }
      let speed = r.pace * (1 + r.boost * 1.3);
      let facing = 0;
      if (r.doing === "snack") {
        speed = 0;
        r.want.shy = 0.25;
      } else if (r.doing === "nap") {
        speed = 0;
        r.want.shy = 1;
      } else if (r.doing === "back") {
        speed = -0.5;
        facing = Math.PI;
      } else if (r.doing === "spin") {
        speed = 0.12;
        facing = r.turn + dt * 5;
      } else if (Math.abs(r.turn) > Math.PI) r.turn %= Math.PI * 2;
      if (r.isIn) speed = Math.max(0, (END + 1.1 - r.x) * 1.2);
      r.turn =
        r.doing === "spin"
          ? facing
          : r.turn + (facing - r.turn) * Math.min(1, dt * 6);
      r.x = Math.max(START, r.x + speed * dt);
      r.want.walk = Math.min(1, Math.abs(speed) * 1.1);
      if (!r.isIn && r.x >= END) {
        r.isIn = true;
        r.doing = null;
        order.push(r.id);
        sparkles.burst(r.holder.position.clone().setY(0.8), 34, 1.8);
        if (order.length === racers.length) events.onDone(order);
      }
    };

    return {
      scene,
      camera,
      exposure: habitat.exposure,
      update(dt, t) {
        clock += dt;
        habitat.update(t, dt);
        sparkles.update(dt);
        if (!isOff && clock > 2.6) {
          isOff = true;
          events.onOff();
        }
        for (const r of racers) {
          if (isOff) run(r, dt);
          const k = Math.min(1, dt * 6);
          r.motion.walk += (r.want.walk - r.motion.walk) * k;
          r.motion.shy += (r.want.shy - r.motion.shy) * k;
          pose(r.model, t + r.pace * 9, r.motion);
          const lift = isReduced ? 0 : Math.sin(r.hop * Math.PI) * 0.35;
          r.holder.position.x = r.x;
          r.holder.position.y = 0.13 + Math.max(0, lift);
          r.holder.rotation.set(
            r.doing === "snack" ? Math.sin(t * 9) * 0.09 + 0.1 : 0,
            Math.PI / 2 + r.turn,
            0,
            "YXZ"
          );
        }
        if (isOff && order.length < racers.length) {
          stepIn -= dt;
          if (stepIn < 0) {
            stepIn = 0.7;
            events.onStep();
          }
        }
        if (!isHalf && racers.some((r) => r.x > 0)) {
          isHalf = true;
          events.onHalf();
        }
        ring.position.set(mine.x, 0.15, mine.holder.position.z);
        // With yours, but never past what there is to see.
        const lead = Math.max(...racers.map((r) => r.x));
        const goal = THREE.MathUtils.clamp(
          mine.x * 0.65 + lead * 0.35 + half * 0.25,
          START - 1.2 + half,
          Math.max(START - 1.2 + half, END + 1.9 - half)
        );
        look += (goal - look) * Math.min(1, dt * 2.5);
        camera.position.set(look, back * 0.44, back * 0.9);
        camera.lookAt(look, 0.7, 0);
      },
      resize(w, h) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        const tan = Math.tan((camera.fov * Math.PI) / 360);
        back = Math.max(11, Math.min(18, 3.4 / (tan * camera.aspect)));
        half = Math.min(8.5, tan * camera.aspect * back);
        const further = back - 11;
        const clear = fogOf("beach");
        fog.near = clear.near + further;
        fog.far = clear.far + further;
      },
      cheer() {
        if (!isOff || mine.isIn) return;
        mine.doing = null;
        mine.boost = Math.min(1, mine.boost + 0.3);
        mine.hop = 1;
        sparkles.burst(mine.holder.position.clone().setY(1.1), 5, 0.8);
      },
      down() {
        this.cheer();
      },
      dispose() {
        for (const r of racers) r.model.dispose();
        habitat.dispose();
        checks.dispose();
        scene.environment?.dispose();
        for (const child of [...scene.children])
          if (child !== habitat.group) disposeTree(child);
      },
    };
  };
}
