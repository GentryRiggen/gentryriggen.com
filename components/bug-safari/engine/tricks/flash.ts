/**
 * Flashlight Talk: somebody in the dark grass blinks a word, and a big torch
 * answers: a tap is a short blink, holding on is a long one. Every blink
 * hangs in the air as a little light, so the two words can be looked at side
 * by side. Get it right and it comes closer, until it sits on the torch.
 */
import * as THREE from "three";
import type { BugId } from "@/lib/bug-safari/bugs";
import { DRAWN } from "../explore";
import { rock } from "../habitats";
import { ball, matte, paint, shell, type Vec } from "../kit";
import { canFly, frameOf, type Actor, type MakeTrick } from "./base";
import { frog } from "./frog";

const SHORT = 0.32;
const LONG = 1.05;
const REST = 0.5;

/** What each kind says, easier words first: "." short, "-" long. */
const WORDS: Partial<Record<BugId, readonly string[]>> = {
  firefly: ["..", "...", "..-", ".-."],
  glowworm: ["-", "--", ".-", "--."],
  headlightbeetle: ["-.", "-..", "..-", "-.-"],
  railroadworm: ["...", ".-", "-..", ".-.."],
};

const spelled = (word: string) =>
  [...word].map((c) => (c === "." ? "blink" : "looong")).join(", ");

/** A big friendly torch, pointing along +z. */
function torch() {
  const root = new THREE.Group();
  const red = shell("#e8452c", { roughness: 0.3 });
  const cream = shell("#fff1d0", { roughness: 0.35 });
  const dark = matte("#33404f", { roughness: 0.5 });
  const steel = matte("#cfd8df", { metalness: 0.75, roughness: 0.25 });
  const turned = (points: [number, number][], material: THREE.Material) => {
    const mesh = new THREE.Mesh(
      new THREE.LatheGeometry(
        points.map(([r, z]) => new THREE.Vector2(r, z)),
        40
      ),
      material
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
  const inside = matte("#e9eef2", {
    metalness: 0.6,
    roughness: 0.2,
    side: THREE.DoubleSide,
  });
  root.add(
    turned(
      [
        [0, -1.5],
        [0.2, -1.5],
        [0.28, -1.42],
        [0.29, -1.3],
      ],
      dark
    ),
    turned(
      [
        [0.29, -1.3],
        [0.3, -1.25],
        [0.28, -0.2],
        [0.3, 0.05],
        [0.4, 0.2],
        [0.52, 0.42],
      ],
      red
    ),
    turned(
      [
        [0.52, 0.42],
        [0.57, 0.45],
        [0.58, 0.62],
        [0.54, 0.66],
        [0.5, 0.64],
      ],
      cream
    ),
    turned(
      [
        [0.5, 0.63],
        [0.3, 0.35],
        [0, 0.25],
      ],
      inside
    )
  );
  // Three soft rings to hold on to, and the button.
  for (const z of [-1.05, -0.86, -0.67]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.29, 0.035, 10, 40),
      cream
    );
    ring.position.z = z;
    root.add(ring);
  }
  const button = ball([0.12, 0.08, 0.17], [0, 0.3, -0.25], steel);
  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: "#fff6cf",
      emissive: "#ffdf7a",
      emissiveIntensity: 0.15,
      roughness: 0.15,
      transparent: true,
      opacity: 0.9,
    })
  );
  lens.scale.set(0.49, 0.12, 0.49);
  lens.rotation.x = Math.PI / 2;
  lens.position.z = 0.6;
  root.add(button, lens);
  return { root, button, lens: lens.material as THREE.MeshStandardMaterial };
}

/** A round soft light, as a texture for halos and beams. */
const softDot = (rgb: string) =>
  paint(128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    r.addColorStop(0, `rgba(${rgb},0.9)`);
    r.addColorStop(0.28, `rgba(${rgb},0.35)`);
    r.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
  });

const glowing = (map: THREE.Texture) =>
  new THREE.Sprite(
    new THREE.SpriteMaterial({
      map,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    })
  );

/** A word in the air: a round light for short, a long one for long. */
function lightWord(color: string, rgb: string) {
  const root = new THREE.Group();
  const material = () =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      toneMapped: false,
      fog: false,
    });
  const round = new THREE.SphereGeometry(0.13, 20, 14);
  const long = new THREE.CapsuleGeometry(0.13, 0.4, 8, 20);
  long.rotateZ(Math.PI / 2);
  const map = softDot(rgb);
  const beads = Array.from({ length: 6 }, () => {
    const node = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>(
      round,
      material()
    );
    const halo = glowing(map);
    node.add(halo);
    root.add(node);
    return { node, halo, life: 0 };
  });
  let word = "";
  return {
    root,
    set(next: string) {
      for (let i = 0; i < beads.length; i += 1)
        if (i >= word.length || i >= next.length) beads[i].life = 0;
      word = next;
    },
    /** `keep` 0 to 1: how clearly it still hangs there. */
    update(dt: number, keep: number) {
      const wide = (c: string) => (c === "-" ? 0.8 : 0.42);
      const whole = [...word].reduce((sum, c) => sum + wide(c), 0);
      let x = -whole / 2;
      beads.forEach((bead, i) => {
        const c = word[i];
        bead.node.visible = Boolean(c);
        if (!c) return;
        bead.life = Math.min(1, bead.life + dt * 6);
        bead.node.geometry = c === "-" ? long : round;
        bead.node.position.x = x + wide(c) / 2;
        x += wide(c);
        const pop = bead.life + Math.sin(bead.life * Math.PI) * 0.35;
        bead.node.scale.setScalar(Math.max(0.01, pop));
        bead.node.material.opacity = keep;
        bead.halo.material.opacity = keep * 0.55;
        bead.halo.scale.set(c === "-" ? 1.5 : 1, 1, 1);
      });
    },
  };
}

/** A tiny house a long way off, with somebody up late. */
function cottage() {
  const root = new THREE.Group();
  const wall = matte("#4a5c86", { roughness: 1 });
  const roof = matte("#2b3558", { roughness: 1 });
  const window = new THREE.MeshStandardMaterial({
    color: "#5a4a35",
    emissive: "#ffc04a",
    emissiveIntensity: 0.9,
  });
  const box = (w: number, h: number, d: number, at: Vec, m: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(...at);
    return mesh;
  };
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.75, 4), roof);
  top.rotation.y = Math.PI / 4;
  top.position.y = 1.32;
  root.add(
    box(1.4, 1, 1.1, [0, 0.5, 0], wall),
    top,
    box(0.2, 0.5, 0.2, [0.42, 1.45, 0], wall),
    box(0.26, 0.3, 0.05, [-0.32, 0.6, 0.56], window),
    box(0.26, 0.3, 0.05, [0.32, 0.6, 0.56], window)
  );
  return { root, window };
}

type Part = "come" | "show" | "listen" | "think" | "yes" | "no" | "gone";

export const flash: MakeTrick = (world) => {
  const { scene, sparkles } = world;
  const stones = [0, 1, 2, 3].map((i) => {
    const size: Vec = [0.95 + (i % 2) * 0.12, 0.5, 0.75];
    const node = rock(size, "#6f7f92", i + 3, true);
    scene.add(node);
    return { node, size };
  });
  /** How high something stands here: on a stone, or on the ground. */
  const floor = (x: number, z: number) => {
    let y = 0.03;
    for (const { node, size } of stones) {
      const d = Math.hypot(
        (x - node.position.x) / size[0],
        (z - node.position.z) / size[2]
      );
      if (d < 1) y = Math.max(y, Math.sqrt(1 - d * d) * size[1] * 1.02);
    }
    return y;
  };

  // Darker than when we only walk here: this is about lights.
  for (const child of world.habitat.group.children) {
    const light = child as THREE.Light;
    if (light.isLight) light.intensity *= 0.55;
  }

  const lamp = torch();
  lamp.root.scale.setScalar(0.86);
  const HAND = new THREE.Vector3(1.2, 0.85, 2.2);
  scene.add(lamp.root);
  const beamMap = paint(64, (g, w, h) => {
    const c = g.createLinearGradient(0, h, 0, 0);
    c.addColorStop(0, "rgba(255,236,170,0.0)");
    c.addColorStop(1, "rgba(255,236,170,0.55)");
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
  });
  const beamShape = new THREE.CylinderGeometry(0.45, 1.25, 1, 40, 1, true);
  beamShape.rotateX(-Math.PI / 2);
  beamShape.translate(0, 0, 0.5);
  const beam = new THREE.Mesh(
    beamShape,
    new THREE.MeshBasicMaterial({
      map: beamMap,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  scene.add(beam);
  const spot = new THREE.SpotLight("#ffe3a0", 0, 14, 0.42, 0.6, 1.2);
  scene.add(spot, spot.target);
  const lensGlow = glowing(softDot("255,232,160"));
  scene.add(lensGlow);

  const theirs = lightWord("#c9ff6a", "170,255,80");
  const mine = lightWord("#ffe08a", "255,210,90");
  scene.add(theirs.root, mine.root);
  const bugGlow = glowing(softDot("180,255,90"));
  const bugLight = new THREE.PointLight("#b6ff5a", 0, 5, 1.6);
  scene.add(bugGlow, bugLight);

  // Dust and far-off friends, drifting.
  const COUNT = 26;
  const motes = new THREE.Points(
    new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.BufferAttribute(
        new Float32Array(
          Array.from({ length: COUNT * 3 }, (_, i) =>
            i % 3 === 0
              ? (Math.random() - 0.5) * 12
              : i % 3 === 1
                ? 0.4 + Math.random() * 3
                : -5 + Math.random() * 4
          )
        ),
        3
      )
    ),
    new THREE.PointsMaterial({
      size: 0.11,
      map: softDot("210,255,150"),
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  scene.add(motes);

  const house = cottage();
  const windowGlow = glowing(softDot("255,205,110"));
  windowGlow.position.set(0, 0.6, 0.8);
  windowGlow.scale.set(3.4, 2.4, 1);
  house.root.add(windowGlow);
  scene.add(house.root);
  const croaker = frog();
  croaker.root.visible = false;
  scene.add(croaker.root);

  let span = 6.4;
  let actor: Actor | null = null;
  let glow: { material: THREE.MeshStandardMaterial; dim: number }[] = [];
  let fireflyHalo: THREE.Sprite | null = null;
  let part: Part = "come";
  let clock = 0;
  let step = 0;
  let need = 2;
  let word = "..";
  let shown = "";
  let lit = 0;
  let wantLit = 0;
  let from = new THREE.Vector3();
  let to = new THREE.Vector3();
  let idle = 0;
  let keep = 1;
  let misses = 0;
  let said = "";
  let press = -1;
  let hasLongTone = false;
  let torchLit = 0;
  let surpriseIn = 2;
  let hasFrogBeen = Math.random() < 0.5;
  let frogClock = 9;
  let windowWord = "";
  let windowClock = 0;
  let nod = 0;

  const torchTop = () =>
    lamp.root.localToWorld(new THREE.Vector3(0, 0.55, 0.45));

  const setStones = () => {
    const side = Math.random() < 0.5 ? 1 : -1;
    const wide = span / 2;
    const spots = [
      [side * wide * (0.35 + Math.random() * 0.3), -2.9],
      [-side * wide * (0.2 + Math.random() * 0.35), -1.7],
      [-wide * (0.1 + Math.random() * 0.45), -0.35],
      [wide * 0.86, -1.1],
    ];
    stones.forEach(({ node }, i) => {
      node.position.set(spots[i][0], -0.05, spots[i][1]);
      node.rotation.y = Math.random() * 0.8 - 0.4;
    });
  };

  const stop = (i: number) => {
    const { x, z } = stones[Math.min(i, 2)].node.position;
    return new THREE.Vector3(x, floor(x, z), z);
  };

  const go = (goal: THREE.Vector3) => {
    if (!actor) return;
    from = actor.holder.position.clone();
    to = goal;
    part = "come";
    clock = 0;
  };

  const ask = () => {
    const words = WORDS[actor?.id ?? "firefly"] ?? ["."];
    const start = world.hard() > 0.55 ? 1 : 0;
    word = words[Math.min(words.length - 1, start + step)];
    part = "show";
    clock = -0.45;
    shown = "";
    said = "";
    keep = 1;
    theirs.set("");
    mine.set("");
  };

  const next = () => {
    if (actor) world.removeBug(actor);
    setStones();
    const id = world.nextBug();
    const a = world.addBug(id, DRAWN[id] * (id === "firefly" ? 1.55 : 1.35));
    actor = a;
    const own = a.model.root.userData.glow as
      THREE.MeshStandardMaterial[] | undefined;
    glow = (own ?? []).map((material, i) => ({
      material,
      // The railroad worm's red head stays on a little.
      dim: id === "railroadworm" && i === 0 ? 0.45 : 0.05,
    }));
    fireflyHalo = null;
    if (!own)
      a.model.root.traverse((node) => {
        const m = (node as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if ((node as THREE.Sprite).isSprite) fireflyHalo = node as THREE.Sprite;
        else if (m?.emissive && m.emissive.getHex() !== 0)
          glow = [{ material: m, dim: 0.1 }];
      });
    step = 0;
    misses = 0;
    need = world.hard() > 0.3 ? 3 : 2;
    lit = 0;
    const first = stop(3 - need);
    const isLeft = first.x < 0;
    a.holder.position.set(
      first.x + (isLeft ? -3 : 3),
      canFly(a) ? 1.8 : 0,
      first.z - 0.6
    );
    go(first);
  };

  const surprise = () => {
    surpriseIn -= 1;
    if (surpriseIn > 0) return false;
    surpriseIn = 3 + Math.floor(Math.random() * 3);
    hasFrogBeen = !hasFrogBeen;
    if (hasFrogBeen) {
      frogClock = 0;
      croaker.root.position.set(-span * 0.1, 0, 1.45);
      world.sound("croak");
      world.say("Ribbit! The frog thinks you were talking to HIM.");
    } else {
      windowWord = said;
      windowClock = -0.6;
      world.say("Look, the little house! Somebody in there blinked back!");
    }
    return true;
  };

  const judge = () => {
    const isRight =
      said.length === word.length && [...said].every((c, i) => c === word[i]);
    clock = 0;
    if (isRight) {
      part = "yes";
      step += 1;
      misses = 0;
      world.sound("star");
      if (actor)
        sparkles.burst(actor.holder.position.clone().setY(1.1), 14, 1.1);
      if (step >= need) world.say("It says YES! Here it comes!");
      else if (!surprise()) world.say("It understood! It's coming closer.");
    } else {
      part = "no";
      misses += 1;
      nod = 1;
      world.sound("empty");
      const lead =
        said.length === word.length
          ? "So close! It said:"
          : misses % 2
            ? "Hmm? It tilts its head. It said:"
            : "That means something silly in bug! It said:";
      world.say(`${lead} ${spelled(word)}.`);
    }
  };

  const landed = () => {
    if (!actor) return;
    if (step >= need) {
      const a = actor;
      actor = null;
      part = "gone";
      theirs.set("");
      mine.set("");
      a.want.fly = 0;
      a.want.walk = 0;
      world.after(0.35, () => world.catchBug(a));
    } else ask();
  };

  next();

  return {
    next() {
      next();
      world.say(
        Math.random() < 0.5
          ? "Somebody else is out there! Watch for the blinks."
          : "Shh, a new little light! What does this one say?"
      );
    },
    resize() {
      const { width, height } = world.size();
      const isTall = height > width;
      const isNew = isTall !== span < 5;
      span = isTall ? 4 : 6.6;
      HAND.set(isTall ? 0.75 : 1.35, 0.72, 2.2);
      house.root.position.set(isTall ? -2.2 : -4.3, 0.1, -7.5);
      if (isNew) {
        setStones();
        if (actor && part !== "come") {
          actor.holder.position.copy(stop(3 - need + step));
        } else if (actor) to = stop(3 - need + step);
      }
      world.setView(
        frameOf(world, {
          at: [0, 1.05, 0.2],
          w: span,
          h: height < 500 ? 3.4 : 3.9,
          toward: [0, 0.3, 1],
        })
      );
    },
    update(dt, t) {
      clock += dt;
      idle += dt;
      const a = actor;

      // --- the torch
      const isOn = press >= 0;
      if (isOn) {
        press += dt;
        if (press > 0.45 && !hasLongTone) {
          hasLongTone = true;
          world.sound("blinklong");
        }
      }
      torchLit += ((isOn ? 1 : 0) - torchLit) * Math.min(1, dt * 16);
      const aim = a
        ? a.holder.position.clone().setY(a.holder.position.y + 0.25)
        : new THREE.Vector3(0, 0.8, -1);
      lamp.root.position.copy(HAND);
      lamp.root.position.y += Math.sin(t * 1.3) * 0.02;
      const far = aim.distanceTo(HAND);
      const face = new THREE.Object3D();
      face.position.copy(HAND);
      face.lookAt(aim);
      if (part !== "gone" && step < need)
        lamp.root.quaternion.slerp(face.quaternion, Math.min(1, dt * 5));
      lamp.button.position.y = 0.3 - torchLit * 0.05;
      lamp.lens.emissiveIntensity = 0.15 + torchLit * 2.6;
      const mouth = lamp.root.localToWorld(new THREE.Vector3(0, 0, 0.62));
      beam.position.copy(mouth);
      beam.quaternion.copy(lamp.root.quaternion);
      beam.scale.set(1, 1, Math.max(1, far + 0.4));
      beam.material.opacity = torchLit * (world.isReduced ? 0.3 : 0.55);
      spot.position.copy(mouth);
      spot.target.position.copy(aim);
      spot.intensity = torchLit * (world.isReduced ? 14 : 30);
      lensGlow.position.copy(mouth);
      lensGlow.scale.setScalar(1.7);
      lensGlow.material.opacity = torchLit * 0.7;
      const isTall = span < 5;
      mine.root.scale.setScalar(isTall ? 0.6 : 0.72);
      mine.root.position.set(
        HAND.x + (isTall ? 0.35 : 0.8),
        HAND.y + 0.78,
        HAND.z - 0.2
      );
      mine.update(dt, 1);

      // --- its light
      lit += (wantLit - lit) * Math.min(1, dt * 14);
      if (a) {
        const p = a.holder.position;
        bugLight.position.set(p.x, p.y + 0.5, p.z + 0.3);
        bugGlow.position.set(p.x, p.y + 0.25 * a.scale, p.z - 0.05);
      }
      bugGlow.scale.setScalar(2.8);
      bugGlow.material.opacity = a ? lit * 0.75 : 0;
      bugLight.intensity = a ? lit * 12 : 0;

      // --- the rest of the night
      motes.position.x = Math.sin(t * 0.12) * 0.7;
      motes.position.y = Math.sin(t * 0.33) * 0.12;
      if (windowWord) {
        windowClock += dt;
        let at = 0;
        let isLit = windowClock < 0;
        for (const c of windowWord) {
          const long = c === "-" ? LONG : SHORT;
          if (windowClock > at && windowClock < at + long) isLit = true;
          at += long + REST;
        }
        if (windowClock > at) windowWord = "";
        house.window.emissiveIntensity +=
          ((isLit ? 3 : 0.05) - house.window.emissiveIntensity) *
          Math.min(1, dt * 14);
      } else
        house.window.emissiveIntensity +=
          (0.9 - house.window.emissiveIntensity) * Math.min(1, dt * 4);
      windowGlow.material.opacity =
        Math.min(1, house.window.emissiveIntensity / 3) * 0.9;
      frogClock += dt;
      croaker.root.visible = frogClock < 3.4;
      if (croaker.root.visible) {
        const up = Math.min(1, frogClock * 5, (3.4 - frogClock) * 4);
        croaker.root.position.y = -0.75 + up * 0.8;
        croaker.root.rotation.y = 0.5;
        croaker.face(
          Math.abs(frogClock - 1.7) < 0.1 ? 1 : 0,
          Math.max(0, Math.sin(frogClock * 9)) * (frogClock < 1.4 ? 1 : 0.2)
        );
      }

      if (!a) return;
      theirs.root.position.set(
        a.holder.position.x,
        a.holder.position.y + 1.1,
        a.holder.position.z
      );
      // Harder: what was said fades from the air sooner.
      const isHidden = part === "listen" && world.hard() > 0.35 && misses < 2;
      keep = isHidden ? Math.max(0, keep - dt * 0.9) : 1;
      theirs.update(dt, keep);

      nod = Math.max(0, nod - dt * 0.8);
      wantLit = 0;
      if (part === "come") {
        const isWalker = !canFly(a);
        const long = isWalker ? 1.9 : 1.35;
        const k = THREE.MathUtils.smoothstep(clock / long, 0, 1);
        const p = a.holder.position;
        p.lerpVectors(from, to, k);
        const isLast = step >= need;
        if (isWalker) {
          a.want.walk = k < 1 ? 1 : 0;
          if (!isLast) p.y = Math.max(floor(p.x, p.z), 0.02);
          else p.y += Math.sin(k * Math.PI) * 0.9;
        } else {
          a.want.fly = k < 0.94 ? 1 : 0;
          p.y += Math.sin(k * Math.PI) * 0.9 + Math.sin(t * 7) * 0.05;
          p.x += Math.sin(k * Math.PI * 3) * 0.25 * (1 - k);
        }
        const turn = Math.atan2(to.x - from.x, to.z - from.z);
        a.holder.rotation.y =
          turn + (restTurn(to) - turn) * THREE.MathUtils.smoothstep(k, 0.8, 1);
        wantLit = 0.12;
        if (clock > long + 0.1) landed();
      } else if (part === "show") {
        let at = 0;
        let i = 0;
        for (const c of word) {
          const long = c === "-" ? LONG : SHORT;
          if (clock >= at && clock < at + long) wantLit = 1;
          if (clock >= at && i >= shown.length) {
            shown += c;
            theirs.set(shown);
            world.sound(c === "-" ? "blinklong" : "blink");
          }
          at += long + REST;
          i += 1;
        }
        if (clock > at) {
          part = "listen";
          idle = 0;
          if (step === 0 && misses === 0 && world.hard() < 0.3)
            world.say(
              word.includes("-")
                ? "Your turn! Tap for a blink, hold for a looong one."
                : "Your turn! Tap to blink back."
            );
        }
      } else if (part === "listen") {
        if (press < 0 && said) {
          const enough = said.length >= word.length ? 0.6 : 1.8;
          if (idle > enough) judge();
        } else if (press < 0 && idle > 5) ask();
      } else if (part === "yes" && clock > 0.9) {
        theirs.set("");
        mine.set("");
        go(step >= need ? torchTop() : stop(3 - need + step));
      } else if (part === "no" && clock > 1.9) ask();
      if (part !== "come") {
        const p = a.holder.position;
        a.want.walk = 0;
        a.want.fly = 0;
        const hop = part === "yes" ? Math.abs(Math.sin(clock * 9)) * 0.16 : 0;
        p.y = floor(p.x, p.z) + hop;
        a.holder.rotation.set(
          0,
          restTurn(p) + Math.sin(t * 0.9) * 0.12,
          Math.sin(nod * Math.PI) * 0.35
        );
      }
    },
    late() {
      for (const { material, dim } of glow)
        material.emissiveIntensity = dim + lit * (fireflyHalo ? 3.4 : 1.25);
      if (fireflyHalo) {
        fireflyHalo.material.opacity = 0.05 + lit * 0.9;
        fireflyHalo.scale.setScalar(0.7 + lit * 1.2);
      }
    },
    down() {
      if (press >= 0) return;
      press = 0;
      hasLongTone = false;
      world.sound("blink");
      if (part === "show") {
        // Answering early is fine: the whole word is shown at once.
        part = "listen";
        shown = word;
        theirs.set(word);
      }
    },
    up() {
      if (press < 0) return;
      const long = press;
      press = -1;
      idle = 0;
      if (part !== "listen" || said.length >= 6) return;
      // Nearly long counts as long where a long one is wanted, and so on.
      const wanted = word[said.length];
      const isLong = long > (wanted === "-" ? 0.38 : 0.7);
      said += isLong ? "-" : ".";
      mine.set(said);
    },
    targets: () => [
      {
        name: part === "listen" ? "torch" : "wait",
        ...world.onScreen(HAND.clone()),
      },
    ],
    win() {
      if (!actor) next();
      const a = actor;
      actor = null;
      part = "gone";
      if (a) world.catchBug(a);
    },
  };

  /** At rest it looks our way, a little to the side. */
  function restTurn(p: THREE.Vector3) {
    const turn = actor?.id === "railroadworm" ? 0.8 : 1.25;
    return p.x > 0 ? -turn : turn;
  }
};
