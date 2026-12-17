// The pictures your Walker is in: the title, the matchup and the
// battlefield (and the commanders' Walkers in the last two). Each returns
// its stage, drawn. Shared by scripts/hardpoint-art and the game.
import { paintOver } from "./paint.js";
import { buildFigure, WHO } from "./people.js";
import { buildRival, buildYours, powerDown } from "./rivals.js";
import { makeStage } from "./studio.js";

/** Each faction's paint. */
export const LIGHT = {
  brass: "#e4ff1a",
  rattlers: "#ff2e9f",
  quiet: "#9b5cff",
  overwatch: "#12e2ff",
  neutral: "#e8eeff",
};

/** Whose colours under the paint each commander wears. */
export const SIDE = {
  brix: "rattlers",
  rattle: "rattlers",
  rook: "brass",
  vane: "brass",
  kessra: "rattlers",
  okoro: "quiet",
  wren: "quiet",
  harrow: "overwatch",
  varga: "overwatch",
  pell: "overwatch",
};

/** Whose side somebody is on, and their paint. */
export function lookOf(who) {
  const yours = who.startsWith("you-") ? who.slice(4) : null;
  return {
    yours,
    faction: yours ?? SIDE[who],
    neon: yours ? LIGHT[yours] : WHO[who].neon,
  };
}

/** Who stands there, and in which paint. `who`: a commander, or you-brass. */
export function buildWho(who, stage, trophy) {
  const { yours, faction, neon } = lookOf(who);
  return {
    isYours: !!yours,
    faction,
    neon,
    walker: yours
      ? buildYours(neon, null, stage, trophy)
      : buildRival(who, null),
  };
}

/** Where the camera stands for each half of the battlefield. */
export const ARENA_SHOT = {
  foe: { fov: 30, cam: [0, 7.6, 29.5], look: [0, 7.1, 0] },
  own: { fov: 30, cam: [0, 13.5, 25.5], look: [0, 9.7, 0] },
};

/** Your Walker and you, full bleed (`isHer`: you fly as her, 0.63.0). */
export function drawTitle({
  faction,
  isWide,
  stage,
  trophy = /** @type {string | null} */ (null),
  style = /** @type {import("./paint.js").PaintStyle} */ ("splat"),
  dpr = 2,
  isHer = false,
}) {
  const neon = LIGHT[faction];
  const [w, h] = isWide ? [1024, 768] : [585, 1266];
  const st = makeStage({
    w,
    h,
    dpr,
    fov: isWide ? 23 : 26,
    cam: isWide ? [0, 2.4, 46] : [0, 1.6, 56],
    look: isWide ? [0, 6.6, 0] : [0, 4.2, 0],
  });
  const a = buildYours(neon, null, stage, trophy);
  a.rotation.y = 0.3;
  a.position.x = isWide ? -1.5 : -0.2;
  const p = buildFigure(isHer ? "her" : "you", null, { neon, rim: neon });
  p.scale.setScalar(0.44);
  p.position.set(isWide ? 6.4 : 3.7, 0, 5);
  p.rotation.y = -0.5;
  p.userData.kind = "figure";
  st.s.add(a, p);
  return paintOver(st, { kind: "title", faction, neon, style, models: [a, p] });
}

/**
 * The battlefield behind the cards, one half each: their Walker towering
 * over the back row, or yours from behind, at your feet.
 */
export function drawArena({
  who,
  stage,
  trophy = /** @type {string | null} */ (null),
  style = /** @type {import("./paint.js").PaintStyle} */ ("splat"),
  dpr = 2,
}) {
  const { isYours, faction, neon, walker } = buildWho(who, stage, trophy);
  const st = makeStage({
    w: 600,
    h: 600,
    dpr,
    ...ARENA_SHOT[isYours ? "own" : "foe"],
  });
  walker.rotation.y = isYours ? Math.PI : 0;
  st.s.add(walker);
  return paintOver(st, {
    kind: "arena",
    faction,
    neon,
    style,
    models: [walker],
  });
}

/**
 * Where the camera stands for one side of the matchup, how far yours turns
 * to the middle (theirs turns as far the other way), and the height its
 * glow was designed at. matchup/wakeStage.ts draws the same shot, live.
 */
export const STAGE_SHOT = {
  w: 520,
  h: 560,
  fov: 24,
  cam: [0, 5, 43.5],
  look: [0, 7.2, 0],
  yaw: 0.36,
  design: 1120,
};

/** One side of the matchup: the Walker, empty or lit. */
export function drawStage({
  who,
  isLit,
  stage,
  trophy = /** @type {string | null} */ (null),
  style = /** @type {import("./paint.js").PaintStyle} */ ("splat"),
  yaw = /** @type {number | null} */ (null),
  dpr = 2,
}) {
  const { isYours, faction, neon, walker } = buildWho(who, stage, trophy);
  const { w, h, fov, cam, look } = STAGE_SHOT;
  const st = makeStage({ w, h, dpr, fov, cam, look });
  walker.rotation.y = yaw ?? (isYours ? STAGE_SHOT.yaw : -STAGE_SHOT.yaw);
  if (!isLit) powerDown(walker);
  st.s.add(walker);
  return paintOver(st, {
    kind: "stage",
    faction,
    neon,
    style,
    models: [walker],
    power: isLit ? 1 : 0.04,
  });
}
