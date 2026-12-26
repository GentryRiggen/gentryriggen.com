/**
 * Sniff and Snack: put something smelly on the plate, let the breeze carry
 * it, and wait to see who likes that kind of thing. Who comes is true: a
 * dead leaf butterfly does love mushy fruit and a dung beetle does love
 * poop. Working out who likes what is the game.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { BugId } from "@/lib/bug-safari/bugs";
import { TRICKS } from "@/lib/bug-safari/tricks";
import { DRAWN } from "../explore";
import { matte, paint, type Vec } from "../kit";
import type { PointerInfo } from "../stage";
import { canFly, frameOf, type Actor, type MakeTrick } from "./base";
import { banana, cheese, dish, dog, honey, melon, poop } from "./snacks";

const CLOTH = 0.2;
const PLATE = new THREE.Vector3(0, CLOTH, -1.0);
const TOP = CLOTH + 0.06;
const ROW_Z = 1.45;

interface Menu {
  id: string;
  make: () => THREE.Group;
  smell: string;
  /** Who really does come to it; the first is the one who loves it most. */
  guests: readonly BugId[];
  put: string;
  nobody: string;
}

const MENU: readonly Menu[] = [
  {
    id: "honey",
    make: honey,
    smell: "#ffc23c",
    guests: ["gardenant", "mosquito", "housefly"],
    put: "Sticky, sweet honey! Mmmm. Who will smell it?",
    nobody: "Nobody wants honey just now. Too sticky! Try another snack.",
  },
  {
    id: "banana",
    make: banana,
    smell: "#d8a640",
    guests: ["deadleafbutterfly", "housefly"],
    put: "Eww, a mushy old banana! Somebody might love that.",
    nobody: "Not even a nibble. That banana is all alone! Try another.",
  },
  {
    id: "melon",
    make: melon,
    smell: "#ff8f86",
    guests: ["stagbeetle", "gardenant"],
    put: "Juicy melon! Drip, drip. Who's thirsty?",
    nobody: "No melon fans out there today. More for you! Try another.",
  },
  {
    id: "cheese",
    make: cheese,
    smell: "#d5e85a",
    guests: ["housefly"],
    put: "Phew! This cheese smells like feet!",
    nobody: "Everybody held their nose! Try a different snack.",
  },
  {
    id: "poop",
    make: poop,
    smell: "#a5c94a",
    guests: ["dungbeetle", "housefly"],
    put: "Poop on a silver dish! Fancy. Who could want THAT?",
    nobody: "The poop is a bit sad. Nobody came! Try another snack.",
  },
];

const HERE: Partial<Record<BugId, string>> = {
  gardenant: "Ants! One found it, then told all her friends. Tap one!",
  mosquito: "A boy mosquito! He never bites. He only sips sweet things.",
  housefly: "Bzzz! A fly. It's tasting your snack with its feet! Tap it.",
  deadleafbutterfly:
    "It's not a leaf, it's a butterfly! It loves mushy old fruit.",
  stagbeetle: "A stag beetle! It licks up soft, sweet fruit. Tap it!",
  dungbeetle: "A dung beetle! Poop is its best dinner ever. Really! Tap it.",
};

/** A red and white picnic cloth, thick enough to lie over the bumps. */
function cloth(): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new RoundedBoxGeometry(8.4, 0.34, 5.4, 6, 0.14),
    matte("#ffffff", {
      roughness: 0.95,
      map: paint(1024, (g, w, h) => {
        g.fillStyle = "#fff8ec";
        g.fillRect(0, 0, w, h);
        const n = 14;
        g.fillStyle = "rgba(222,58,52,0.55)";
        for (let i = 0; i < n; i += 2) {
          g.fillRect((i * w) / n, 0, w / n, h);
          g.fillRect(0, (i * h) / 10, w, h / 10);
        }
        // The weave.
        g.globalAlpha = 0.05;
        g.fillStyle = "#5a1010";
        for (let i = 0; i < w; i += 4) {
          g.fillRect(i, 0, 1.4, h);
          g.fillRect(0, i, w, 1.4);
        }
      }),
    })
  );
  const pos = mesh.geometry.attributes.position;
  const uv = mesh.geometry.attributes.uv;
  for (let i = 0; i < pos.count; i += 1)
    uv.setXY(i, pos.getX(i) / 8.4 + 0.5, pos.getZ(i) / 5.4 + 0.5);
  mesh.position.set(0, CLOTH - 0.17, 0.1);
  mesh.rotation.y = 0.04;
  mesh.receiveShadow = true;
  return mesh;
}

/** One squiggle of smell. */
function squiggle(): THREE.Mesh<THREE.TubeGeometry, THREE.MeshBasicMaterial> {
  const points = Array.from(
    { length: 33 },
    (_, i) => new THREE.Vector3(Math.sin(i * 0.46) * 0.085, i * 0.027, 0)
  );
  return new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points),
      64,
      0.034,
      8,
      false
    ),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    })
  );
}

type Part = "choose" | "hop" | "smell" | "come" | "eat" | "back" | "dog" | "go";

export const snack: MakeTrick = (world) => {
  const { scene, sparkles } = world;
  scene.add(cloth());
  const plate = dish(1.15, false);
  plate.position.copy(PLATE);
  scene.add(plate);

  const row = MENU.map((menu, i) => {
    const isGrand = menu.id === "poop";
    const saucer = dish(
      0.48,
      isGrand,
      ["#f2b632", "#4c7d3a", "#cf4257"][i % 3]
    );
    const node = menu.make();
    scene.add(saucer, node);
    return {
      menu,
      node,
      saucer,
      home: new THREE.Vector3(),
      from: new THREE.Vector3(),
      /** 0 at home in the row, 1 on the plate, on its way between. */
      part: 1,
      isOn: false,
      eaten: 0,
      poke: 0,
    };
  });
  type Dish = (typeof row)[number];

  const smells = Array.from({ length: 7 }, (_, i) => {
    const node = squiggle();
    scene.add(node);
    return { node, life: 1 + i, lane: 0, tilt: 0 };
  });
  let smellGap = 0;

  const visitor = dog();
  visitor.root.visible = false;
  visitor.root.scale.setScalar(0.95);
  scene.add(visitor.root);
  let dogIn = 3 + Math.floor(Math.random() * 3);

  let part: Part = "choose";
  let clock = 0;
  let chosen: Dish | null = null;
  let actor: Actor | null = null;
  let friends: Actor[] = [];
  let side = 1;
  let wait = 2;
  let path: THREE.CatmullRomCurve3 | null = null;
  let long = 2;
  let spot = new THREE.Vector3();
  let isFlying = false;
  let soon = 0;
  let about: BugId[] = [];
  let hasSaidGuest = false;
  let seen: BugId | null = null;
  let hints = 0;
  let span = 6;

  const layOut = () => {
    row.forEach((d, i) => {
      d.home.set((i - 2) * (span / 5.05), CLOTH + 0.045, ROW_Z);
      d.saucer.position.set(d.home.x, CLOTH, ROW_Z);
      const s = span < 5 ? 0.82 : 1;
      d.saucer.scale.setScalar(s);
      if (!d.isOn) {
        d.node.position.copy(d.home);
        d.node.scale.setScalar(s);
      }
    });
  };

  const hungry = () => {
    const bugs = TRICKS.snack.bugs.filter((id) => id !== seen);
    const by = (id: BugId) => world.starsOf(id) + Math.random() * 1.2;
    const list = [...bugs].sort((a, b) => by(a) - by(b));
    // Everybody at first; later only a few are about, and you find out who.
    about = list.slice(0, Math.round(5 - world.hard() * 3));
  };

  const sendHome = (d: Dish) => {
    d.isOn = false;
    d.part = 0;
    d.from.copy(d.node.position);
    d.eaten = 0;
  };

  const reset = () => {
    if (chosen) sendHome(chosen);
    chosen = null;
    for (const friend of friends) world.removeBug(friend);
    friends = [];
    if (actor && !actor.isCaught) world.removeBug(actor);
    actor = null;
    part = "choose";
    clock = 0;
  };

  const guestFor = (d: Dish) => {
    const guests = d.menu.guests.filter((id) => about.includes(id));
    if (!guests.length) return null;
    // The fly comes to anything, so it lets the others go first.
    return Math.random() < 0.8
      ? guests[0]
      : guests[Math.floor(Math.random() * guests.length)];
  };

  const choose = (d: Dish) => {
    if (chosen === d) return;
    if (chosen) sendHome(chosen);
    chosen = d;
    d.isOn = true;
    d.part = 0;
    d.from.copy(d.node.position);
    part = "hop";
    clock = 0;
    side = Math.random() < 0.5 ? 1 : -1;
    world.sound("lift");
    world.say(d.menu.put);
  };

  /** Loops in the air, or a walk over the cloth, ending at the plate. */
  const wayIn = (id: BugId, a: Actor) => {
    const wide = span / 2 + 1.4;
    isFlying =
      canFly(a) &&
      (id !== "stagbeetle" || Math.random() < 0.5) &&
      id !== "dungbeetle" &&
      id !== "gardenant";
    const isBall = id === "dungbeetle";
    const reach = isBall ? 1.62 : 0.8;
    const angle = 0.25 + Math.random() * 0.45;
    spot = new THREE.Vector3(
      PLATE.x + side * Math.cos(angle) * reach,
      isBall ? CLOTH : TOP + 0.03,
      PLATE.z + Math.sin(angle) * reach
    );
    const points: Vec[] = [];
    if (isFlying) {
      const turns = 1.2 + Math.random() * 0.9 + world.hard() * 0.6;
      const spin = Math.random() < 0.5 ? 1 : -1;
      const start = Math.atan2(0.4, side);
      points.push([side * wide, 2.7, -2.4]);
      const N = 12;
      for (let i = 1; i <= N; i += 1) {
        const k = i / N;
        const a2 = start + spin * k * turns * Math.PI * 2;
        const r = (1 - k) * Math.min(1.9, span * 0.3) + 0.5;
        points.push([
          PLATE.x + Math.cos(a2) * r,
          2.35 - k * 1.1 + Math.sin(i * 2.3) * 0.2,
          PLATE.z + 0.2 + Math.sin(a2) * r * 0.6,
        ]);
      }
      points.push([spot.x, spot.y + 0.45, spot.z + 0.05], spot.toArray());
      long = id === "housefly" ? 3 : 4;
    } else {
      const z = PLATE.z + 0.2 + Math.random() * 1.0;
      points.push(
        [side * wide, CLOTH, z],
        [side * (wide * 0.72), CLOTH, z + 0.35],
        [side * (1.95 + (isBall ? 0.4 : 0)), CLOTH, z * 0.4 - 0.25],
        spot.toArray()
      );
      long = id === "gardenant" ? 4 : 3.6;
    }
    path = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
      false,
      "centripetal"
    );
  };

  const invite = (id: BugId) => {
    const size = id === "gardenant" ? 0.72 : id === "stagbeetle" ? 1.1 : 1.02;
    const a = world.addBug(id, DRAWN[id] * size);
    actor = a;
    seen = id;
    hasSaidGuest = false;
    wayIn(id, a);
    const start = path?.getPointAt(0) ?? spot;
    a.holder.position.copy(start);
    if (id === "gardenant")
      friends = Array.from({ length: 4 }, (_, i) => {
        const friend = world.addBug(id, DRAWN[id] * (0.52 + (i % 2) * 0.06));
        friend.holder.position.copy(start);
        return friend;
      });
    part = "come";
    clock = 0;
    world.say(
      Math.random() < 0.5
        ? "Shh! Somebody smelled it. Here they come!"
        : "Sniff, sniff! Somebody's on the way. Hold still!"
    );
  };

  const smelled = () => {
    const d = chosen;
    if (!d) return;
    dogIn -= 1;
    if (dogIn <= 0) {
      dogIn = 4 + Math.floor(Math.random() * 4);
      part = "dog";
      clock = 0;
      visitor.root.visible = true;
      world.sound("sniff");
      return;
    }
    const id = guestFor(d);
    if (id) {
      invite(id);
      return;
    }
    world.sound("empty");
    hints += 1;
    const hope = MENU.find((m) => m.guests.some((g) => about.includes(g)));
    // After two empty plates, a nudge the right way.
    world.say(
      hints > 1 && hope
        ? `Somebody out there is dreaming of ${hope.id === "poop" ? "POOP" : hope.id}!`
        : d.menu.nobody
    );
    reset();
  };

  /** Where somebody is on the way, the followers a little behind. */
  const ride = (a: Actor, k: number, t: number, behind = 0) => {
    if (!path) return;
    const at = THREE.MathUtils.clamp(k - behind, 0, 1);
    const p = path.getPointAt(at);
    const ahead = path.getTangentAt(Math.min(0.999, Math.max(0.001, at)));
    if (!isFlying) {
      // Up over the plate's rim.
      const d = Math.hypot(p.x - PLATE.x, p.z - PLATE.z);
      const rim = THREE.MathUtils.smoothstep(1.32 - d, 0, 0.2);
      if (a.id !== "dungbeetle") p.y = CLOTH + rim * 0.12;
    } else p.y += Math.sin(t * 9) * 0.03;
    a.holder.position.copy(p);
    a.holder.rotation.set(0, Math.atan2(ahead.x, ahead.z), 0);
    const isStill = at <= 0 || at >= 1;
    a.want.fly = isFlying && k < 0.96 ? 1 : 0;
    a.want.walk = !isFlying && !isStill ? 1 : 0;
  };

  const leave = () => {
    part = "go";
    clock = 0;
    world.sound("munch");
    world.say("Burp! All full, and off it goes. Put out another snack!");
  };

  hungry();

  return {
    next() {
      reset();
      hints = 0;
      hungry();
      world.say(
        world.hard() > 0.4
          ? "New noses about! Which snack will they like?"
          : "What shall we put out next? Pick a snack!"
      );
    },
    resize() {
      const { width, height } = world.size();
      span = height > width ? 4.2 : 6.2;
      layOut();
      world.setView(
        frameOf(world, {
          at: [0, 0.7, height < 500 ? 0.75 : 0.25],
          w: span + 0.35,
          h: height < 500 ? 3.4 : 3.8,
          toward: [0, 0.46, 1],
        })
      );
    },
    update(dt, t) {
      clock += dt;
      soon = Math.max(0, soon - dt);
      const small = span < 5 ? 0.82 : 1;
      row.forEach((d, i) => {
        d.poke = Math.max(0, d.poke - dt * 2.4);
        d.part = Math.min(1, d.part + dt * 1.8);
        const k = THREE.MathUtils.smoothstep(d.part, 0, 1);
        const goal = d.isOn
          ? PLATE.clone()
              .setY(TOP - 0.01)
              .setZ(PLATE.z - 0.12)
          : d.home;
        d.node.position.lerpVectors(d.from, goal, d.part < 1 ? k : 1);
        if (d.part < 1) d.node.position.y += Math.sin(k * Math.PI) * 1.1;
        const big = d.isOn ? 1.3 : small;
        const now =
          d.node.scale.x + (big - d.node.scale.x) * Math.min(1, dt * 7);
        const squash = Math.sin(d.poke * 14) * d.poke * 0.12;
        d.node.scale.set(now, now * (1 - d.eaten * 0.3 + squash), now);
        // Pick me! Each one gives a tiny hop in turn while we choose.
        if (part === "choose" && d.part >= 1 && !world.isReduced) {
          const beat = (t * 0.55 - i * 0.2) % 2;
          if (beat > 0 && beat < 0.35)
            d.node.position.y += Math.sin((beat / 0.35) * Math.PI) * 0.09;
        }
        d.node.rotation.y = d.isOn ? Math.sin(t * 0.8) * 0.12 : 0;
      });

      // --- the smell, carried off on the breeze
      const isSmelly =
        chosen !== null && part !== "hop" && part !== "go" && part !== "choose";
      smellGap -= dt;
      if (isSmelly && chosen && smellGap <= 0) {
        const free = smells.find((s) => s.life >= 1);
        smellGap = 0.42;
        if (free) {
          free.life = 0;
          free.lane = Math.random() - 0.5;
          free.tilt = Math.random() * 6;
          free.node.material.color.set(chosen.menu.smell);
        }
      }
      for (const s of smells) {
        s.life = Math.min(9, s.life + dt * 0.4);
        const k = Math.min(1, s.life);
        s.node.visible = k < 1;
        if (k >= 1) continue;
        s.node.material.opacity = Math.sin(k * Math.PI) * 0.9;
        s.node.position.set(
          PLATE.x + s.lane * 0.6 + side * k * k * span * 0.52,
          TOP + 0.75 + k * 0.95 + Math.sin(t * 2 + s.tilt) * 0.06,
          PLATE.z - 0.1 + s.lane * 0.4
        );
        s.node.rotation.z = -side * (0.15 + k * 1.0);
        s.node.scale.setScalar(0.7 + k * 0.5);
      }

      // --- what happens on the plate
      const d = chosen;
      if (part === "hop" && clock > 0.62 && d) {
        part = "smell";
        clock = 0;
        d.poke = 1;
        wait = 1.5 + Math.random() * 1.3;
        world.sound("boing");
      } else if (part === "smell" && clock > wait) smelled();
      else if (part === "dog") {
        const v = visitor.root;
        const isPoop = d?.menu.id === "poop";
        const end = isPoop ? 2.6 : 4;
        const come = THREE.MathUtils.smoothstep(clock, 0, 0.9);
        const go = THREE.MathUtils.smoothstep(clock, end - 0.7, end);
        const far = span / 2 + 2.4;
        const near = 1.15;
        const x = near + (far - near) * (1 - come + go);
        v.position.set(side * x, 1.05, PLATE.z - 0.1);
        v.rotation.set(0.22, -side * 1.15, 0);
        const lick = clock > 1.5 && !isPoop ? Math.sin(clock * 9) : 0;
        const nosing = clock > 0.8 && clock < 1.5 ? Math.sin(clock * 22) : 0;
        v.position.y += nosing * 0.03 - Math.max(0, lick) * 0.08;
        visitor.tongue.position.set(0, -0.32, 0.6 + Math.max(0, lick) * 0.3);
        visitor.jaw.position.y = -0.28 - Math.max(0, lick) * 0.06;
        visitor.ears.forEach((ear, i) => {
          ear.rotation.z =
            Math.sin(t * 7 + i) * 0.08 + (i ? -1 : 1) * Math.abs(lick) * 0.16;
        });
        if (d && !isPoop && clock > 1.6)
          d.eaten = Math.min(3, d.eaten + dt * 1.7);
        if (clock - dt < 1.5 && clock >= 1.5) {
          world.sound(isPoop ? "empty" : "munch");
          world.say(
            isPoop
              ? "Next door's dog had a sniff. Even HE said no thank you!"
              : "That's no bug! Next door's dog licked the plate clean!"
          );
        }
        if (clock > end) {
          v.visible = false;
          reset();
        }
      }

      const a = actor;
      if (!a || a.isCaught) return;
      if (part === "come") {
        const k = Math.min(1, clock / long);
        ride(a, isFlying ? k : THREE.MathUtils.smoothstep(k, -0.6, 1), t);
        friends.forEach((f, i) => ride(f, k, t, 0.09 * (i + 1)));
        if (k >= 1) {
          part = "eat";
          clock = 0;
          world.sound("munch");
        }
      } else if (part === "eat") {
        a.want.walk = 0;
        a.want.fly = 0;
        // Down with its head, over and over: busy.
        const bob = Math.max(0, Math.sin(t * 6));
        const to = Math.atan2(
          PLATE.x - a.holder.position.x,
          PLATE.z - a.holder.position.z
        );
        const turn = a.id === "dungbeetle" ? to + side * 0.7 : to;
        a.holder.rotation.y +=
          (turn - a.holder.rotation.y) * Math.min(1, dt * 5);
        a.holder.rotation.x = bob * 0.13;
        friends.forEach((f, i) => {
          // They spread out round the snack.
          const angle = [-0.45, 1.4, 2.15, 2.9][i];
          const goal = new THREE.Vector3(
            PLATE.x + side * Math.cos(angle) * 0.95,
            TOP + 0.03,
            PLATE.z + Math.sin(angle) * 0.95
          );
          const p = f.holder.position;
          f.want.walk = p.distanceTo(goal) > 0.08 ? 1 : 0;
          p.lerp(goal, Math.min(1, dt * 2.2));
          f.holder.rotation.y = Math.atan2(PLATE.x - p.x, PLATE.z - p.z);
        });
        if (d) d.eaten = Math.min(1, d.eaten + dt * 0.12);
        if (!hasSaidGuest && clock > 0.35) {
          hasSaidGuest = true;
          world.say(HERE[a.id] ?? "It's eating! Tap it gently now.");
        }
        if (clock > 9 - world.hard() * 4) leave();
      } else if (part === "back") {
        // Startled: off a little way, then it can't resist.
        const k = Math.min(1, clock / 1.1);
        const p = a.holder.position;
        const goal = new THREE.Vector3(
          side * Math.min(2.6, span * 0.42),
          isFlying ? 1.9 : CLOTH,
          PLATE.z + 0.55
        );
        p.lerp(goal, Math.min(1, dt * 3.4));
        a.want.fly = isFlying ? 1 : 0;
        a.want.walk = isFlying ? 0 : 1;
        a.holder.rotation.set(0, side * 1.6, 0);
        friends.forEach((f) => f.holder.position.lerp(goal, dt * 2));
        if (k >= 1 && clock > 1.6) {
          path = new THREE.CatmullRomCurve3([
            p.clone(),
            p
              .clone()
              .lerp(spot, 0.6)
              .setY(isFlying ? 1.3 : CLOTH),
            spot.clone(),
          ]);
          long = 1.7;
          part = "come";
          clock = 0;
        }
      } else if (part === "go") {
        const out = Math.min(1, clock / 1.8);
        a.holder.position.x += side * dt * (1 + out * 3);
        a.holder.rotation.set(0, side * 1.57, 0);
        if (isFlying) {
          a.want.fly = 1;
          a.holder.position.y += dt * 1.5;
        } else {
          a.want.walk = 1;
          a.holder.position.y = Math.max(CLOTH, a.holder.position.y - dt * 0.4);
        }
        friends.forEach((f) => {
          f.want.walk = 1;
          f.holder.position.x += side * dt * 2.4;
          f.holder.rotation.y = side * 1.57;
        });
        if (clock > 2) {
          reset();
          hungry();
        }
      }
    },
    down(p: PointerInfo) {
      const near = (at: THREE.Vector3) => {
        const s = world.onScreen(at);
        return Math.hypot(s.x - p.x, s.y - p.y);
      };
      const { width, height } = world.size();
      const reach = Math.max(58, Math.min(width, height) * 0.13);
      if (actor && !actor.isCaught && (part === "eat" || part === "come")) {
        const all = [actor, ...friends];
        const hit = all.reduce((a, b) =>
          near(a.holder.position) < near(b.holder.position) ? a : b
        );
        if (
          near(hit.holder.position.clone().setY(hit.holder.position.y + 0.2)) <
          reach
        ) {
          if (part === "eat") {
            world.catchBug(hit);
            friends = all.filter((one) => one !== hit);
            actor = hit;
            part = "go";
            return;
          }
          if (clock / long > 0.55 && soon <= 0) {
            soon = 3;
            part = "back";
            clock = 0;
            world.sound("swoop");
            world.say("Oops, too soon! Wait until it's busy eating.");
            return;
          }
          sparkles.burst(hit.holder.position.clone(), 4, 0.6);
          return;
        }
      }
      let best: Dish | null = null;
      let least = Infinity;
      for (const d of row) {
        if (d.isOn) continue;
        const far = near(d.home.clone().setY(CLOTH + 0.3));
        if (far < least) {
          least = far;
          best = d;
        }
      }
      if (best && least < Math.max(reach, width / 9)) {
        best.poke = 1;
        if (part === "choose" || part === "hop" || part === "smell")
          choose(best);
        else world.sound("tap");
      } else if (chosen && near(PLATE.clone().setY(0.6)) < reach * 1.4) {
        chosen.poke = 1;
        world.sound("tap");
      }
    },
    targets: () => {
      if (actor && !actor.isCaught && (part === "eat" || part === "come"))
        return [
          {
            name: part === "eat" ? "bug" : "wait",
            ...world.onScreen(
              actor.holder.position.clone().setY(actor.holder.position.y + 0.15)
            ),
          },
        ];
      if (part !== "choose") return [];
      return [...row]
        .sort(
          (a, b) =>
            Number(!a.menu.guests.some((g) => about.includes(g))) -
            Number(!b.menu.guests.some((g) => about.includes(g)))
        )
        .map((d) => ({
          name: `snack-${d.menu.id}`,
          ...world.onScreen(d.home.clone().setY(CLOTH + 0.3)),
        }));
    },
    win() {
      if (!actor || actor.isCaught) {
        reset();
        const id = world.nextBug();
        const d = row.find((one) => one.menu.guests[0] === id) ?? row[0];
        choose(d);
        invite(id);
      }
      if (actor) {
        actor.holder.position.copy(spot);
        world.catchBug(actor);
        part = "go";
      }
    },
  };
};
