#!/usr/bin/env node
/**
 * Before/after screenshots for Shipwreck's movie polish (1.53): the roll
 * overs' slow motion and card, a crossover's hole foam, the wake standing
 * still while paused, the lifebuoys' rings and a phone held upright
 * keeping both ships in a two-ship shot.
 *
 *   node scripts/shipwreck-polish-shots.mjs <baseURL> <before|after> [only]
 *   node scripts/shipwreck-polish-shots.mjs <baseURL> night [only]
 *
 * `night` (1.55.1) takes `NIGHT_SHOTS` instead: the same fixes under the
 * time button's "storm-night" sky (the Queen Mary's wave, 1.53), saved as
 * `<OUT>-night/NN-<id>.png`. A shot's `time` is set through the hooks'
 * `setTime` once the run is computed; `like: false` plays her own physics
 * in another ship's story (the scene's `&like=0`; for the movie, a save
 * with `likeStory: false` seeded before the page loads).
 *
 * Needs a running dev server built with `NEXT_PUBLIC_E2E=1` (the movie
 * shots use the game's hooks): `NEXT_PUBLIC_E2E=1 npx next dev --webpack`.
 * Kinds of shot:
 * - level: `/shipwreck?scene&ship=<id>[&<query>]`, paused at the moment,
 *   a level view as `shipwreck-damage-shots.mjs` takes them;
 * - pausedPair: a level view, paused, two frames 2 s of wall time apart
 *   and their difference (×4) side by side: what moved while paused;
 * - movie: the game's "Watch the movie" at ×100, seeked `rollLead` s
 *   before her lean first passes 60° (found by seeking along her run),
 *   played for `playMs`, then saved (the chapter card and Slow motion
 *   showing);
 * - cinematic: the scene's cinematic camera at a `viewport` (a phone held
 *   upright), seeked and paused, once it has settled.
 * Shot k is saved as NN = 2k-1 before and 2k after in
 * `<OUT>/<NN>-<phase>-<id>.png`, its caption in `<OUT>/captions.txt`.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const [baseURL = "http://localhost:3000", phase = "", only = ""] =
  process.argv.slice(2);
if (phase !== "before" && phase !== "after" && phase !== "night") {
  console.error(
    "usage: node scripts/shipwreck-polish-shots.mjs <baseURL> <before|after|night> [only]"
  );
  process.exit(1);
}
const NIGHT = phase === "night";
const OUT = `/Users/griggen/dev/code/personal/shipwreck-shots/polish${NIGHT ? "-night" : ""}`;
const CAPTIONS = join(OUT, "captions.txt");
const IPAD = { width: 1133, height: 744 };
const PHONE = { width: 390, height: 844 };

const SHOTS = [
  {
    id: "doria-roll",
    kind: "movie",
    ship: "doria",
    rollLead: -1,
    playMs: 40000,
    caption:
      'Andrea Doria in the movie, played from just before her lean passes 60° (saved as her roll card shows, or after a while): before, ×100 races past her roll; after, slow motion and the "She rolls over!" card',
  },
  {
    id: "elizabeth-roll",
    kind: "movie",
    ship: "elizabeth",
    rollLead: 4,
    playMs: 12000,
    caption:
      'Queen Elizabeth in the movie, played from just before her lean passes 60° (saved as her roll card shows, or after a while): before, ×100 runs her to the end; after, ×10 slow motion and the "She rolls over!" card',
  },
  {
    id: "crossover-holes",
    kind: "level",
    ship: "lusitania",
    query: "wreck=titanic&like=1",
    at: "collision",
    offset: 300,
    view: { target: [78, -12, 0], sea: true, cam: [50, -62, 14] },
    caption:
      "Lusitania in the Titanic's story (Like the Titanic), 5 min after the berg: before, no foam at the holes; after, the sea pouring in",
  },
  {
    id: "wake-paused",
    kind: "pausedPair",
    ship: "lusitania",
    at: "collision",
    offset: 3,
    view: { target: [-125, 0, 0], sea: true, cam: [-110, -130, 55] },
    caption:
      "Lusitania paused just after the torpedo: two frames 2 s apart and their difference ×4 (left to right); before, her wake foam slides on while paused; after, only the sea's ripples move",
  },
  {
    id: "lifebuoys",
    kind: "level",
    ship: "titanic",
    at: "end",
    view: {
      target: [-130, 0, 0],
      sea: true,
      from: { at: "stern-under" },
      cam: [-15.6, -9.3, 1.5],
    },
    caption:
      "Titanic: close on the lifebuoys floating where she went down; before, the lifebuoys are flat orange discs; after, red and white rings",
  },
  {
    id: "phone-doria-blow",
    kind: "cinematic",
    ship: "doria",
    viewport: PHONE,
    at: "collision",
    offset: -6,
    caption:
      "Andrea Doria on a phone held upright (390×844), the movie camera 6 s before the Stockholm strikes: before, the Stockholm (right) is cut off; after, the shot stands back so the Stockholm is whole and the Doria shows as the landscape shot shows her",
  },
  {
    id: "phone-olympic-hawke",
    kind: "cinematic",
    ship: "olympic",
    viewport: PHONE,
    at: "collision",
    offset: -6,
    caption:
      "Olympic on a phone held upright, the movie camera 6 s before HMS Hawke strikes (daylight): the Hawke was already whole before; after, the same framing rule, a little wider",
  },
  {
    id: "phone-empress-blow",
    kind: "cinematic",
    ship: "empress",
    viewport: PHONE,
    at: "collision",
    offset: -6,
    caption:
      "Empress of Ireland on a phone held upright, the movie camera 6 s before the Storstad strikes (fog): this close shot cuts both ships even on a landscape iPad, so after holds just what landscape shows, a little wider: little change (the Doria pair is the fix)",
  },
];

/** 1.55.0's fixes under the storm at night (1.55.1): only her wave has it. */
const NIGHT_SHOTS = [
  {
    id: "mary-wave",
    kind: "cinematic",
    ship: "mary",
    time: "storm-night",
    at: "collision",
    offset: 8,
    caption:
      "Queen Mary at the storm at night, the cinematic camera 8 s after the giant wave, at her furthest lean: the night's look the other shots sit in",
  },
  {
    id: "mary-paused",
    kind: "pausedPair",
    ship: "mary",
    time: "storm-night",
    at: "collision",
    offset: 8,
    view: { target: [-120, 0, 0], sea: true, cam: [-140, -170, 60] },
    caption:
      "Queen Mary paused at her furthest lean, the storm at night: two frames 2 s apart and their difference ×4 (left to right). She has no way in her wave, so no wake; what moves while paused is the sea's own ripples, and the lightning holds (it runs on shown time)",
  },
  {
    id: "fitzgerald-lifebuoys",
    kind: "level",
    ship: "fitzgerald",
    query: "wreck=mary&like=0",
    time: "storm-night",
    at: "end",
    view: {
      target: [-95, 0, 0],
      sea: true,
      from: { at: "stern-under" },
      cam: [-45, -35, 9],
    },
    // The rings sit at the wide view's left: that corner at 3x pixels.
    scale: 3,
    clip: { x: 0, y: 420, width: 300, height: 140 },
    caption:
      "Edmund Fitzgerald in the Queen Mary's wave (her own physics: she sinks of her leaking hatches), the storm at night: close on the lifebuoys where she went down (the next shot's lower left corner, rendered at 3x)",
  },
  {
    id: "fitzgerald-lifebuoys-wide",
    kind: "level",
    ship: "fitzgerald",
    query: "wreck=mary&like=0",
    time: "storm-night",
    at: "end",
    view: {
      target: [-95, 0, 0],
      sea: true,
      from: { at: "stern-under" },
      cam: [-45, -35, 9],
    },
    caption: "The same, from further off: the lifebuoys on the dark storm sea",
  },
  {
    id: "heritage-lean",
    kind: "cinematic",
    ship: "heritage",
    query: "wreck=mary&like=0",
    time: "storm-night",
    at: "collision",
    offset: 7,
    caption:
      "Herald of Free Enterprise in the Queen Mary's wave (her own physics), the storm at night, the cinematic camera at her furthest lean (122° at 7 s, then back): past her beam ends and back is no roll onto her side, so no roll slow motion or card (rollOver, 1.55.0)",
  },
  {
    id: "mary-day",
    kind: "level",
    ship: "mary",
    time: "storm-day",
    at: "collision",
    offset: 8,
    view: { target: [-120, 0, 0], sea: true, cam: [-140, -170, 60] },
    caption: "For comparison: the Queen Mary paused as in 02, the storm by day",
  },
];

const pad = (n) => String(n).padStart(2, "0");
const fileFor = (k, id) =>
  NIGHT
    ? `${pad(k)}-${id}.png`
    : `${pad(phase === "before" ? 2 * k - 1 : 2 * k)}-${phase}-${id}.png`;

/** A shot's sky (`time`), once the run is computed. */
async function setTimeOf(page, shot) {
  if (!shot.time) return;
  await page.evaluate((id) => window.__shipwreck.setTime(id), shot.time);
  await page.waitForTimeout(1500);
}

function writeCaption(file, caption) {
  const prev = existsSync(CAPTIONS)
    ? readFileSync(CAPTIONS, "utf8").split("\n").filter(Boolean)
    : [];
  const lines = prev.filter((l) => !l.startsWith(`${file} — `));
  lines.push(
    NIGHT ? `${file} — ${caption}` : `${file} — ${caption} (${phase})`
  );
  lines.sort();
  writeFileSync(CAPTIONS, lines.join("\n") + "\n");
}

/** Waits `n` animation frames (each one a frame of the scene). */
function frames(page, n) {
  return page.evaluate(
    (n) =>
      new Promise((done) => {
        let k = 0;
        const step = () => (++k >= n ? done() : requestAnimationFrame(step));
        requestAnimationFrame(step);
      }),
    n
  );
}

/** The camera once it holds still (read after a few frames, then again). */
async function settledCamera(page) {
  const read = () =>
    page.evaluate(() => window.__shipwreck.getRenderInfo()?.camera ?? null);
  await frames(page, 3);
  let last = await read();
  for (let i = 0; i < 20; i++) {
    await frames(page, 2);
    const c = await read();
    if (
      c &&
      last &&
      Math.hypot(c[0] - last[0], c[1] - last[1], c[2] - last[2]) < 1e-3
    )
      return c;
    last = c;
  }
  return last;
}

const sub = (a, b) => a.map((v, i) => v - b[i]);

/**
 * Her anchored part's pose: world(p) = T + R p for ship-frame p (the part
 * under ship-frame x `tx`), from four probe flights. A probe the scene
 * moved (under the sea floor, say) bends R, so the probes go out to each
 * side in turn until R comes out a rotation.
 */
async function probePose(page, tx) {
  const S = 60;
  for (const off of [
    [0, 0, 150],
    [0, 150, 0],
    [0, -150, 0],
    [0, 0, -150],
  ]) {
    const B = [tx + off[0], off[1], off[2]];
    const pts = [
      B,
      [B[0] + S, B[1], B[2]],
      [B[0], B[1] + S, B[2]],
      [B[0], B[1], B[2] + S],
    ];
    const w = [];
    for (const p of pts) {
      await page.evaluate(
        ({ tx, p }) => window.__shipwreck.flyToView([tx, 0, 0], p, true),
        { tx, p }
      );
      w.push(await settledCamera(page));
    }
    const cols = [1, 2, 3].map((i) => sub(w[i], w[0]).map((v) => v / S));
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const ok =
      cols.every((c) => Math.abs(Math.hypot(...c) - 1) < 0.02) &&
      Math.abs(dot(cols[0], cols[1])) < 0.03 &&
      Math.abs(dot(cols[0], cols[2])) < 0.03 &&
      Math.abs(dot(cols[1], cols[2])) < 0.03;
    if (!ok) {
      const n = cols.map((c) => Math.hypot(...c).toFixed(3)).join(" ");
      console.warn(`  probe at ${off.join(",")} moved (|cols| ${n}), next`);
      continue;
    }
    // R as rows: R[r][c] = cols[c][r].
    const R = [0, 1, 2].map((r) => [0, 1, 2].map((c) => cols[c][r]));
    const T = sub(
      w[0],
      [0, 1, 2].map((r) => R[r][0] * B[0] + R[r][1] * B[1] + R[r][2] * B[2])
    );
    return { R, T };
  }
  throw new Error("could not find her pose (every probe was moved)");
}

const apply = ({ R, T }, p) =>
  [0, 1, 2].map((r) => T[r] + R[r][0] * p[0] + R[r][1] * p[1] + R[r][2] * p[2]);

function invert3(m) {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    [A / det, -(b * i - c * h) / det, (b * f - c * e) / det],
    [B / det, (a * i - c * g) / det, -(a * f - c * d) / det],
    [C / det, -(a * h - b * g) / det, (a * e - b * d) / det],
  ];
}

const unapply = ({ R, T }, w) => {
  const Ri = invert3(R);
  const d = sub(w, T);
  return [0, 1, 2].map(
    (r) => Ri[r][0] * d[0] + Ri[r][1] * d[1] + Ri[r][2] * d[2]
  );
};

/** Shown seconds for a shot's `at` and `offset` (clamped to the run). */
async function timeOf(page, s) {
  return page.evaluate((s) => {
    const h = window.__shipwreck;
    const st = h.getState();
    if (typeof s.at === "number") return s.at + (s.offset ?? 0);
    if (s.at === "end") return st.computedT + (s.offset ?? 0);
    const e = h
      .getEvents()
      .find(
        (x) => x.kind === s.at && (s.index === undefined || x.index === s.index)
      );
    if (!e) throw new Error(`no ${s.at} event`);
    return Math.min(st.computedT, e.t + (s.offset ?? 0));
  }, s);
}

async function seekPaused(page, t) {
  await page.evaluate((t) => {
    const h = window.__shipwreck;
    h.setXray(false);
    h.flyToPlace(null);
    h.pause();
    h.seek(t);
    h.setCamera("orbit");
  }, t);
  await page.waitForTimeout(1500);
}

/** Her heading on the sea (three.js x, z), from a pose; her first if she is on end. */
function headingOf(pose) {
  const fx = pose.R[0][0];
  const fz = pose.R[2][0];
  const n = Math.hypot(fx, fz);
  return n < 0.4 ? [1, 0] : [fx / n, fz / n];
}

/**
 * A level view (see the top) as the ship-frame view her part takes at
 * shown time `t` (the page is seeked there already).
 */
async function levelView(page, view, t) {
  const tx = view.target[0];
  if (view.from) await seekPaused(page, await timeOf(page, view.from));
  const ref = await probePose(page, tx);
  if (view.from) await seekPaused(page, t);
  const pose = view.from ? await probePose(page, tx) : ref;
  // World is three.js: x along her first heading, y up, z = -port.
  const at = apply(ref, view.target);
  const tgtW = view.sea ? [at[0], 0, at[2]] : at;
  const [hx, hz] = headingOf(ref);
  const [f, p, u] = view.cam;
  // Port is her heading turned 90 degrees to the left: (hz, -hx).
  const camW = [tgtW[0] + f * hx + p * hz, u, tgtW[2] + f * hz - p * hx];
  const cam = unapply(pose, camW);
  let target = unapply(pose, tgtW);
  // Once she has broken the scene rides the camera with the half under the
  // target's x: slide the target along the line of sight until its x is
  // the probed one (same view, and the half the pose was probed on). Whole,
  // never (a target slid far could pass under the sea floor and be lifted).
  const broken = await page.evaluate(
    (t) =>
      window.__shipwreck
        .getEvents()
        .some((e) => e.kind === "breakup" && e.t <= t),
    t
  );
  if (broken && Math.abs(target[0] - tx) > 2) {
    const k = (tx - cam[0]) / (target[0] - cam[0]);
    if (Number.isFinite(k) && k > 0.05) {
      target = cam.map((c, i) => c + k * (target[i] - c));
    } else {
      console.warn("  level view: the target may ride the other part");
    }
  }
  return { target, cam, camW };
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const pick = only ? only.split(",") : null;
const failed = [];
const errors = [];

async function computeAll(page) {
  await page.evaluate(() => window.__shipwreck.pause());
  const t0 = Date.now();
  for (;;) {
    const done = await page.evaluate(() => {
      window.__shipwreck.pump(2000);
      return window.__shipwreck.getState().done;
    });
    if (done) return;
    if (Date.now() - t0 > 600000) throw new Error("run never finished");
  }
}

/** Opens `url` until `ready` holds (a dev server's first compile can fail). */
async function openUntil(page, url, ready, arg) {
  for (let i = 0; ; i += 1) {
    try {
      await page.goto(url, { timeout: 300000 });
      await page.waitForFunction(ready, arg, { timeout: 90000 });
      // No Next dev badge in the pictures.
      await page.addStyleTag({
        content: "nextjs-portal { display: none !important; }",
      });
      return;
    } catch (e) {
      if (i >= 2) throw e;
      console.warn(`  retrying ${url}: ${e.message.split("\n")[0]}`);
    }
  }
}

async function openScene(shot) {
  const page = await browser.newPage({
    viewport: shot.viewport ?? IPAD,
    deviceScaleFactor: shot.scale ?? 1,
  });
  page.on("pageerror", (e) => errors.push(e.message));
  const q = shot.query ? `&${shot.query}` : "";
  await openUntil(
    page,
    `${baseURL}/shipwreck?scene&ship=${shot.ship}${q}&quality=high`,
    (s) => window.__shipwreck?.getState?.().ship === s,
    shot.ship
  );
  await computeAll(page);
  await setTimeOf(page, shot);
  return page;
}

async function openMovie(shot) {
  const page = await browser.newPage({ viewport: shot.viewport ?? IPAD });
  page.on("pageerror", (e) => errors.push(e.message));
  // Her own physics in another ship's story: a save saying so.
  if (shot.like === false)
    await page.addInitScript(() =>
      localStorage.setItem(
        "shipwreck:v1",
        JSON.stringify({ v: 2, likeStory: false })
      )
    );
  await openUntil(
    page,
    `${baseURL}/shipwreck`,
    () => Boolean(window.__shipwreck?.startMovie),
    null
  );
  const wreck = shot.wreck ?? shot.ship;
  // One step at a time: each waits for the game to take it.
  await page.evaluate((s) => window.__shipwreck.setShip(s), shot.ship);
  await page.waitForFunction((s) => window.__shipwreck.ship() === s, shot.ship);
  await page.evaluate((w) => window.__shipwreck.setWreck(w), wreck);
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__shipwreck.startMovie());
  await page.waitForFunction(
    ({ s, w }) =>
      window.__shipwreck?.getState?.().movie === true &&
      window.__shipwreck.getState().ship === s &&
      window.__shipwreck.getState().wreck === w,
    { s: shot.ship, w: wreck },
    { timeout: 300000 }
  );
  await computeAll(page);
  await setTimeOf(page, shot);
  return page;
}

/** Pumps until the run has every event the shot is timed from. */
async function waitForEvents(page, shot) {
  const kinds = [shot.at, shot.view?.from?.at].filter(
    (k) => typeof k === "string" && k !== "end"
  );
  if (kinds.length === 0) return;
  await page.waitForFunction(
    (kinds) => {
      const h = window.__shipwreck;
      h.pump(2000);
      const have = new Set(h.getEvents().map((e) => e.kind));
      return kinds.every((k) => have.has(k));
    },
    kinds,
    { timeout: 120000, polling: 250 }
  );
}

async function take(shot, file) {
  if (shot.kind === "movie") {
    const page = await openMovie(shot);
    try {
      // Her lean first past 60°: 10 s steps along the run.
      const roll = await page.evaluate(() => {
        const h = window.__shipwreck;
        const end = h.getState().computedT;
        const lean = (d) => {
          const a = ((Math.abs(d) % 360) + 360) % 360;
          return a > 180 ? 360 - a : a;
        };
        for (let t = 0; t <= end; t += 10) {
          h.seek(t);
          if (lean(h.getState().listDeg) >= 60) return t;
        }
        return null;
      });
      if (roll === null) throw new Error("she never leans past 60°");
      await page.evaluate(
        (t) => {
          const h = window.__shipwreck;
          h.setSpeed(100);
          h.seek(t);
        },
        roll - 10 - shot.rollLead
      );
      await page.waitForTimeout(1500);
      const from = await page.evaluate(() => window.__shipwreck.getState().t);
      console.log(`  ${shot.id}: past 60° by ${roll} s, from t=${from}`);
      await page.evaluate(() => window.__shipwreck.play());
      // As her roll's card shows (after), or once the time is up (before).
      const card = await page
        .waitForFunction(
          () =>
            /rolls over/i.test(
              document.querySelector('[data-testid="shipwreck-movie-chapter"]')
                ?.textContent ?? ""
            ),
          null,
          { timeout: shot.playMs, polling: 100 }
        )
        .then(() => true)
        .catch(() => false);
      if (card) await page.waitForTimeout(900);
      const st = await page.evaluate(() => window.__shipwreck.getState());
      await page.screenshot({ path: join(OUT, file) });
      return ` [past 60° by ${roll} s; shot at t=${st.t.toFixed(0)} s${st.slowMo ? ", slow motion" : ""}]`;
    } finally {
      await page.close();
    }
  }
  const page = await openScene(shot);
  try {
    await waitForEvents(page, shot);
    const t = await timeOf(page, shot);
    if (shot.kind === "cinematic") {
      await page.evaluate((t) => {
        const h = window.__shipwreck;
        h.setXray(false);
        h.flyToPlace(null);
        h.pause();
        h.seek(t);
        h.setCamera("cinematic");
      }, t);
      await page.waitForTimeout(4000);
      await page.screenshot({ path: join(OUT, file) });
      return "";
    }
    await seekPaused(page, t);
    const view = await levelView(page, shot.view, t);
    await page.evaluate(
      (v) => window.__shipwreck.flyToView(v.target, v.cam, true),
      view
    );
    await settledCamera(page);
    await page.waitForTimeout(3000);
    if (shot.kind === "level") {
      await page.screenshot({
        path: join(OUT, file),
        ...(shot.clip ? { clip: shot.clip } : {}),
      });
      return "";
    }
    // pausedPair: two frames 2 s apart and their difference.
    const a = await page.screenshot();
    await page.waitForTimeout(2000);
    const b = await page.screenshot();
    const ra = await sharp(a).raw().toBuffer({ resolveWithObject: true });
    const rb = await sharp(b).raw().toBuffer();
    const { width, height, channels } = ra.info;
    const d = Buffer.alloc(ra.data.length);
    let sum = 0;
    for (let i = 0; i < d.length; i += 1) {
      if (channels === 4 && i % 4 === 3) {
        d[i] = 255;
        continue;
      }
      const v = Math.abs(ra.data[i] - rb[i]);
      sum += v;
      d[i] = Math.min(255, v * 4);
    }
    const diff = await sharp(d, { raw: { width, height, channels } })
      .png()
      .toBuffer();
    await sharp({
      create: {
        width: width * 3,
        height,
        channels: 3,
        background: { r: 0, g: 0, b: 0 },
      },
    })
      .composite([
        { input: a, left: 0, top: 0 },
        { input: b, left: width, top: 0 },
        { input: diff, left: width * 2, top: 0 },
      ])
      .png()
      .toFile(join(OUT, file));
    const mean = sum / ((d.length / channels) * Math.min(3, channels));
    return ` [mean change ${mean.toFixed(2)}/255]`;
  } finally {
    await page.close();
  }
}

try {
  const list = (NIGHT ? NIGHT_SHOTS : SHOTS)
    .map((s, i) => ({ ...s, k: i + 1 }))
    .filter((s) => !pick || pick.includes(s.id));
  for (const shot of list) {
    const file = fileFor(shot.k, shot.id);
    try {
      const note = await take(shot, file);
      writeCaption(file, shot.caption + note);
      console.log(`${file}${note}`);
    } catch (e) {
      failed.push(`${shot.id}: ${e.message}`);
      console.error(`FAILED ${shot.id}: ${e.message}`);
    }
  }
} finally {
  await browser.close();
}
if (errors.length) {
  console.error("page errors:\n" + [...new Set(errors)].join("\n"));
}
if (failed.length) {
  console.error("failed shots:\n" + failed.join("\n"));
  process.exitCode = 1;
}
