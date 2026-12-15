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

/** The paint a mech wears when its side has picked none. */
const PAINT = {
  brass: { armour: 0xdca008, second: 0x23242a },
  rattlers: { armour: 0xc42808, second: 0x241e20 },
  quiet: { armour: 0x0c8a62, second: 0x17211f },
  overwatch: { armour: 0x3a86ff, second: 0x171d2b },
  neutral: { armour: 0x93a1b8, second: 0x2c333f },
};

/** A wall of coloured light behind a card's mech, brightest at its feet. */
function backdrop(st, at, far, rim, dir) {
  const d = new THREE.Vector3(...dir).normalize();
  const size = Math.tan((st.c.fov * Math.PI) / 360) * far * 2;
  const back = at.clone().addScaledVector(d, -size * 1.4);
  const col = new THREE.Color(rim);
  const put = (c, op, dx, dy, w, h) =>
    st.smoke(c, op, back.x + dx * size, back.y + dy * size, back.z, w, h);
  put(col, 0.3, 0, 0.05, size * 3.4, size * 2.6);
  put(col, 0.85, 0.05, 0.02, size * 1.7, size * 1.5);
  put("#ffffff", 0.26, 0.05, 0.02, size * 0.9, size * 0.8);
  put(col, 0.5, 0, -0.5, size * 3.2, size * 0.34);
}

/** Torn smoke: a soft noise texture on big sprites, denser near the floor. */
function clouds(st, col, n) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  let seed = 31;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 160; i++) {
    const a = rnd() * 7;
    const d = Math.sqrt(rnd()) * 78;
    const [px, py] = [128 + Math.cos(a) * d, 128 + Math.sin(a) * d * 0.7];
    const r = 12 + rnd() * 36;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(255,255,255,${0.05 + rnd() * 0.1})`);
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
  }
  const map = new THREE.CanvasTexture(c);
  for (let i = 0; i < n; i++) {
    const k = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        color: col,
        opacity: 0.05 + rnd() * 0.11,
        rotation: rnd() * 6,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const y = rnd() * rnd() * 16;
    k.position.set((rnd() - 0.5) * 46, y + 1, -17 + rnd() * 14);
    k.scale.set(14 + rnd() * 14, 8 + rnd() * 8, 1);
    st.s.add(k);
  }
}

/** Broken towers on the horizon, black against the light. */
function skyline(st) {
  let seed = 17;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const black = new THREE.MeshBasicMaterial({ color: 0x010102 });
  for (let i = 0; i < 34; i++) {
    const w = 3 + rnd() * 7;
    const x = (i / 33 - 0.5) * 130;
    const h = 11 + rnd() * 9 + Math.abs(x) * 0.12;
    const top = h * (0.55 + rnd() * 0.45);
    const k = new THREE.Mesh(
      kit.plate(
        [
          [-w / 2, 0],
          [w / 2, 0],
          [w / 2, top],
          [w * (rnd() - 0.5) * 0.6, h],
          [-w / 2, h * (0.6 + rnd() * 0.4)],
        ],
        0.4,
        0.01
      ),
      black
    );
    k.position.set(x, 0, -60);
    st.s.add(k);
  }
}

/** The three lanes, drawn in light on the floor. */
function lanes(st, neon) {
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(neon).multiplyScalar(0.9),
    transparent: true,
    opacity: 0.55,
  });
  [-9, -3, 3, 9].forEach((x) => {
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 70), mat);
    k.position.set(x, 0.03, 8);
    st.s.add(k);
  });
}

window.SHOTS = {
  /**
   * A mech on its card, painted in its side's colour with that colour's
   * light pouring in from behind. `isBoard`: the wide one for a slot.
   */
  unit({ id, faction, look, isBoard }) {
    const [n, r] = LIGHT[faction];
    const neon = look?.neon ?? n;
    const rim = look?.rim ?? look?.neon ?? r;
    const [w, h] = isBoard ? [240, 180] : [240, 300];
    const st = makeStage({
      w,
      h,
      dpr: 2,
      fov: 22,
      cam: [0, 0, 1],
      look: [0, 0, 0],
      bg: 0x000000,
      fog: 0,
      bloom: [0.3, 0.5, 1],
      exposure: 1.2,
    });
    const env = st.makeEnv(
      [
        ...cardEnv(rim),
        ["#ffffff", 2.6, 4, 12, -12, 6, 9],
        [rim, 3, 6, 10, 12, 2, 8],
      ],
      0x141820
    );
    const u = kit.buildUnit(
      id,
      { ...PAINT[faction], ...look, neon, isPainted: !look?.gloss },
      env
    );
    st.s.add(u);
    const dir = [-1, 0.3, 0.95];
    const { at, far } = isBoard
      ? frame(st, u, dir, 0.8, [0.04, -0.06])
      : frame(st, u, dir, 0.88, [0, -0.04]);
    cardLight(st, rim, at, faction === "neutral" ? 0.4 : 1.2);
    backdrop(st, at, far, rim, dir);
    st.wet([u], 0.72, 0x030405);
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
    const d = new THREE.Vector3(...dir).normalize();
    backdrop(st, at, st.c.position.distanceTo(at), rim, [d.x, d.y, d.z]);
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

  /**
   * The battlefield behind the cards, one half each: their Walker towering
   * over the back row, or yours from behind, at your feet. Coloured smoke
   * and a lit floor; the middle of the screen is left dark for the cards.
   */
  arena({ who, stage }) {
    const yours = who.startsWith("you-") ? who.slice(4) : null;
    const [neon, rim] = yours
      ? LIGHT[yours]
      : [kit.WHO[who].neon, kit.WHO[who].rim];
    const st = makeStage({
      w: 600,
      h: 600,
      dpr: 2,
      fov: 30,
      cam: yours ? [0, 13.5, 24] : [0, 7.2, 27],
      look: yours ? [0, 9.4, 0] : [0, 6.4, 0],
      bg: 0x000000,
      fog: 0,
      bloom: [0.34, 0.6, 1],
      exposure: 1.45,
    });
    const env = st.makeEnv(
      [
        ...studio(rim, { front: yours ? 0.8 : 1.4, side: 5, rim: 26, low: 4 }),
        [rim, 5, 5, 16, -14, 4, 8],
        [rim, 5, 5, 16, 14, 4, 8],
      ],
      0x161b26
    );
    const a = yours
      ? kit.buildYours(neon, env, stage)
      : kit.buildRival(who, env);
    a.rotation.y = yours ? Math.PI : 0;
    st.s.add(a);
    const col = new THREE.Color(rim);
    if (yours)
      // Its engines, running: the back of a Walker is otherwise a slab.
      [-1, 1].forEach((x) => {
        const add = (geo, mat, z) => {
          const k = new THREE.Mesh(geo, mat);
          k.position.set(x * 0.95, 8.5, z);
          a.add(k);
          return k;
        };
        const lit = (c, g) =>
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(c).multiplyScalar(g),
            toneMapped: false,
          });
        add(new THREE.TorusGeometry(0.46, 0.05, 10, 48), lit(neon, 2.6), -2.75);
        add(new THREE.CircleGeometry(0.2, 40), lit(neon, 1.4), -2.78).rotateY(
          Math.PI
        );
      });
    // Light behind the Walker, falling away to black at the sides.
    const up = yours ? 12.5 : 9.5;
    st.smoke(col, 0.16, 0, 14, -70, 190, 100);
    st.smoke(col, 0.42, 0, up + 4, -69, 92, 74);
    st.smoke(col, 0.5, 0, up + 3, -68, 52, 46);
    st.smoke("#ffffff", 0.12, 0, up + 3, -67, 32, 30);
    st.smoke(col, 0.3, 0, 1, -50, 150, 12);
    clouds(st, col, yours ? 14 : 22);
    skyline(st);
    lanes(st, neon);
    // Drifting embers.
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) {
      const e = st.smoke(
        rnd() < 0.3 ? "#ffffff" : col,
        0.5 + rnd() * 0.5,
        (rnd() - 0.5) * 34,
        rnd() * 17,
        (rnd() - 0.3) * 14,
        0.16,
        0.16
      );
      e.scale.multiplyScalar(0.5 + rnd() * 1.4);
    }
    // Drawn before the smoke, so nothing glows from under the floor.
    st.wet([a], 0.86, 0x010102).userData.floor.renderOrder = -1;
    st.spot("#f2f5ff", yours ? 160 : 260, [-14, 22, 22], [0, 8, 0], 0.5, true);
    st.spot(rim, 260, [15, 14, yours ? 14 : -10], [0, 8, 0], 0.7);
    st.spot(rim, 260, [-15, 14, yours ? 14 : -10], [0, 8, 0], 0.7);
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

  /**
   * A pilot leaving (0.37.0), two frames in a row: strapped into the rocket
   * seat, then hanging under a chute in their light.
   */
  eject({ who }) {
    const yours = who.startsWith("you-") ? who.slice(4) : null;
    const [neon, rim] = yours
      ? LIGHT[yours]
      : [kit.WHO[who].neon, kit.WHO[who].rim];
    const st = makeStage({
      w: 800,
      h: 560,
      dpr: 1,
      fov: 3,
      cam: [0, 10, 420],
      look: [0, 10, 0],
      fog: 0,
      bloom: null,
      exposure: 1.5,
      alpha: true,
    });
    const env = st.makeEnv(
      [
        ...studio(rim, { rim: 24, side: 12, front: 4 }),
        ["#ffffff", 4, 5, 12, 9, 6, 12],
      ],
      0x1a1e28
    );
    const glow = new THREE.MeshBasicMaterial({
      color: neon,
      toneMapped: false,
    });
    const steel = new THREE.MeshPhysicalMaterial({
      color: 0x2a2f38,
      metalness: 0.7,
      roughness: 0.36,
      clearcoat: 0.8,
      envMap: env,
    });
    const add = (parent, geo, mat, x, y, z, rx = 0, rz = 0) => {
      const k = new THREE.Mesh(geo, mat);
      k.position.set(x, y, z);
      k.rotation.set(rx, 0, rz);
      parent.add(k);
      return k;
    };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

    // The seat: twice the hanging pilot's size, it is the close one.
    const seat = new THREE.Group();
    const rider = kit.buildFigure(yours ? "you" : who, env, { neon, rim });
    rider.userData.pose(0, "seat");
    seat.add(rider);
    add(seat, box(1.9, 4.1, 0.35), steel, 0, 5.1, -0.85, -0.06);
    add(seat, box(1.1, 0.9, 0.4), steel, 0, 7.1, -0.95);
    add(seat, box(1.9, 0.4, 2.1), steel, 0, 3.05, 0.25);
    for (const s of [-1, 1]) {
      add(seat, box(0.07, 4.2, 0.1), glow, s * 0.99, 5.1, -0.7, -0.06);
      add(seat, box(0.2, 0.7, 1.7), steel, s * 1.02, 3.35, 0.2);
      add(seat, box(0.06, 0.07, 1.7), glow, s * 1.13, 3.7, 0.2);
      add(
        seat,
        new THREE.CylinderGeometry(0.3, 0.46, 1, 28),
        steel,
        s * 0.55,
        2.4,
        -0.3
      );
      add(
        seat,
        new THREE.TorusGeometry(0.42, 0.06, 10, 32),
        glow,
        s * 0.55,
        1.92,
        -0.3,
        Math.PI / 2
      );
    }
    seat.scale.setScalar(2.3);
    seat.position.set(-8, -1, 0);
    seat.rotation.set(0.05, 0.6, 0);
    st.s.add(seat);

    // The chute: ten gores, light and dark in turn, scalloped at the hem.
    const drop = new THREE.Group();
    const hanger = kit.buildFigure(yours ? "you" : who, env, { neon, rim });
    hanger.userData.pose(0, "hang");
    hanger.position.y = -1;
    hanger.rotation.y = 0.4;
    drop.add(hanger);
    const GORES = 10;
    const bright = new THREE.Color(neon);
    for (let i = 0; i < GORES; i++) {
      const wide = (Math.PI * 2) / GORES;
      const geo = new THREE.SphereGeometry(
        7,
        14,
        18,
        i * wide,
        wide,
        0,
        Math.PI * 0.42
      );
      const at = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let k = 0; k < at.count; k++) {
        const belly = Math.sin(uv.getX(k) * Math.PI);
        const down = 1 - uv.getY(k);
        at.setXYZ(
          k,
          at.getX(k) * (1 + belly * 0.07 * down),
          at.getY(k) * 0.8 + belly * 0.75 * down * down,
          at.getZ(k) * (1 + belly * 0.07 * down)
        );
      }
      geo.computeVertexNormals();
      const isLit = i % 2 === 0;
      add(
        drop,
        geo,
        new THREE.MeshLambertMaterial({
          color: isLit ? bright : 0x101319,
          emissive: isLit ? bright : new THREE.Color(rim),
          emissiveIntensity: isLit ? 0.3 : 0.05,
          toneMapped: false,
          side: THREE.DoubleSide,
        }),
        0,
        12.4,
        0
      );
      // A line from each seam to the shoulders.
      const a = i * wide;
      const r = 7 * Math.sin(Math.PI * 0.42);
      const from = new THREE.Vector3(
        -Math.cos(a) * r,
        12.4 + 7 * Math.cos(Math.PI * 0.42) * 0.8,
        Math.sin(a) * r
      );
      const to = new THREE.Vector3(Math.cos(a) < 0 ? 0.8 : -0.8, 5.6, 0);
      const line = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, from.distanceTo(to), 5),
        new THREE.MeshBasicMaterial({ color: 0xdfe6f2 })
      );
      line.position.copy(from).add(to).multiplyScalar(0.5);
      line.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        from.clone().sub(to).normalize()
      );
      drop.add(line);
    }
    drop.position.set(8, 0.6, 0);
    drop.rotation.x = 0.12;
    st.s.add(drop);
    st.spot("#ffffff", 500, [-10, 30, 40], [0, 10, 0], 0.6);
    st.r.setClearColor(0, 0);
    st.r.render(st.s, st.c);
    return st.r.domElement.toDataURL("image/png");
  },
};
window.shotsReady = true;
