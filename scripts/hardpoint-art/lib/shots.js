// What each picture is: built, lit, framed and drawn in the page.
import * as THREE from "three";

/** Faction light: the neon, and the rim light that goes with it. */
const LIGHT = {
  brass: ["#ffd400", "#ffb800"],
  rattlers: ["#ff4a0a", "#ff2a00"],
  quiet: ["#1dffb0", "#00e89a"],
  overwatch: ["#2f7bff", "#1257ff"],
  neutral: ["#e8eeff", "#8fa0b8"],
};

/** Puts the camera where `g` fills `fill` of the frame, dead centre. */
function frame(st, g, dir, fill, shift = [0, 0]) {
  g.updateMatrixWorld(true);
  const pts = [];
  g.traverse((k) => {
    if (!k.isMesh || k.userData.isLoose) return;
    const a = k.geometry.attributes.position;
    const step = Math.max(1, Math.floor(a.count / 120));
    for (let i = 0; i < a.count; i += step)
      pts.push(
        new THREE.Vector3()
          .fromBufferAttribute(a, i)
          .applyMatrix4(k.matrixWorld)
      );
  });
  const box = new THREE.Box3().setFromPoints(pts);
  const at = box.getCenter(new THREE.Vector3());
  const d = new THREE.Vector3(...dir).normalize();
  let far = 30;
  const c = st.c;
  for (let n = 0; n < 14; n++) {
    c.position.copy(at).addScaledVector(d, far);
    c.lookAt(at);
    c.updateMatrixWorld(true);
    let x0 = 9,
      x1 = -9,
      y0 = 9,
      y1 = -9;
    for (const p of pts) {
      const q = p.clone().project(c);
      x0 = Math.min(x0, q.x);
      x1 = Math.max(x1, q.x);
      y0 = Math.min(y0, q.y);
      y1 = Math.max(y1, q.y);
    }
    const half = Math.tan((c.fov * Math.PI) / 360) * far;
    const right = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1);
    at.addScaledVector(right, ((x0 + x1) / 2 - shift[0]) * half * c.aspect);
    at.addScaledVector(up, ((y0 + y1) / 2 - shift[1]) * half);
    far *= Math.max((x1 - x0) / 2 / fill, (y1 - y0) / 2 / fill);
  }
  c.position.copy(at).addScaledVector(d, far);
  c.lookAt(at);
  return { at, far };
}

const done = (st) => {
  st.draw();
  st.draw();
  return st.r.domElement.toDataURL("image/png");
};

/** Card light: one hard white key from the front, neon from behind. */
function cardLight(st, rim, at, k = 1) {
  st.spot(
    "#f2f5ff",
    130,
    [at.x - 14, at.y + 13, at.z + 16],
    [at.x, at.y, at.z],
    0.5,
    true
  );
  st.spot(
    rim,
    45 * k,
    [at.x + 12, at.y + 8, at.z - 16],
    [at.x, at.y, at.z],
    0.6
  );
  st.spot(
    rim,
    30 * k,
    [at.x - 16, at.y + 3, at.z - 12],
    [at.x, at.y, at.z],
    0.6
  );
}
const cardEnv = (rim) => [
  ...studio(rim, { front: 1.5, side: 4, rim: 16 }),
  ["#e8eeff", 2.2, 7, 10, -10, 7, 11],
  ["#ffffff", 4, 10, 2, 0, 14, 2],
];

window.SHOTS = {
  unit({ id, faction, look, size }) {
    const [n, r] = LIGHT[faction];
    const neon = look?.neon ?? n;
    const rim = look?.rim ?? look?.neon ?? r;
    const st = makeStage({
      w: size,
      h: size,
      dpr: 2,
      fov: 22,
      cam: [0, 0, 1],
      look: [0, 0, 0],
      bg: 0x020203,
      fog: 0,
      bloom: [0.2, 0.4, 1],
      exposure: 1.35,
    });
    const env = st.makeEnv(cardEnv(rim), 0x1c212b);
    const u = kit.buildUnit(id, { ...look, neon }, env);
    st.s.add(u);
    const { at } = frame(st, u, [-1, 0.34, 0.95], 0.84, [0, -0.02]);
    cardLight(st, rim, at, faction === "neutral" ? 0.18 : 1);
    st.wet([u], 0.62);
    st.smoke(rim, 0.07, at.x + 4, at.y + 1, at.z - 9, 22, 18);

    return done(st);
  },
  order({ id, faction, size, dir = [-1, 0.34, 0.95], fill = 0.86 }) {
    const [neon, rim] = LIGHT[faction];
    const st = makeStage({
      w: size,
      h: size,
      dpr: 2,
      fov: 22,
      cam: [0, 0, 1],
      look: [0, 0, 0],
      bg: 0x020203,
      fog: 0,
      bloom: [0.32, 0.5, 1],
      exposure: 1.35,
    });
    const env = st.makeEnv(cardEnv(rim), 0x1c212b);
    const g = kit.buildOrder(id, st, { neon, rim }, env);
    const { at } = frame(st, g, dir, fill);
    cardLight(st, rim, at);
    st.wet([g], 0.7);
    return done(st);
  },

  /** A commander's bust. The mood is in the tilt of the mask and its light. */
  face({ id, mood }) {
    const M = {
      smug: { rot: [-0.06, 0.3, 0.05], eye: 1, body: 1, rim: 1 },
      angry: {
        rot: [0.2, 0.12, 0],
        eye: 1.7,
        squint: 0.62,
        body: 1.25,
        rim: 1.3,
        y: -0.06,
      },
      rattled: {
        rot: [-0.02, 0.62, -0.14],
        eye: 0.5,
        squint: 1.25,
        body: 0.35,
        rim: 0.7,
      },
      gloat: { rot: [-0.3, 0.22, 0.07], eye: 1.35, body: 1.3, rim: 1.25 },
      defeated: {
        rot: [0.5, 0.16, 0.16],
        eye: 0.07,
        body: 0.03,
        rim: 0.42,
        y: -0.2,
      },
    }[mood];
    const st = makeStage({
      w: 240,
      h: 300,
      dpr: 2,
      fov: 24,
      cam: [0, 0.2, 12.6],
      look: [0, -0.5, 0],
      bg: 0x020203,
      fog: 0,
      bloom: [0.26, 0.42, 1],
      exposure: 1.3,
    });
    const r = kit.WHO[id].rim;
    const k = M.rim;
    const env = st.makeEnv(
      [
        ["#ffffff", 5 * k, 8, 1.1, -3, 13, 7],
        ["#e8eeff", 2.4, 4, 10, -10, 4, 9],
        ["#e8eeff", 0.6, 9, 6, 5, 2, 14],
        ["#ffffff", 3, 0.6, 14, 13, 4, 8],
        [r, 13 * k, 2, 20, -11, 2, -9],
        [r, 13 * k, 2, 20, 11, 2, -9],
        [r, 1.4 * k, 12, 1, 0, -11, 6],
      ],
      0x0c0e14
    );
    const b = kit.buildBust(id, env);
    const { head, m } = b.userData;
    b.rotation.y = id === "vane" ? -0.5 : 0.3;
    const [x, y, z] = M.rot;
    // A cap brim hides the eyes when the head goes down.
    const nod = id === "varga" ? x * 0.2 - 0.04 : x;
    head.rotation.set(nod, (y - 0.3) * (id === "vane" ? -1 : 1), z);
    head.position.y += M.y ?? 0;
    m.hot.color.multiplyScalar(M.eye);
    m.neon.color.multiplyScalar(M.body);
    if (M.squint)
      head.traverse((n) => {
        if (n.isMesh && n.material === m.hot) n.scale.y *= M.squint;
      });
    b.scale.setScalar(
      ["vane", "kessra", "okoro", "rattle", "harrow"].includes(id) ? 0.9 : 1
    );
    st.s.add(b);
    if (mood === "angry") st.spot(r, 26, [0, -5, 7], [0, 0, 0], 0.7);
    st.smoke(r, 0.07 * k, 0, 0.5, -5, 8, 9);
    return done(st);
  },

  /** Your Walker and you, full bleed. */
  title({ faction, isWide, stage }) {
    const [neon, rim] = LIGHT[faction];
    const [w, h] = isWide ? [1024, 768] : [585, 1266];
    const st = makeStage({
      w,
      h,
      dpr: 2,
      fov: isWide ? 23 : 26,
      cam: isWide ? [0, 2.4, 46] : [0, 1.6, 56],
      look: isWide ? [0, 6.6, 0] : [0, 4.2, 0],
      bg: 0x000000,
      fog: 0,
      bloom: [0.26, 0.5, 1],
      exposure: 1.3,
    });
    const a = kit.buildYours(
      neon,
      st.makeEnv(
        [
          ...studio(rim, { front: 1.5, side: 4.5 }),
          ["#e8eeff", 2, 6, 10, -11, 8, 10],
        ],
        0x12151c
      ),
      stage
    );
    a.rotation.y = 0.3;
    a.position.x = isWide ? -1.5 : -0.2;
    const p = kit.buildFigure(
      "you",
      st.makeEnv(studio(rim, { rim: 22, side: 7, front: 2 }), 0x1a1e28),
      { neon, rim }
    );
    p.scale.setScalar(0.44);
    p.position.set(isWide ? 6.4 : 3.7, 0, 5);
    p.rotation.y = -0.5;
    st.s.add(a, p);
    st.wet([a, p], 0.6);
    st.smoke(rim, 0.07, 0, 7, -10, 26, 24);
    st.spot("#f2f5ff", 420, [-12, 24, 26], [0, 7, 0], 0.5, true);
    st.spot(rim, 36, [12, 14, -16], [0, 8, 0], 0.6);
    return done(st);
  },

  /** Where you find it: face down in a field, then with its eye lit. */
  field({ isLit, isWide }) {
    const [neon, rim] = LIGHT.brass;
    const [w, h] = isWide ? [1024, 768] : [585, 1266];
    const st = makeStage({
      w,
      h,
      dpr: 2,
      fov: isWide ? 30 : 34,
      cam: isWide ? [-6, 2.6, 23] : [-5, 2.8, 30],
      look: isWide ? [0.2, 4.4, 0] : [0.6, 5.2, 0],
      bg: 0x010102,
      fog: 0.004,
      bloom: [0.3, 0.5, 1],
      exposure: 1.35,
    });
    const env = st.makeEnv(
      [
        ["#9fb4e8", 3, 30, 5, 0, 22, -14],
        ["#c8d4ff", 1.6, 8, 10, -14, 9, 8],
        [rim, isLit ? 5 : 1.2, 3, 12, 13, 3, 6],
      ],
      0x0b0e16
    );
    const a = kit.buildYours(neon, env, "wreck");
    // Down on its chest, head towards you, one shoulder ploughed under.
    const lie = new THREE.Group();
    if (!isLit) kit.powerDown(a);
    a.rotation.set(Math.PI / 2 - 0.1, 0, 0);
    a.position.set(0, 1.5, -11);
    lie.add(a);
    lie.rotation.set(0, -0.5, 0.2);
    lie.position.set(1.4, 0, 1);
    a.userData.head.rotation.set(-1.15, 0.1, 0.22);
    st.s.add(lie);

    const p = kit.buildFigure("you", env, { neon, rim });
    p.scale.setScalar(0.4);
    p.position.set(isWide ? -5.6 : -3.4, 0, 8);
    p.rotation.y = 2.2;
    st.s.add(p);

    // Grass: thin blades, thickest round the wreck.
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const N = 60000;
    const blade = new THREE.ConeGeometry(0.022, 1, 3);
    blade.translate(0, 0.5, 0);
    const grass = new THREE.InstancedMesh(
      blade,
      new THREE.MeshStandardMaterial({ color: 0x39423c, roughness: 0.8 }),
      N
    );
    const o = new THREE.Object3D();
    for (let i = 0; i < N; i++) {
      const z = 22 - Math.pow(rnd(), 0.8) * 70;
      o.position.set((rnd() - 0.5) * 80, -0.1, z);
      o.rotation.set((rnd() - 0.5) * 0.7, rnd() * 6, (rnd() - 0.3) * 0.7);
      o.scale.set(1, 0.5 + rnd() * rnd() * 1.9, 1);
      o.updateMatrix();
      grass.setMatrixAt(i, o.matrix);
    }
    grass.receiveShadow = true;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(300, 300),
      new THREE.MeshStandardMaterial({ color: 0x07080a, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    st.s.add(grass, ground);

    // The old war, still standing where it stopped.
    (isWide
      ? [
          [5, -62, 0.5, 0.1],
          [58, -92, -0.7, -0.14],
        ]
      : [[6.4, -64, 0.5, 0.1]]
    ).forEach(([x, z, turn, lean]) => {
      const b = kit.buildYours(neon, env, "wreck");
      kit.powerDown(b);
      for (const m of b.userData.mats)
        for (const k of Object.values(m))
          if (k.isMaterial) {
            k.color?.set(0x000000);
            if ("envMapIntensity" in k) k.envMapIntensity = 0;
          }
      b.position.set(x, -1.5, z);
      b.rotation.set(0.06, turn, lean);
      st.s.add(b);
    });
    st.smoke("#6f86d0", 0.3, 4, 10, -135, 230, 84);
    st.smoke("#a9b8ee", 0.34, 4, 2, -134, 210, 26);
    st.smoke("#7f95d8", 0.1, -10, 1, -30, 70, 7);
    st.spot("#b9c8ff", 900, [-16, 34, -20], [0, 0, 0], 0.7, true);
    st.spot("#dfe6ff", 150, [-14, 14, 26], [1, 2, 4], 0.5);
    if (isLit) {
      st.smoke(rim, 0.14, 1, 2.5, 7, 12, 7);
      st.spot(neon, 70, [1.5, 2.6, 5], [-4, 1, 12], 0.8);
    }
    return done(st);
  },

  /** Your Walker's head and shoulders, for the home-screen icon. */
  icon() {
    const [neon, rim] = LIGHT.brass;
    const st = makeStage({
      w: 512,
      h: 512,
      dpr: 2,
      fov: 13.5,
      cam: [0, 9.6, 30],
      look: [0, 10.4, 0],
      bg: 0x050402,
      fog: 0,
      bloom: [0.36, 0.5, 1],
      exposure: 1.5,
    });
    const a = kit.buildYours(
      neon,
      st.makeEnv(
        [
          ...studio(rim, { front: 2, side: 6, rim: 24 }),
          ["#e8eeff", 3, 6, 10, -11, 8, 10],
        ],
        0x161a22
      )
    );
    a.rotation.y = 0.22;
    st.s.add(a);
    st.smoke(rim, 0.16, 0, 11, -10, 22, 20);
    st.spot("#f2f5ff", 560, [-12, 22, 24], [0, 9, 0], 0.5, true);
    st.spot(rim, 30, [12, 16, -14], [0, 10, 0], 0.6);
    return done(st);
  },

  /** One side of the matchup: the Walker, empty or lit. */
  stage({ who, isLit, stage }) {
    const yours = who.startsWith("you-") ? who.slice(4) : null;
    const [neon, rim] = yours
      ? LIGHT[yours]
      : [kit.WHO[who].neon, kit.WHO[who].rim];
    const st = makeStage({
      w: 520,
      h: 560,
      dpr: 2,
      fov: 24,
      cam: [0, 4.8, 40.5],
      look: [0, 6.9, 0],
      bg: 0x000000,
      fog: 0,
      bloom: [0.28, 0.5, 1],
      exposure: 1.3,
    });
    const env = st.makeEnv(
      [
        ...studio(rim, { front: 1.5, side: 4.5 }),
        ["#e8eeff", 2, 6, 10, -11, 8, 10],
      ],
      0x12151c
    );
    const a = yours
      ? kit.buildYours(neon, env, stage)
      : kit.buildRival(who, env);
    a.rotation.y = yours ? 0.36 : -0.36;
    if (!isLit) kit.powerDown(a);
    st.s.add(a);
    st.wet([a], 0.66, 0x000000);
    if (isLit) {
      st.smoke(rim, 0.06, 0, 6.5, -10, 24, 22);
      st.smoke(rim, 0.1, 0, 0.4, -6, 26, 4);
    }
    st.spot("#f2f5ff", isLit ? 360 : 60, [-12, 24, 24], [0, 7, 0], 0.5, true);
    if (isLit) st.spot(rim, 36, [12, 14, -16], [0, 8, 0], 0.6);
    return done(st);
  },

  /** A pilot's ten frames in a row: eight running right, stand, leap. */
  pilot({ who }) {
    const yours = who.startsWith("you-") ? who.slice(4) : null;
    const [neon, rim] = yours
      ? LIGHT[yours]
      : [kit.WHO[who].neon, kit.WHO[who].rim];
    const st = makeStage({
      w: 1000,
      h: 130,
      dpr: 2,
      fov: 1.6,
      cam: [0, 3.6, 344.6],
      look: [0, 3.6, 0],
      fog: 0,
      bloom: null,
      exposure: 1.35,
      alpha: true,
    });
    const env = st.makeEnv(
      [
        ...studio(rim, { rim: 24, side: 8, front: 2.6 }),
        ["#ffffff", 3, 4, 12, 9, 6, 12],
      ],
      0x1a1e28
    );
    const wide = 2 * Math.tan((0.8 * Math.PI) / 180) * 344.6 * (1000 / 130);
    for (let i = 0; i < 10; i++) {
      const p = kit.buildFigure(yours ? "you" : who, env, { neon, rim });
      const x = ((i + 0.5) / 10 - 0.5) * wide;
      p.position.set(x, 0.15, 0);
      if (i < 8) {
        p.userData.pose((i / 8) * Math.PI * 2);
        p.rotation.y = Math.PI / 2 - 0.25;
        p.position.y += Math.abs(Math.sin((i / 8) * Math.PI * 2)) * 0.2;
      } else if (i === 8) {
        p.userData.pose(0, "stand");
        p.rotation.y = 2.3;
      } else {
        p.userData.pose(0, "leap");
        p.rotation.set(0, 2.0, -0.2);
        p.position.y += 0.5;
      }
      st.s.add(p);
    }
    st.r.setClearColor(0, 0);
    st.r.render(st.s, st.c);
    return st.r.domElement.toDataURL("image/png");
  },
};
window.shotsReady = true;
