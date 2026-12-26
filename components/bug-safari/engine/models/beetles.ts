/** The beetles: ladybug, stag, diving, firefly, Hercules, giraffe weevil. */
import * as THREE from "three";
import {
  assemble,
  ball,
  both,
  curl,
  fuse,
  eyes,
  legPairs,
  limb,
  matte,
  paint,
  painted,
  rng,
  shell,
  veined,
  wingCovers,
  wingPair,
  type BugModel,
  type LegSpec,
  type Painter,
  type Vec,
} from "../kit";

/** The soft wings folded away under a beetle's covers. */
function hindWings(y: number, z: number, scale: number) {
  return wingPair({
    hinge: [0.06 * scale, y, z],
    outline: (s) => {
      s.moveTo(0, 0);
      s.bezierCurveTo(0.3, 0.16, 0.75, 0.14, 0.85, -0.02);
      s.bezierCurveTo(0.86, -0.24, 0.4, -0.34, 0, -0.14);
    },
    painter: veined("rgba(230,205,160,0.5)", "rgba(90,60,30,0.7)"),
    material: { roughness: 0.3 },
    rest: 0.02,
    fold: 1.45,
    mid: 0.3,
    flap: 0.6,
    speed: 14,
    textureSize: 256,
  }).map((wing) => {
    wing.pivot.scale.setScalar(scale);
    return wing;
  });
}

/** Shows soft wings only once the covers are open. */
function tuckAway(wings: { pivot: THREE.Group }[]) {
  return (_t: number, motion: { fly: number }) => {
    for (const wing of wings) wing.pivot.visible = motion.fly > 0.05;
  };
}

function sixLegs(
  y: number,
  x: number,
  zs: readonly [number, number, number],
  reach: number,
  thick: number
): LegSpec[] {
  const lean = [0.16, -0.02, -0.2];
  return zs.map((z, i) => ({
    hip: [x, y, z] as Vec,
    joints: [
      [reach * 0.5, y * 0.35, lean[i] * 0.5] as Vec,
      [reach * 0.85, -y * 0.72, lean[i] * 1.2] as Vec,
      [reach * 1.12, -y + thick * 0.4, lean[i] * 1.7] as Vec,
    ],
    radii: [thick, thick * 1.05, thick * 0.6, thick * 0.35],
  }));
}

const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};

export function ladybug(): BugModel {
  const black = shell("#17130f", { roughness: 0.35 });
  const spots: Painter = (g, w, h) => {
    const red = g.createRadialGradient(
      w * 0.5,
      h * 0.35,
      0,
      w / 2,
      h / 2,
      w * 0.7
    );
    red.addColorStop(0, "#f0321c");
    red.addColorStop(1, "#b80f0c");
    g.fillStyle = red;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f6e7cf";
    dot(g, w * 0.39, h * 0.035, w * 0.055);
    dot(g, w * 0.61, h * 0.035, w * 0.055);
    g.fillStyle = "#120c0a";
    dot(g, w * 0.5, h * 0.09, w * 0.085);
    for (const s of [-1, 1]) {
      dot(g, w * (0.5 + s * 0.27), h * 0.3, w * 0.085);
      dot(g, w * (0.5 + s * 0.17), h * 0.55, w * 0.09);
      dot(g, w * (0.5 + s * 0.31), h * 0.72, w * 0.075);
    }
  };
  const wings = hindWings(0.42, 0.12, 0.95);
  const pronotum = painted(
    [0.27, 0.19, 0.15],
    [0, 0.27, 0.36],
    shell("#ffffff", {
      map: paint(256, (g, w, h) => {
        g.fillStyle = "#15100d";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#fbf3e2";
        g.beginPath();
        g.ellipse(w * 0.14, h * 0.32, w * 0.12, h * 0.26, 0.4, 0, 7);
        g.ellipse(w * 0.86, h * 0.32, w * 0.12, h * 0.26, -0.4, 0, 7);
        g.fill();
      }),
    })
  );
  const head = painted(
    [0.16, 0.12, 0.12],
    [0, 0.23, 0.49],
    shell("#ffffff", {
      map: paint(128, (g, w, h) => {
        g.fillStyle = "#15100d";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#fbf3e2";
        dot(g, w * 0.3, h * 0.42, w * 0.07);
        dot(g, w * 0.7, h * 0.42, w * 0.07);
      }),
    })
  );
  return assemble({
    body: [
      ball([0.38, 0.16, 0.4], [0, 0.2, -0.04], black),
      pronotum,
      head,
      eyes(0.042, [0.125, 0.26, 0.54]),
      both((s) =>
        curl(
          [
            [0.07 * s, 0.26, 0.58],
            [0.14 * s, 0.3, 0.67],
            [0.2 * s, 0.28, 0.7],
          ],
          0.012,
          0.022,
          matte("#3a241a")
        )
      ),
    ],
    covers: wingCovers(
      [0.43, 0.42, 0.45],
      [0, 0.19, -0.1],
      shell("#ffffff", { map: paint(512, spots), roughness: 0.3 })
    ),
    wings,
    legs: legPairs(sixLegs(0.18, 0.2, [0.22, 0.0, -0.2], 0.3, 0.032), black),
    anchors: {
      shell: [0.2, 0.55, -0.15],
      head: [0.1, 0.34, 0.45],
      foot: [0.5, 0.05, 0.47],
    },
    tick: tuckAway(wings),
  });
}

export function stagbeetle(): BugModel {
  const brown = shell("#3a1c10", { roughness: 0.38 });
  const dark = shell("#1c0f0b", { roughness: 0.36 });
  const jaw = shell("#6d2413", { roughness: 0.3 });
  const wings = hindWings(0.3, 0.0, 0.8);
  const grain: Painter = (g, w, h) => {
    const base = g.createLinearGradient(0, 0, w, 0);
    base.addColorStop(0, "#4a2011");
    base.addColorStop(0.5, "#7a3820");
    base.addColorStop(1, "#4a2011");
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const rand = rng(3);
    g.fillStyle = "rgba(20,8,4,0.25)";
    for (let i = 0; i < 700; i += 1) g.fillRect(rand() * w, rand() * h, 2, 2);
  };
  const jaws = both((s) => {
    const group = new THREE.Group();
    group.add(
      curl(
        [
          [0.09 * s, 0.2, 0.43],
          [0.21 * s, 0.23, 0.55],
          [0.23 * s, 0.25, 0.7],
          [0.15 * s, 0.26, 0.84],
          [0.06 * s, 0.26, 0.89],
        ],
        0.05,
        0.016,
        jaw
      ),
      curl(
        [
          [0.22 * s, 0.25, 0.66],
          [0.14 * s, 0.25, 0.68],
          [0.1 * s, 0.25, 0.72],
        ],
        0.03,
        0.01,
        jaw
      ),
      curl(
        [
          [0.17 * s, 0.26, 0.81],
          [0.2 * s, 0.26, 0.87],
          [0.19 * s, 0.26, 0.92],
        ],
        0.024,
        0.009,
        jaw
      )
    );
    return group;
  });
  return assemble({
    body: [
      ball([0.22, 0.13, 0.36], [0, 0.17, -0.18], dark),
      painted([0.24, 0.13, 0.13], [0, 0.2, 0.19], brown),
      painted([0.21, 0.11, 0.12], [0, 0.19, 0.36], dark),
      eyes(0.034, [0.19, 0.21, 0.38]),
      jaws,
      both((s) =>
        limb(
          [
            [0.16 * s, 0.2, 0.44],
            [0.3 * s, 0.24, 0.5],
            [0.38 * s, 0.2, 0.6],
            [0.41 * s, 0.19, 0.64],
          ],
          [0.012, 0.012, 0.016, 0.03],
          dark
        )
      ),
    ],
    covers: wingCovers(
      [0.25, 0.23, 0.35],
      [0, 0.16, -0.23],
      shell("#ffffff", { map: paint(512, grain), roughness: 0.34 }),
      0.08
    ),
    wings,
    legs: legPairs(sixLegs(0.17, 0.15, [0.2, -0.02, -0.2], 0.34, 0.03), dark),
    anchors: {
      jaws: [0.18, 0.3, 0.75],
      shell: [0.12, 0.38, -0.2],
      antenna: [0.4, 0.22, 0.62],
    },
    tick: tuckAway(wings),
  });
}

export function divingbeetle(): BugModel {
  const under = shell("#a8641c", { roughness: 0.4 });
  const legMat = shell("#8a4a16", { roughness: 0.45 });
  const wings = hindWings(0.26, 0.05, 0.8);
  const back: Painter = (g, w, h) => {
    g.fillStyle = "#e2a833";
    g.fillRect(0, 0, w, h);
    const green = g.createRadialGradient(
      w / 2,
      h * 0.4,
      0,
      w / 2,
      h / 2,
      w * 0.6
    );
    green.addColorStop(0, "#3d4a1e");
    green.addColorStop(1, "#12190c");
    g.fillStyle = green;
    g.beginPath();
    g.ellipse(w / 2, h * 0.42, w * 0.425, h * 0.56, 0, 0, 7);
    g.fill();
    g.strokeStyle = "rgba(0,0,0,0.35)";
    g.lineWidth = 2;
    for (const s of [-1, 1])
      for (const k of [0.1, 0.2, 0.3]) {
        g.beginPath();
        g.ellipse(
          w / 2,
          h * 0.42,
          w * k,
          h * 0.5,
          0,
          s === 1 ? -1.4 : 1.7,
          s === 1 ? 1.4 : 4.5
        );
        g.stroke();
      }
  };
  const paddle = (s: 1 | -1) => {
    const fringe = new THREE.Group();
    const hair = matte("#c98a3a");
    for (let i = 0; i < 9; i += 1) {
      fringe.add(
        limb(
          [
            [(0.3 + i * 0.026) * s, 0.1, -0.24 - i * 0.03],
            [(0.33 + i * 0.026) * s, 0.09, -0.36 - i * 0.03],
          ],
          [0.006, 0.002],
          hair
        )
      );
    }
    return fuse(fringe);
  };
  const legs = legPairs(
    [
      {
        hip: [0.14, 0.12, 0.22],
        joints: [
          [0.14, 0.02, 0.12],
          [0.22, -0.08, 0.2],
        ],
        radii: [0.026, 0.022, 0.012],
      },
      {
        hip: [0.17, 0.12, 0.08],
        joints: [
          [0.18, 0.02, 0.06],
          [0.3, -0.09, 0.02],
        ],
        radii: [0.026, 0.022, 0.012],
      },
      {
        hip: [0.16, 0.12, -0.08],
        joints: [
          [0.14, -0.01, -0.14],
          [0.28, -0.03, -0.28],
          [0.4, -0.04, -0.44],
        ],
        radii: [0.036, 0.034, 0.024, 0.008],
      },
    ],
    legMat
  );
  legs.slice(4).forEach((leg) => {
    const f = paddle(leg.side);
    f.position.copy(leg.pivot.position).negate();
    leg.pivot.add(f);
  });
  const tuck = tuckAway(wings);
  return assemble({
    body: [
      ball([0.29, 0.13, 0.47], [0, 0.14, -0.02], under),
      painted(
        [0.29, 0.115, 0.14],
        [0, 0.18, 0.28],
        shell("#ffffff", {
          map: paint(256, (g, w, h) => {
            g.fillStyle = "#e2a833";
            g.fillRect(0, 0, w, h);
            g.fillStyle = "#1d2410";
            g.fillRect(w * 0.12, h * 0.24, w * 0.76, h * 0.52);
          }),
        })
      ),
      painted([0.16, 0.09, 0.1], [0, 0.17, 0.42], shell("#20260f")),
      eyes(0.05, [0.125, 0.18, 0.45]),
      both((s) =>
        curl(
          [
            [0.08 * s, 0.17, 0.5],
            [0.2 * s, 0.19, 0.6],
            [0.34 * s, 0.17, 0.62],
          ],
          0.008,
          0.005,
          legMat
        )
      ),
    ],
    covers: wingCovers(
      [0.31, 0.2, 0.42],
      [0, 0.14, -0.1],
      shell("#ffffff", { map: paint(512, back), roughness: 0.22 }),
      0.06
    ),
    wings,
    legs,
    anchors: {
      paddle: [0.48, 0.12, -0.45],
      shell: [0.08, 0.35, -0.15],
      edge: [0.3, 0.2, 0.02],
    },
    tick: (t, motion) => {
      tuck(t, motion);
      // The back legs row together, not in turn.
      for (const leg of legs.slice(4)) {
        leg.pivot.rotation.y =
          Math.sin(t * 9) * 0.55 * leg.side * Math.max(0.12, motion.walk);
      }
    },
  });
}

export function firefly(): BugModel {
  const dark = matte("#2a1c14", { roughness: 0.6 });
  const glow = new THREE.MeshStandardMaterial({
    color: "#f3ffa0",
    emissive: "#c8ff3a",
    emissiveIntensity: 2,
    roughness: 0.5,
  });
  const wings = hindWings(0.24, 0.12, 0.85);
  const tuck = tuckAway(wings);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: paint(128, (g, w, h) => {
        const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        r.addColorStop(0, "rgba(235,255,140,0.95)");
        r.addColorStop(0.3, "rgba(200,255,70,0.4)");
        r.addColorStop(1, "rgba(200,255,70,0)");
        g.fillStyle = r;
        g.fillRect(0, 0, w, h);
      }),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    })
  );
  halo.position.set(0, 0.14, -0.4);
  return assemble({
    body: [
      ball([0.16, 0.09, 0.3], [0, 0.17, -0.04], dark),
      ball([0.145, 0.1, 0.17], [0, 0.155, -0.36], glow),
      halo,
      painted(
        [0.18, 0.08, 0.16],
        [0, 0.215, 0.32],
        matte("#ffffff", {
          roughness: 0.5,
          map: paint(256, (g, w, h) => {
            g.fillStyle = "#e9c583";
            g.fillRect(0, 0, w, h);
            g.fillStyle = "#d8482c";
            g.beginPath();
            g.ellipse(w / 2, h * 0.55, w * 0.27, h * 0.36, 0, 0, 7);
            g.fill();
            g.fillStyle = "#1e130e";
            g.beginPath();
            g.ellipse(w / 2, h * 0.52, w * 0.12, h * 0.36, 0, 0, 7);
            g.fill();
          }),
        })
      ),
      ball([0.09, 0.07, 0.08], [0, 0.16, 0.42], dark, true),
      eyes(0.045, [0.075, 0.165, 0.45]),
      both((s) =>
        curl(
          [
            [0.04 * s, 0.17, 0.48],
            [0.16 * s, 0.23, 0.62],
            [0.28 * s, 0.21, 0.72],
          ],
          0.014,
          0.007,
          dark
        )
      ),
    ],
    covers: wingCovers(
      [0.19, 0.12, 0.33],
      [0, 0.18, -0.1],
      matte("#ffffff", {
        roughness: 0.55,
        map: paint(256, (g, w, h) => {
          g.fillStyle = "#33241b";
          g.fillRect(0, 0, w, h);
          g.strokeStyle = "#e4bb70";
          g.lineWidth = w * 0.045;
          g.beginPath();
          g.ellipse(w / 2, h / 2, w * 0.475, h * 0.49, 0, 0, 7);
          g.stroke();
          g.lineWidth = w * 0.03;
          g.beginPath();
          g.moveTo(w / 2, 0);
          g.lineTo(w / 2, h);
          g.stroke();
        }),
      })
    ),
    wings,
    legs: legPairs(sixLegs(0.14, 0.11, [0.2, 0.04, -0.12], 0.24, 0.02), dark),
    anchors: {
      light: [0.05, 0.2, -0.5],
      shell: [0.1, 0.3, -0.05],
      head: [0.05, 0.28, 0.4],
    },
    tick: (t, motion) => {
      tuck(t, motion);
      // Two soft flashes, then dark: its own little code.
      const beat = t % 3.2;
      const lit =
        Math.exp(-((beat - 0.5) ** 2) / 0.05) +
        Math.exp(-((beat - 1.25) ** 2) / 0.07);
      glow.emissiveIntensity = 0.45 + lit * 3.2;
      halo.material.opacity = 0.12 + lit * 0.88;
      halo.scale.setScalar(0.7 + lit * 1.3);
    },
  });
}

export function hercules(): BugModel {
  const black = shell("#14100d", { roughness: 0.25 });
  const back: Painter = (g, w, h) => {
    const olive = g.createLinearGradient(0, 0, w, h);
    olive.addColorStop(0, "#b7a544");
    olive.addColorStop(0.5, "#a3a24a");
    olive.addColorStop(1, "#8d8a37");
    g.fillStyle = olive;
    g.fillRect(0, 0, w, h);
    const rand = rng(12);
    g.fillStyle = "#1a140c";
    for (let i = 0; i < 26; i += 1) {
      g.beginPath();
      g.ellipse(
        w * (0.1 + rand() * 0.8),
        h * (0.12 + rand() * 0.82),
        w * (0.012 + rand() * 0.032),
        h * (0.01 + rand() * 0.025),
        rand() * 3,
        0,
        7
      );
      g.fill();
    }
    g.fillRect(0, 0, w, h * 0.05);
    g.fillRect(w * 0.485, 0, w * 0.03, h);
  };
  const wings = hindWings(0.32, -0.02, 0.85);
  // Golden hair under the great horn.
  const beard = new THREE.Group();
  const gold = matte("#d08a2c");
  const rand = rng(5);
  for (let i = 0; i < 60; i += 1) {
    const z = 0.24 + rand() * 0.42;
    const y = 0.33 + (z - 0.24) * 0.42;
    beard.add(
      limb(
        [
          [(rand() - 0.5) * 0.05, y, z],
          [(rand() - 0.5) * 0.07, y - 0.05, z + 0.01],
        ],
        [0.004, 0.001],
        gold
      )
    );
  }
  return assemble({
    body: [
      ball([0.22, 0.14, 0.34], [0, 0.2, -0.22], black),
      painted([0.23, 0.18, 0.16], [0, 0.25, 0.12], black),
      ball([0.12, 0.1, 0.12], [0, 0.19, 0.28], black),
      eyes(0.028, [0.105, 0.2, 0.33]),
      curl(
        [
          [0, 0.36, 0.14],
          [0, 0.44, 0.32],
          [0, 0.53, 0.52],
          [0, 0.56, 0.74],
          [0, 0.5, 0.93],
        ],
        0.075,
        0.016,
        black
      ),
      curl(
        [
          [0, 0.24, 0.34],
          [0, 0.25, 0.48],
          [0, 0.31, 0.62],
          [0, 0.41, 0.74],
        ],
        0.045,
        0.014,
        black
      ),
      ball(0.026, [0, 0.31, 0.58], black, true),
      both((s) => ball(0.024, [0.045 * s, 0.5, 0.5], black, true)),
      fuse(beard),
    ],
    covers: wingCovers(
      [0.26, 0.24, 0.35],
      [0, 0.18, -0.27],
      shell("#ffffff", { map: paint(512, back), roughness: 0.3 }),
      0.05
    ),
    wings,
    legs: legPairs(
      sixLegs(0.18, 0.15, [0.16, -0.08, -0.26], 0.34, 0.032),
      black
    ),
    anchors: {
      horn: [0, 0.58, 0.72],
      shell: [0.13, 0.42, -0.28],
      foot: [0.5, 0.05, 0.42],
    },
    tick: tuckAway(wings),
  });
}

export function giraffeweevil(): BugModel {
  const black = shell("#15110f", { roughness: 0.3 });
  const wings = hindWings(0.36, -0.12, 0.6);
  const neck = new THREE.Group();
  neck.position.set(0, 0.34, 0.02);
  neck.add(
    limb(
      [
        [0, 0, 0],
        [0, 0.3, 0.12],
        [0, 0.5, 0.2],
      ],
      [0.06, 0.03, 0.045],
      black
    )
  );
  const top = new THREE.Group();
  top.position.set(0, 0.5, 0.2);
  top.add(
    limb(
      [
        [0, 0, 0],
        [0, 0.02, 0.25],
        [0, -0.05, 0.42],
      ],
      [0.045, 0.026, 0.045],
      black
    ),
    ball([0.05, 0.045, 0.08], [0, -0.06, 0.46], black),
    ball([0.032, 0.025, 0.06], [0, -0.09, 0.54], black),
    eyes(0.02, [0.045, -0.05, 0.48]),
    both((s) =>
      limb(
        [
          [0.02 * s, -0.08, 0.53],
          [0.1 * s, -0.02, 0.58],
          [0.14 * s, -0.05, 0.66],
        ],
        [0.008, 0.008, 0.016],
        black
      )
    )
  );
  neck.add(top);
  const tuck = tuckAway(wings);
  return assemble({
    body: [
      ball([0.16, 0.13, 0.2], [0, 0.27, -0.24], black),
      ball([0.1, 0.1, 0.12], [0, 0.3, -0.02], black),
      neck,
    ],
    covers: wingCovers(
      [0.19, 0.18, 0.21],
      [0, 0.27, -0.25],
      shell("#ffffff", {
        roughness: 0.25,
        map: paint(256, (g, w, h) => {
          g.fillStyle = "#c8161b";
          g.fillRect(0, 0, w, h);
          g.fillStyle = "rgba(90,0,6,0.5)";
          for (let y = 0; y < 13; y += 1)
            for (let x = 0; x < 12; x += 1)
              dot(g, w * (0.05 + x * 0.082), h * (0.04 + y * 0.077), w * 0.011);
          g.fillStyle = "#4a0508";
          g.fillRect(w * 0.49, 0, w * 0.02, h);
        }),
      })
    ),
    wings,
    legs: legPairs(
      sixLegs(0.26, 0.08, [0.02, -0.12, -0.26], 0.3, 0.024),
      black
    ),
    anchors: {
      neck: [0.03, 0.7, 0.14],
      shell: [0.12, 0.42, -0.26],
      head: [0.03, 0.82, 0.68],
    },
    tick: (t, motion) => {
      tuck(t, motion);
      neck.rotation.x = Math.sin(t * 0.9) * 0.1 + motion.shy * 0.5;
      top.rotation.x = Math.sin(t * 0.9 + 1) * 0.22;
      top.rotation.y = Math.sin(t * 0.55) * 0.3;
    },
  });
}
