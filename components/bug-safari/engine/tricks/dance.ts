/**
 * Spider Dance: a very small dancer on a red rock shows his moves and the
 * child dances them back on four big painted pebbles, each with its own
 * colour, note and picture. The dance grows a move at a time; a wrong step
 * only makes him giggle and show it again.
 */
import * as THREE from "three";
import type { SoundId } from "../../audio/sounds";
import { DRAWN } from "../explore";
import { rock } from "../habitats";
import { ball, joinStill, limb, matte, paint, shell } from "../kit";
import { frameOf, type Actor, type MakeTrick } from "./base";

const STAGE_Y = 0.92;
const HOME = new THREE.Vector3(0, STAGE_Y + 0.04, -0.55);

/** The moves, as the pebbles lie from left to right. */
const MOVES = ["left", "fan", "jump", "right"] as const;
type Move = (typeof MOVES)[number];

const PADS: Record<Move, { color: string; note: SoundId }> = {
  left: { color: "#2f8fe0", note: "note1" },
  fan: { color: "#e2475a", note: "note2" },
  jump: { color: "#f2b01e", note: "note3" },
  right: { color: "#3da35a", note: "note4" },
};

/** The move, painted in cream on its pebble. */
function picture(move: Move): THREE.Texture {
  return paint(256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = "#fffaf0";
    g.fillStyle = "#fffaf0";
    g.lineCap = "round";
    g.lineJoin = "round";
    const y = move === "jump" ? 112 : 150;
    const line = (points: number[], width: number) => {
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2)
        g.lineTo(points[i], points[i + 1]);
      g.stroke();
    };
    if (move === "fan") {
      // The fan stands up behind him, striped.
      g.beginPath();
      g.moveTo(128, 150);
      g.arc(128, 128, 92, Math.PI * 1.02, Math.PI * 1.98);
      g.closePath();
      g.fill();
      g.save();
      g.globalCompositeOperation = "destination-out";
      g.lineWidth = 9;
      for (let i = 1; i < 6; i += 1) {
        const a = Math.PI * (1 + i / 6);
        g.beginPath();
        g.moveTo(128 + Math.cos(a) * 44, 128 + Math.sin(a) * 44);
        g.lineTo(128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82);
        g.stroke();
      }
      g.beginPath();
      g.ellipse(128, y - 2, 44, 40, 0, 0, 7);
      g.fill();
      g.restore();
    }
    // Little legs on both sides, then the body and two eyes.
    for (const s of [-1, 1])
      for (const k of [0, 1, 2]) {
        const isUp =
          k === 0 &&
          ((move === "left" && s < 0) || (move === "right" && s > 0));
        if (isUp)
          line(
            [128 + s * 26, y - 8, 128 + s * 62, y - 50, 128 + s * 66, y - 108],
            19
          );
        else
          line(
            [
              128 + s * 26,
              y + k * 7,
              128 + s * (58 - k * 5),
              y - 8 + k * 15,
              128 + s * (70 - k * 9),
              y + 24 + k * 14,
            ],
            9
          );
      }
    g.beginPath();
    g.ellipse(128, y, 36, 33, 0, 0, 7);
    g.fill();
    g.save();
    g.globalCompositeOperation = "destination-out";
    for (const s of [-1, 1]) {
      g.beginPath();
      g.arc(128 + s * 13, y - 6, 9, 0, 7);
      g.fill();
    }
    g.restore();
    if (move === "jump") {
      // Up he goes: two springy lines and the ground far below.
      line([98, 214, 158, 214], 12);
      line([84, 188, 84, 166], 9);
      line([172, 188, 172, 166], 9);
    }
    if (move === "left" || move === "right") {
      const s = move === "left" ? -1 : 1;
      const x = 128 + s * 66;
      for (const d of [-1, 1]) {
        g.lineWidth = 8;
        g.beginPath();
        g.arc(x, y - 96, 30, d < 0 ? 3.5 : -0.95, d < 0 ? 4.1 : -0.35);
        g.stroke();
      }
    }
  });
}

/** One layer of red desert rock, its rim worn uneven. */
function slab(wide: number, tall: number, color: string, seed: number) {
  const geometry = new THREE.CylinderGeometry(wide, wide * 1.05, tall, 30, 1);
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i += 1) {
    const a = Math.atan2(at.getZ(i), at.getX(i));
    const k =
      1 +
      Math.sin(a * 3 + seed) * 0.035 +
      Math.sin(a * 7 + seed * 2.3) * 0.02 +
      Math.sin(a * 13 + seed) * 0.008;
    at.setX(i, at.getX(i) * k);
    at.setZ(i, at.getZ(i) * k * 0.62);
  }
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, matte(color, { roughness: 0.92 }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A flower on a thin stalk, its feet at the origin. */
function daisy(tall: number, color: string) {
  const root = new THREE.Group();
  const petal = matte(color, { roughness: 0.8 });
  root.add(
    limb(
      [
        [0, 0, 0],
        [0.05, tall * 0.55, 0],
        [0, tall, 0.04],
      ],
      [0.035, 0.03, 0.024],
      matte("#7d8f45")
    )
  );
  const head = new THREE.Group();
  head.position.set(0, tall, 0.06);
  head.rotation.x = 0.25;
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    const one = ball(
      [0.15, 0.062, 0.03],
      [Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0],
      petal
    );
    one.rotation.z = a;
    head.add(one);
  }
  head.add(ball([0.1, 0.1, 0.06], [0, 0, 0.03], matte("#a8542a"), true));
  root.add(head);
  joinStill(root, () => {}, 1);
  return root;
}

/** Mirrors all over, on a string from nowhere. */
function discoBall() {
  const root = new THREE.Group();
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 20, 12),
    new THREE.MeshStandardMaterial({
      color: "#f2f6ff",
      metalness: 1,
      roughness: 0.12,
      flatShading: true,
    })
  );
  globe.castShadow = true;
  const lines = new THREE.LineSegments(
    new THREE.EdgesGeometry(globe.geometry, 1),
    new THREE.LineBasicMaterial({ color: "#7886a4" })
  );
  lines.scale.setScalar(1.002);
  globe.add(lines);
  root.add(
    globe,
    ball([0.09, 0.07, 0.09], [0, 0.5, 0], matte("#8a94a8"), true),
    limb(
      [
        [0, 0.5, 0],
        [0, 6, 0],
      ],
      [0.018, 0.018],
      matte("#5c667a")
    )
  );
  return { root, globe };
}

type Part = "enter" | "show" | "turn" | "good" | "oops" | "finale" | "gone";

export const dance: MakeTrick = (world) => {
  const { scene, sparkles } = world;

  // The stage: a flat red rock, with a smaller one to hop up from.
  const slabs = [
    slab(2.35, 0.34, "#a8452b", 1),
    slab(2.0, 0.3, "#d9774b", 2),
    slab(1.85, 0.32, "#bf5534", 3),
  ];
  slabs.forEach((one, i) => {
    one.position.set(
      [0.06, -0.05, 0][i],
      [0.13, 0.45, STAGE_Y - 0.17][i],
      -0.7
    );
    scene.add(one);
  });
  const step = rock([0.8, 0.45, 0.6], "#b9502f", 7);
  step.position.set(-2.25, 0, -0.5);
  const other = rock([0.65, 0.6, 0.55], "#d0704a", 5);
  other.position.set(2.3, 0, -0.9);
  scene.add(step, other);

  // Desert daisies at the sides, who can't help bopping along.
  const daisies = [
    [-2.75, 0.35, 0.95, "#fff3df"],
    [-3.15, -0.35, 1.25, "#ffd34e"],
    [2.75, 0.3, 1.1, "#ffd34e"],
    [3.2, -0.3, 0.9, "#fff3df"],
    [-1.75, -1.9, 1.75, "#ff9fb8"],
    [1.6, -1.95, 1.65, "#ff9fb8"],
  ].map(([x, z, tall, color]) => {
    const one = daisy(Number(tall), String(color));
    one.position.set(Number(x), 0, Number(z));
    scene.add(one);
    return one;
  });
  let bop = 0;

  const pads = MOVES.map((move) => {
    const { color } = PADS[move];
    const root = new THREE.Group();
    const stone = shell(color, {
      roughness: 0.5,
      emissive: color,
      emissiveIntensity: 0,
    });
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.88, 0.88),
      new THREE.MeshBasicMaterial({
        map: picture(move),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      })
    );
    face.position.z = 0.235;
    root.add(ball([0.6, 0.53, 0.23], [0, 0, 0], stone), face);
    root.rotation.x = -0.62;
    scene.add(root);
    const glow = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.7, 56),
      new THREE.MeshBasicMaterial({
        color: "#fff6d8",
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    root.add(glow);
    return {
      move,
      root,
      stone,
      glow,
      home: new THREE.Vector3(),
      lit: 0,
      hint: 0,
      dim: 0,
    };
  });

  const disco = discoBall();
  disco.root.visible = false;
  scene.add(disco.root);
  const spots = Array.from({ length: 10 }, (_, i) => {
    const spot = new THREE.Mesh(
      new THREE.CircleGeometry(0.2, 24),
      new THREE.MeshBasicMaterial({
        color: ["#ffe27a", "#ff9ec4", "#8fdcff", "#c4f58a"][i % 4],
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    scene.add(spot);
    return spot;
  });
  const beam = new THREE.SpotLight("#fff0c4", 26, 12, 0.36, 0.7, 1.2);
  beam.position.set(1.2, 6, 3);
  beam.target.position.copy(HOME);
  scene.add(beam, beam.target);

  let actor: Actor | null = null;
  let part: Part = "enter";
  let clock = 0;
  let song: Move[] = [];
  let goal = 3;
  let at = 0;
  let isFrom = -1;
  let doing: { move: Move; t: number } | null = null;
  let tilt = 0;
  let misses = 0;
  let rounds = 0;
  let isDisco = false;
  let discoIn = 0;
  let still = 0;
  let span = 5;
  let hasSaidTurn = false;

  const beat = () => 0.82 - world.hard() * 0.26;

  const perform = (move: Move) => {
    doing = { move, t: 0 };
    const pad = pads.find((one) => one.move === move);
    if (pad) pad.lit = 1;
    world.sound(PADS[move].note);
    bop = 1;
  };

  const another = () => {
    // Two different moves to start, and never one three times running.
    const [a, b] = song.slice(-2);
    const list = MOVES.filter(
      (move) =>
        !(a === move && b === move) && !(song.length === 1 && a === move)
    );
    song.push(list[Math.floor(Math.random() * list.length)]);
  };

  const show = (wait = 0.5) => {
    part = "show";
    clock = -wait;
    at = 0;
  };

  const next = () => {
    if (actor && !actor.isCaught) world.removeBug(actor);
    const id = world.nextBug();
    const isGuest = id === "jumpingspider";
    rounds += 1;
    const a = world.addBug(id, DRAWN[id] * 2.05);
    actor = a;
    isFrom = Math.random() < 0.5 ? -1 : 1;
    a.holder.position.set(isFrom * 4.2, 0.1, -0.5);
    song = [];
    another();
    another();
    goal = 3 + Math.round(world.hard() * 2);
    misses = 0;
    part = "enter";
    clock = 0;
    doing = null;
    isDisco = rounds % 3 === 2;
    if (rounds > 1)
      world.say(
        isGuest
          ? "A jumping spider wants to dance too! Watch the moves."
          : "Here comes another little dancer! Watch the moves."
      );
  };

  const right = () => {
    at += 1;
    still = 0;
    if (at < song.length) return;
    clock = 0;
    misses = 0;
    if (song.length >= goal) {
      part = "finale";
      at = 0;
      world.say(
        isDisco
          ? "You did it! Wait, a disco ball? In the DESERT?"
          : "You did it! What a dance! Now both of us!"
      );
    } else {
      part = "good";
      world.sound("star");
      world.say(
        song.length > 2 ? "Fancy! And one more move!" : "Yes! Now a longer one."
      );
      if (actor) sparkles.burst(actor.holder.position.clone(), 12, 1.2);
    }
  };

  const wrong = () => {
    part = "oops";
    clock = 0;
    tilt = 1;
    misses += 1;
    world.after(0.35, () => world.sound("giggle"));
    world.say(
      misses % 2
        ? "Tee hee! That's a different dance. Watch him once more!"
        : "Hee hee, nearly! He'll show you again."
    );
  };

  next();

  return {
    next,
    resize() {
      const { width, height } = world.size();
      const isTall = height > width;
      span = isTall ? 3.7 : 5.6;
      pads.forEach((pad, i) => {
        if (isTall) {
          // Two by two, big and near the thumbs: waves above, tricks below.
          const isWave = pad.move === "left" || pad.move === "right";
          const isLeft = pad.move === "left" || pad.move === "fan";
          pad.home.set(
            isLeft ? -0.86 : 0.86,
            isWave ? 0.52 : 0.4,
            isWave ? 1.25 : 3.15
          );
        } else
          pad.home.set((i - 1.5) * 1.38, 0.42, 1.55 - Math.abs(i - 1.5) * 0.12);
        pad.root.scale.setScalar(isTall ? 1.12 : 1.06);
      });
      world.setView(
        frameOf(world, {
          at: isTall ? [0, 0.6, 0.6] : [0, 1.15, 0.2],
          w: span,
          h: isTall ? 5.3 : height < 500 ? 3.3 : 3.9,
          toward: [0, isTall ? 0.5 : 0.34, 1],
        })
      );
    },
    update(dt, t) {
      clock += dt;
      tilt = Math.max(0, tilt - dt * 0.6);
      pads.forEach((pad, i) => {
        pad.lit = Math.max(0, pad.lit - dt * 2.1);
        const isNext =
          part === "turn" && misses > 1 && song[at] === pad.move && still > 0.8;
        pad.hint += ((isNext ? 1 : 0) - pad.hint) * Math.min(1, dt * 4);
        const k = pad.lit;
        // While he shows a move the other stones go quiet.
        const isOther =
          part === "show" && doing !== null && doing.move !== pad.move;
        pad.dim += ((isOther ? 1 : 0) - pad.dim) * Math.min(1, dt * 9);
        pad.stone.color
          .set(PADS[pad.move].color)
          .multiplyScalar(1 - pad.dim * 0.45);
        pad.stone.emissiveIntensity =
          k * 1.1 + pad.hint * (0.5 + Math.sin(t * 3) * 0.2);
        (pad.glow.material as THREE.MeshBasicMaterial).opacity = Math.min(
          1,
          k * 1.2 + pad.hint * (0.7 + Math.sin(t * 3) * 0.25)
        );
        pad.glow.scale.setScalar(1 + Math.max(0, 1 - k - pad.hint) * 0.35);
        const push = Math.sin(k * Math.PI) * 0.12;
        pad.root.position.copy(pad.home);
        pad.root.position.y += push + Math.sin(t * 1.4 + i) * 0.012;
        pad.root.rotation.z = Math.sin(k * 9) * k * 0.1;
      });

      bop = Math.max(0, bop - dt * 2.4);
      daisies.forEach((one, i) => {
        one.rotation.z =
          Math.sin(t * 1.3 + i * 1.7) * 0.05 +
          Math.sin(bop * Math.PI) * (i % 2 ? 0.2 : -0.2);
        one.scale.y = 1 - Math.sin(bop * Math.PI) * 0.1;
      });

      // --- the disco ball, now and then
      const isParty = isDisco && (part === "finale" || part === "gone");
      discoIn += ((isParty ? 1 : 0) - discoIn) * Math.min(1, dt * 3.2);
      disco.root.visible = discoIn > 0.01;
      disco.root.position.set(
        span < 5 ? 1.25 : 1.95,
        5.6 - discoIn * 3.25,
        -0.9
      );
      disco.globe.rotation.y = t * (world.isReduced ? 0.15 : 0.9);
      spots.forEach((spot, i) => {
        const a =
          (i / spots.length) * 6.28 + t * (world.isReduced ? 0.05 : 0.5);
        const r = 1 + (i % 3) * 0.75;
        spot.position.set(
          Math.cos(a) * r * 1.2,
          STAGE_Y + 0.06 + (i % 3) * 0.02,
          -0.6 + Math.sin(a) * r * 0.45
        );
        spot.rotation.x = -Math.PI / 2;
        spot.material.opacity =
          Math.hypot(spot.position.x / 1.7, (spot.position.z + 0.6) / 1) < 1
            ? discoIn * 0.75
            : 0;
      });

      const a = actor;
      if (!a || a.isCaught) return;
      const p = a.holder.position;
      a.want.walk = 0;

      if (part === "enter") {
        // Hop, hop, hop up on the stage: spiders like him are jumpers.
        const long = 1.9;
        const k = Math.min(1, clock / long);
        const hops = 3;
        const h = k * hops;
        const n = Math.min(hops - 1, Math.floor(h));
        const f = THREE.MathUtils.smoothstep(h - n, 0.18, 0.95);
        const places = [
          new THREE.Vector3(isFrom * 4.2, 0.05, -0.3),
          new THREE.Vector3(isFrom * 2.9, 0.05, 0.1),
          new THREE.Vector3(isFrom * 1.35, STAGE_Y - 0.05, -0.5),
          HOME,
        ];
        p.lerpVectors(places[n], places[n + 1], f);
        p.y += Math.sin(f * Math.PI) * 0.75;
        const face =
          -isFrom * 1.4 * (1 - THREE.MathUtils.smoothstep(k, 0.75, 1));
        a.holder.rotation.set(-Math.sin(f * Math.PI) * 0.25, face, 0);
        if (k >= 1) show(0.55);
        return;
      }

      if (doing) {
        doing.t += dt / Math.min(0.62, beat() * 0.86);
        if (doing.t >= 1) doing = null;
      }
      const swing = doing ? Math.sin(Math.min(1, doing.t) * Math.PI) : 0;
      const isJump = doing?.move === "jump";
      const lean =
        doing?.move === "left" ? -1 : doing?.move === "right" ? 1 : 0;
      p.copy(HOME);
      p.y += (isJump ? swing * 0.95 : 0) + Math.abs(Math.sin(t * 3.2)) * 0.025;
      p.x += lean * swing * -0.12;
      a.holder.rotation.set(
        isJump ? -swing * 0.2 : 0,
        Math.sin(t * 0.9) * 0.06,
        lean * swing * 0.16 +
          Math.sin(Math.min(1, tilt * 2) * Math.PI * 0.5) * 0.32
      );

      if (part === "show") {
        const long = beat();
        if (clock >= at * long && at < song.length) {
          perform(song[at]);
          at += 1;
        } else if (at >= song.length && clock > at * long + 0.1) {
          part = "turn";
          at = 0;
          still = 0;
          if (!hasSaidTurn || misses > 0) {
            hasSaidTurn = true;
            world.say("Your turn! Tap the stones to do his dance.");
          }
        }
      } else if (part === "turn") {
        still += dt;
        // Forgotten? He's happy to show it again.
        if (still > 9) show(0.2);
      } else if (part === "good" && clock > 1.3) {
        another();
        show(0.35);
      } else if (part === "oops" && clock > 1.7) show(0.2);
      else if (part === "finale") {
        const long = 0.36;
        const wait = isDisco ? 1.1 : 0.7;
        if (at < song.length && clock >= wait + at * long) {
          perform(song[at]);
          sparkles.burst(p.clone().setY(p.y + 0.4), 10, 1.7);
          at += 1;
        } else if (at >= song.length && clock > wait + at * long + 0.35) {
          if (at === song.length) {
            // A last flourish, fan and all.
            perform("fan");
            sparkles.burst(p.clone().setY(p.y + 0.6), 34, 2.4);
            at += 1;
          } else if (clock > wait + at * long + (isDisco ? 1.6 : 0.7)) {
            part = "gone";
            world.catchBug(a);
          }
        }
      }
    },
    late(_dt, t) {
      const a = actor;
      if (!a) return;
      const { legs } = a.model;
      const isPeacock = a.id === "peacockspider";
      const move = doing?.move;
      const swing = doing ? Math.sin(Math.min(1, doing.t) * Math.PI) : 0;
      a.motion.shy =
        move === "fan" && isPeacock ? swing ** 0.6 : a.motion.shy * 0.8;
      const lift = (side: 1 | -1, much: number) => {
        // His long third pair does the waving; a jumping spider's front pair.
        const leg = legs
          .slice(isPeacock ? 4 : 0, isPeacock ? 6 : 2)
          .find((one) => one.side === side);
        if (!leg) return;
        leg.pivot.rotation.z += side * much * (isPeacock ? 1.5 : 0.75);
        leg.pivot.rotation.z += side * Math.sin(t * 22) * 0.12 * much;
        if (!isPeacock) leg.pivot.rotation.x -= much * 1.15;
      };
      // The one nearest the pebble he means, as you look at him.
      if (move === "left") lift(-1, swing);
      if (move === "right") lift(1, swing);
      if (move === "fan" && !isPeacock) {
        lift(1, swing);
        lift(-1, swing);
      }
      if (move === "jump")
        for (const leg of legs) leg.pivot.rotation.z -= leg.side * swing * 0.35;
    },
    down(p) {
      let best = pads[0];
      let least = Infinity;
      for (const pad of pads) {
        const s = world.onScreen(pad.home);
        const d = Math.hypot(s.x - p.x, s.y - p.y);
        if (d < least) {
          least = d;
          best = pad;
        }
      }
      const { width } = world.size();
      if (least > Math.max(62, (0.85 / span) * width)) {
        // A tap on him makes him wave.
        if (part === "turn" && actor) {
          tilt = 0.6;
          world.sound("giggle");
        }
        return;
      }
      if (part === "turn") {
        perform(best.move);
        if (best.move === song[at]) right();
        else wrong();
      } else if (part !== "gone") {
        // Not your turn yet, but a stone is always fun to press.
        best.lit = Math.max(best.lit, 0.55);
        world.sound("tap");
      }
    },
    targets: () =>
      part === "turn"
        ? [...pads]
            .sort(
              (a, b) =>
                Number(a.move !== song[at]) - Number(b.move !== song[at])
            )
            .map((pad, i) => ({
              name: i === 0 ? "pad" : "wrong",
              ...world.onScreen(pad.home),
            }))
        : [],
    win() {
      if (!actor || actor.isCaught) next();
      if (actor) {
        actor.holder.position.copy(HOME);
        part = "gone";
        world.catchBug(actor);
      }
    },
  };
};
