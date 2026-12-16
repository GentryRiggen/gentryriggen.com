// The pictures your Walker is in: the title, the matchup and the
// battlefield (and the commanders' Walkers in the last two). Each returns
// its stage, drawn. Shared by scripts/hardpoint-art and the game.
import * as THREE from "three";
import { plate } from "./mech.js";
import { buildFigure, WHO } from "./people.js";
import { buildRival, buildYours, powerDown } from "./rivals.js";
import { makeStage, studio } from "./studio.js";

/** Faction light: the neon, and the rim light that goes with it. */
export const LIGHT = {
  brass: ["#ffd400", "#ffb800"],
  rattlers: ["#ff4a0a", "#ff2a00"],
  quiet: ["#1dffb0", "#00e89a"],
  overwatch: ["#2f7bff", "#1257ff"],
  neutral: ["#e8eeff", "#8fa0b8"],
};

/** Twice: the first draw uploads, the second is settled. */
const drawn = (st) => {
  st.draw();
  st.draw();
  return st;
};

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
      plate(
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

/** Your Walker and you, full bleed. */
export function drawTitle({
  faction,
  isWide,
  stage,
  trophy = /** @type {string | null} */ (null),
  dpr = 2,
}) {
  const [neon, rim] = LIGHT[faction];
  const [w, h] = isWide ? [1024, 768] : [585, 1266];
  const st = makeStage({
    w,
    h,
    dpr,
    fov: isWide ? 23 : 26,
    cam: isWide ? [0, 2.4, 46] : [0, 1.6, 56],
    look: isWide ? [0, 6.6, 0] : [0, 4.2, 0],
    bg: 0x000000,
    fog: 0,
    bloom: [0.26, 0.5, 1],
    exposure: 1.3,
  });
  const a = buildYours(
    neon,
    st.makeEnv(
      [
        ...studio(rim, { front: 1.5, side: 4.5 }),
        ["#e8eeff", 2, 6, 10, -11, 8, 10],
      ],
      0x12151c
    ),
    stage,
    trophy
  );
  a.rotation.y = 0.3;
  a.position.x = isWide ? -1.5 : -0.2;
  const p = buildFigure(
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
  return drawn(st);
}

/**
 * The battlefield behind the cards, one half each: their Walker towering
 * over the back row, or yours from behind, at your feet. Coloured smoke
 * and a lit floor; the middle of the screen is left dark for the cards.
 */
export function drawArena({
  who,
  stage,
  trophy = /** @type {string | null} */ (null),
  dpr = 2,
}) {
  const yours = who.startsWith("you-") ? who.slice(4) : null;
  const [neon, rim] = yours ? LIGHT[yours] : [WHO[who].neon, WHO[who].rim];
  const st = makeStage({
    w: 600,
    h: 600,
    dpr,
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
  const a = yours ? buildYours(neon, env, stage, trophy) : buildRival(who, env);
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
  return drawn(st);
}

/** One side of the matchup: the Walker, empty or lit. */
export function drawStage({
  who,
  isLit,
  stage,
  trophy = /** @type {string | null} */ (null),
  dpr = 2,
}) {
  const yours = who.startsWith("you-") ? who.slice(4) : null;
  const [neon, rim] = yours ? LIGHT[yours] : [WHO[who].neon, WHO[who].rim];
  const st = makeStage({
    w: 520,
    h: 560,
    dpr,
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
  const a = yours ? buildYours(neon, env, stage, trophy) : buildRival(who, env);
  a.rotation.y = yours ? 0.36 : -0.36;
  if (!isLit) powerDown(a);
  st.s.add(a);
  st.wet([a], 0.66, 0x000000);
  if (isLit) {
    st.smoke(rim, 0.06, 0, 6.5, -10, 24, 22);
    st.smoke(rim, 0.1, 0, 0.4, -6, 26, 4);
  }
  st.spot("#f2f5ff", isLit ? 360 : 60, [-12, 24, 24], [0, 7, 0], 0.5, true);
  if (isLit) st.spot(rim, 36, [12, 14, -16], [0, 8, 0], 0.6);
  return drawn(st);
}
