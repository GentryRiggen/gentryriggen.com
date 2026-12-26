/** The beach's own: a crab that waves, a hopper, and a beetle that races. */
import * as THREE from "three";
import {
  assemble,
  ball,
  both,
  curl,
  EYE_BLACK,
  eyes,
  fuse,
  legPairs,
  limb,
  matte,
  paint,
  painted,
  shell,
  wingCovers,
  wingPair,
  veined,
  type BugModel,
  type Leg,
  type Painter,
  type Vec,
} from "../kit";
import { speckle } from "./walkers";

const V = (x: number, y: number, z: number): Vec => [x, y, z];

/** Pinching fingers at the end of an arm, pointing along +z. */
function pincer(k: number, material: THREE.Material): THREE.Group {
  const hand = new THREE.Group();
  const finger = (side: 1 | -1) =>
    limb(
      [
        V(0.05 * side * k, 0, 0.08 * k),
        V(0.085 * side * k, 0.01, 0.2 * k),
        V(0.02 * side * k, 0, 0.34 * k),
      ],
      [0.045 * k, 0.034 * k, 0.012 * k],
      material
    );
  hand.add(
    ball([0.1 * k, 0.065 * k, 0.13 * k], [0, 0, 0], material),
    finger(1),
    finger(-1)
  );
  return hand;
}

export function fiddlercrab(): BugModel {
  const back = shell("#ffffff", {
    roughness: 0.4,
    clearcoat: 0.6,
    map: paint(256, (g, w, h) => {
      speckle("#6b5a86", "rgba(214,190,235,0.6)", 420, 4)(g, w, h);
      g.fillStyle = "rgba(244,224,196,0.75)";
      g.beginPath();
      g.ellipse(w * 0.5, h * 0.5, w * 0.16, h * 0.2, 0, 0, 7);
      g.fill();
    }),
  });
  const legMat = shell("#ffffff", {
    roughness: 0.5,
    clearcoat: 0.3,
    map: paint(64, speckle("#7a6248", "rgba(230,205,170,0.7)", 120, 6)),
  });
  const orange = shell("#f28a2e", { roughness: 0.38, clearcoat: 0.7 });
  const cream = shell("#fbe9cf", { roughness: 0.42, clearcoat: 0.5 });

  const body = new THREE.Group();
  body.add(
    painted([0.27, 0.12, 0.2], [0, 0.25, 0], back, 0.12),
    ball([0.23, 0.09, 0.17], [0, 0.2, 0.01], cream)
  );
  const stalks = both((s) => {
    const g = new THREE.Group();
    g.add(
      curl(
        [
          V(0.07 * s, 0.31, 0.17),
          V(0.085 * s, 0.42, 0.2),
          V(0.09 * s, 0.52, 0.2),
        ],
        0.014,
        0.012,
        cream
      ),
      ball(
        [0.024, 0.036, 0.024],
        [0.091 * s, 0.545, 0.2],
        new THREE.MeshPhysicalMaterial(EYE_BLACK),
        true
      ),
      ball(
        0.007,
        [0.1 * s, 0.56, 0.219],
        new THREE.MeshBasicMaterial({ color: "#fff" }),
        true
      )
    );
    return g;
  });

  // His giant claw is held across in front, and lifted to wave.
  const giant = new THREE.Group();
  giant.position.set(0.2, 0.22, 0.14);
  const bigParts = new THREE.Group();
  const upper = limb(
    [V(0, 0, 0), V(0.14, 0.02, 0.06), V(0.13, 0, 0.17)],
    [0.045, 0.055, 0.05],
    orange
  );
  const bigHand = pincer(1.55, orange);
  bigHand.position.set(0.02, 0, 0.23);
  bigHand.rotation.y = -1.25;
  bigParts.add(upper, bigHand);
  giant.add(fuse(bigParts));

  const small = new THREE.Group();
  small.position.set(-0.17, 0.2, 0.15);
  const smallParts = new THREE.Group();
  const smallHand = pincer(0.5, cream);
  smallHand.position.set(0.03, -0.05, 0.17);
  smallHand.rotation.y = 0.5;
  smallParts.add(
    limb(
      [V(0, 0, 0), V(-0.05, 0.01, 0.09), V(0.02, -0.04, 0.15)],
      [0.026, 0.026, 0.02],
      cream
    ),
    smallHand
  );
  small.add(fuse(smallParts));

  const legs = legPairs(
    [0.1, 0.02, -0.06, -0.13].map((z, i) => ({
      hip: V(0.2, 0.2, z),
      joints: [
        V(0.15, 0.1, [0.07, 0.02, -0.04, -0.1][i]),
        V(0.27, -0.05, [0.12, 0.03, -0.07, -0.17][i]),
        V(0.32, -0.19, [0.14, 0.03, -0.08, -0.2][i]),
      ],
      radii: [0.034, 0.032, 0.02, 0.005],
    })),
    legMat
  );
  return assemble({
    body: [body, stalks, giant, small],
    legs,
    counted: [
      giant.children[0].children[0] as THREE.Mesh,
      small.children[0].children[0] as THREE.Mesh,
      ...legs.map((leg) => leg.mesh),
    ],
    anchors: {
      claw: [0.06, 0.34, 0.46],
      spoon: [-0.17, 0.2, 0.36],
      eye: [0.09, 0.6, 0.2],
    },
    tick: (t, motion) => {
      // Up, out and round again: "look at me!" It stops while walking.
      const beat = Math.max(0, Math.sin(t * 2.1)) * (1 - motion.walk);
      giant.rotation.set(-0.95 * beat, 0.5 * beat, 0.25 * beat);
      // The little one brings sand to its mouth, over and over.
      small.rotation.x = -0.3 - 0.35 * Math.sin(t * 5.2);
      stalks.scale.y = 1 - 0.35 * motion.shy;
      stalks.position.y = 0.11 * motion.shy;
    },
  });
}

export function sandhopper(): BugModel {
  const plate = shell("#ffffff", {
    roughness: 0.35,
    clearcoat: 0.8,
    map: paint(128, (g, w, h) => {
      speckle("#c9b48c", "rgba(120,92,60,0.5)", 150, 12)(g, w, h);
      g.fillStyle = "rgba(96,72,48,0.5)";
      g.fillRect(0, h * 0.12, w, h * 0.12);
    }),
  });
  const pale = matte("#dccaa4", { roughness: 0.55 });
  // An arched back: plates in a chain, from the head to the tucked-in tail.
  const COUNT = 12;
  const chain = new THREE.Group();
  const links: THREE.Group[] = [];
  let parent: THREE.Object3D = chain;
  for (let i = 0; i < COUNT; i += 1) {
    const link = new THREE.Group();
    const u = i / (COUNT - 1);
    const fat = 0.1 + 0.075 * Math.sin(Math.PI * Math.min(1, 0.22 + u * 0.75));
    link.add(ball([fat * 0.82, fat * 1.25, 0.07], [0, 0, 0], plate));
    if (i === 0) link.position.set(0, 0.24, 0.34);
    else link.position.z = -0.074;
    parent.add(link);
    parent = link;
    links.push(link);
  }
  const head = new THREE.Group();
  head.add(
    ball([0.085, 0.1, 0.075], [0, -0.005, 0.07], plate),
    eyes(0.02, [0.07, 0.035, 0.1]),
    both((s) =>
      curl(
        [
          V(0.035 * s, 0.01, 0.13),
          V(0.09 * s, 0.09, 0.27),
          V(0.16 * s, 0.06, 0.45),
          V(0.2 * s, -0.04, 0.56),
        ],
        0.017,
        0.004,
        matte("#d98d55")
      )
    ),
    both((s) =>
      curl(
        [
          V(0.03 * s, 0.03, 0.12),
          V(0.05 * s, 0.07, 0.19),
          V(0.07 * s, 0.07, 0.24),
        ],
        0.01,
        0.004,
        pale
      )
    )
  );
  links[0].add(head);
  const legs: Leg[] = [];
  for (let i = 0; i < 7; i += 1)
    for (const side of [1, -1] as const) {
      // The front ones reach ahead, the last three are long and lean back.
      const back = i > 3 ? 1 : 0;
      const pivot = new THREE.Group();
      pivot.position.set(0.075 * side, 0.15, 0.32 - i * 0.075);
      const mesh = limb(
        [
          V(0, 0, 0),
          V((0.09 + back * 0.05) * side, back * 0.05, back ? -0.03 * i : 0.05),
          V((0.12 + back * 0.07) * side, -0.145, back ? -0.035 * i : 0.08),
        ],
        [0.02 + back * 0.008, 0.017, 0.006],
        pale
      );
      pivot.add(mesh);
      legs.push({
        pivot,
        side,
        phase: (i * 0.17 + (side === 1 ? 0 : 0.5)) % 1,
        mesh,
      });
    }
  return assemble({
    body: [chain],
    legs,
    anchors: {
      tail: [0, 0.12, -0.42],
      antenna: [0.17, 0.32, 0.8],
      back: [0.04, 0.44, 0],
    },
    tick: (t, motion) => {
      links.forEach((link, i) => {
        if (i === 0) return;
        // Bent most at the tail, which flicks a little.
        const bend = i > 7 ? 0.42 : 0.075;
        link.rotation.x =
          -bend * (1 + 0.5 * motion.shy) -
          (i > 7 ? Math.max(0, Math.sin(t * 2.3)) ** 6 * 0.12 : 0);
      });
    },
  });
}

export function tigerbeetle(): BugModel {
  const bronze = shell("#7a4a2c", {
    metalness: 0.45,
    roughness: 0.3,
    iridescence: 0.7,
  });
  const legMat = shell("#5d6b46", { metalness: 0.4, roughness: 0.35 });
  const ivory = matte("#f8edd2", { roughness: 0.5 });
  const wings = wingPair({
    hinge: [0.05, 0.4, 0.02],
    outline: (s) => {
      s.moveTo(0, 0);
      s.bezierCurveTo(0.25, 0.13, 0.62, 0.12, 0.7, -0.02);
      s.bezierCurveTo(0.7, -0.2, 0.3, -0.28, 0, -0.12);
    },
    painter: veined("rgba(230,205,160,0.5)", "rgba(90,60,30,0.7)"),
    material: { roughness: 0.3 },
    rest: 0.02,
    fold: 1.45,
    mid: 0.3,
    flap: 0.6,
    speed: 14,
    textureSize: 256,
  });
  const back: Painter = (g, w, h) => {
    const c = g.createLinearGradient(0, 0, w, h);
    c.addColorStop(0, "#8d5a34");
    c.addColorStop(0.5, "#6d4a2c");
    c.addColorStop(1, "#54603a");
    g.fillStyle = c;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#fbefd3";
    g.lineCap = "round";
    g.lineWidth = w * 0.05;
    for (const s of [-1, 1]) {
      const x = (k: number) => w * (0.5 + s * k);
      // A comma at the shoulder, a wavy bar, and a crescent at the tip.
      g.beginPath();
      g.moveTo(x(0.42), h * 0.17);
      g.quadraticCurveTo(x(0.44), h * 0.32, x(0.24), h * 0.31);
      g.moveTo(x(0.46), h * 0.5);
      g.bezierCurveTo(x(0.25), h * 0.44, x(0.32), h * 0.62, x(0.12), h * 0.64);
      g.moveTo(x(0.4), h * 0.78);
      g.quadraticCurveTo(x(0.3), h * 0.94, x(0.08), h * 0.95);
      g.stroke();
    }
  };
  const jaws = both((s) =>
    curl(
      [
        V(0.05 * s, 0.35, 0.56),
        V(0.12 * s, 0.34, 0.65),
        V(0.03 * s, 0.33, 0.73),
      ],
      0.022,
      0.006,
      ivory
    )
  );
  const legs = legPairs(
    [0.24, 0.1, -0.02].map((z, i) => ({
      hip: V(0.1, 0.29, z),
      joints: [
        V(0.16, 0.13, [0.1, -0.02, -0.12][i]),
        V(0.31, -0.11, [0.2, -0.03, -0.27][i]),
        V(0.38, -0.285, [0.27, -0.03, -0.38][i]),
      ],
      radii: [0.024, 0.021, 0.013, 0.006],
    })),
    legMat
  );
  return assemble({
    body: [
      ball([0.17, 0.12, 0.33], [0, 0.32, -0.12], bronze),
      painted([0.125, 0.115, 0.13], [0, 0.36, 0.26], bronze),
      painted([0.15, 0.1, 0.11], [0, 0.37, 0.44], bronze),
      eyes([0.055, 0.062, 0.062], [0.135, 0.39, 0.46]),
      ball([0.075, 0.03, 0.05], [0, 0.35, 0.54], ivory, true),
      jaws,
      both((s) =>
        curl(
          [
            V(0.06 * s, 0.4, 0.53),
            V(0.16 * s, 0.47, 0.66),
            V(0.3 * s, 0.45, 0.78),
          ],
          0.01,
          0.005,
          legMat
        )
      ),
    ],
    covers: wingCovers(
      [0.21, 0.18, 0.33],
      [0, 0.3, -0.13],
      shell("#ffffff", {
        map: paint(512, back),
        metalness: 0.35,
        roughness: 0.32,
        iridescence: 0.5,
      })
    ),
    wings,
    legs,
    anchors: {
      legs: [0.36, 0.32, -0.24],
      eye: [0.17, 0.47, 0.48],
      shell: [0.08, 0.5, -0.18],
    },
    tick: (_t, motion) => {
      for (const wing of wings) wing.pivot.visible = motion.fly > 0.05;
    },
  });
}
