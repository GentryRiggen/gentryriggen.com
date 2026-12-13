#!/usr/bin/env node
/**
 * Before/after screenshots for Shipwreck's damage effects (hit bursts,
 * holes pouring, air bursting, the plunge spot, wakes, wreckage).
 *
 *   node scripts/shipwreck-damage-shots.mjs <baseURL> <before|after> [only]
 *
 * Needs a running dev server (`npx next dev --webpack`). For each ship it
 * opens `/shipwreck?scene&ship=<id>&quality=high` at iPad landscape
 * 1133x744, computes the whole run (pumped in big chunks, far faster than
 * the frame loop), then for each shot seeks (seconds after one of the run's
 * events), pauses, sets a fixed camera and saves
 * `<OUT>/<NN>-<phase>-<id>.png`: shot k (1-based, in SHOTS order) is
 * NN = 2k-1 before and 2k after, so the pair sits side by side. Each file's
 * caption goes in `<OUT>/captions.txt` (a re-run replaces its line).
 * `only` is a comma list of shot ids. A failed shot is logged and skipped.
 *
 * Views stay level whatever her list or trim: `target` is a ship-frame
 * point (x fwd from midships, y to port, z up from the keel) on the part
 * under its x, or with `sea` the sea surface right over it; `cam` is the
 * camera from the target, metres along her heading, to port, and its
 * height over the sea. With `from` (an `at`/`offset`) the target and
 * heading are taken at that moment and held there (a plunge spot after
 * she has gone). The scene only takes ship-frame views riding her part,
 * so the script finds the part's pose by flying the camera to four probe
 * points and reading where it ends up, then converts.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [baseURL = "http://localhost:3000", phase = "", only = ""] =
  process.argv.slice(2);
if (phase !== "before" && phase !== "after") {
  console.error(
    "usage: node scripts/shipwreck-damage-shots.mjs <baseURL> <before|after> [only]"
  );
  process.exit(1);
}
const OUT = "/Users/griggen/dev/code/personal/shipwreck-shots/damage";
const CAPTIONS = join(OUT, "captions.txt");

// `at`: an event kind (its first, or `index`), "end" (the run's last
// computed second) or a number of seconds; `offset` is added.
const SHOTS = [
  {
    id: "titanic-berg-strike",
    ship: "titanic",
    at: "collision",
    offset: 3,
    view: { target: [100, -14, 10], cam: [-45, -30, 55] },
    caption: "Titanic, 11:40 PM: the iceberg strikes her starboard bow",
  },
  {
    id: "titanic-holes-5min",
    ship: "titanic",
    at: "collision",
    offset: 300,
    view: { target: [90, -14, 0], sea: true, cam: [55, -70, 16] },
    caption: "Titanic, 5 min after the berg: the holes along her starboard bow",
  },
  {
    id: "titanic-bow-under",
    ship: "titanic",
    at: "forecastle-under",
    offset: 15,
    view: { target: [105, 0, 0], sea: true, cam: [45, -85, 30] },
    caption:
      "Titanic, about 2:00 AM: her bow going under (air bursting from the forecastle)",
  },
  {
    id: "titanic-plunge",
    ship: "titanic",
    at: "stern-under",
    offset: 20,
    view: {
      target: [-130, 0, 0],
      sea: true,
      from: { at: "stern-under" },
      cam: [-70, -100, 30],
    },
    caption: "Titanic: 20 s after her stern goes under, the plunge spot",
  },
  {
    id: "titanic-wreckage",
    ship: "titanic",
    at: "end",
    view: {
      target: [-130, 0, 0],
      sea: true,
      from: { at: "stern-under" },
      cam: [-70, -100, 30],
    },
    caption:
      "Titanic: the end of the run (about 1 min after the stern went), wreckage floating",
  },
  {
    id: "lusitania-hit",
    ship: "lusitania",
    at: "collision",
    offset: 1.6,
    view: { target: [62, -14, 8], cam: [58, -61, 15] },
    caption: "Lusitania, 2:10 PM: the torpedo hits her starboard side",
  },
  {
    id: "lusitania-wake",
    ship: "lusitania",
    at: "collision",
    offset: 3,
    view: { target: [-125, 0, 0], sea: true, cam: [-110, -130, 55] },
    caption:
      "Lusitania at the hit, from her starboard quarter: her wake while she has way on",
  },
  {
    id: "lusitania-1min",
    ship: "lusitania",
    at: "collision",
    offset: 60,
    view: { target: [60, -14, 0], sea: true, cam: [55, -70, 18] },
    caption:
      "Lusitania, 1 min after the torpedo: the holes at her waterline, still under way",
  },
  {
    id: "lusitania-bow-under",
    ship: "lusitania",
    at: "forecastle-under",
    offset: 5,
    view: { target: [95, 0, 0], sea: true, cam: [45, -85, 30] },
    caption: "Lusitania, about 2:23 PM: her bow going under",
  },
  {
    id: "doria-blow",
    ship: "doria",
    at: "collision",
    offset: 1,
    view: { target: [33, -14, 0], sea: true, cam: [85, -50, 28] },
    caption:
      "Andrea Doria, 11:10 PM: the Stockholm's bow strikes her starboard side",
  },
  {
    id: "doria-holes",
    ship: "doria",
    at: "collision",
    offset: 300,
    view: { target: [33, -14, 0], sea: true, cam: [70, -60, 18] },
    caption: "Andrea Doria, 5 min after the blow: the hole pouring",
  },
  {
    id: "doria-going-under",
    ship: "doria",
    at: "stern-under",
    offset: -40,
    view: { target: [-95, 0, 0], sea: true, cam: [30, 70, 24] },
    caption:
      "Andrea Doria, next morning: her going under, on her starboard side",
  },
  {
    id: "doria-plunge",
    ship: "doria",
    at: "end",
    view: {
      target: [-90, 0, 0],
      sea: true,
      from: { at: "stern-under", offset: -5 },
      cam: [-60, 110, 35],
    },
    caption:
      "Andrea Doria: just after her stern goes under, the spot where she sank",
  },
  {
    id: "britannic-blast",
    ship: "britannic",
    at: "explosion",
    offset: 0.5,
    view: { target: [84, -14, 8], cam: [75, -95, 18] },
    caption: "Britannic, 8:12 AM: the mine goes off under her starboard bow",
  },
];

const pad = (n) => String(n).padStart(2, "0");
const fileFor = (k, id) =>
  `${pad(phase === "before" ? 2 * k - 1 : 2 * k)}-${phase}-${id}.png`;

function writeCaption(file, caption) {
  const prev = existsSync(CAPTIONS)
    ? readFileSync(CAPTIONS, "utf8").split("\n").filter(Boolean)
    : [];
  const lines = prev.filter((l) => !l.startsWith(`${file} — `));
  lines.push(`${file} — ${caption} (${phase})`);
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
const ships = [...new Set(SHOTS.map((s) => s.ship))];
try {
  for (const ship of ships) {
    const mine = SHOTS.map((s, i) => ({ ...s, k: i + 1 })).filter(
      (s) => s.ship === ship && (!pick || pick.includes(s.id))
    );
    if (mine.length === 0) continue;
    const page = await browser.newPage({
      viewport: { width: 1133, height: 744 },
    });
    page.on("pageerror", (e) => errors.push(e.message));
    try {
      await page.goto(`${baseURL}/shipwreck?scene&ship=${ship}&quality=high`, {
        timeout: 300000,
      });
      await page.waitForFunction(
        (s) =>
          window.__shipwreck?.getState?.().ship === s &&
          window.__shipwreck.getState().wreck === s,
        ship,
        { timeout: 300000 }
      );
      await page.evaluate(() => window.__shipwreck.pause());
      const t0 = Date.now();
      for (;;) {
        const done = await page.evaluate(() => {
          window.__shipwreck.pump(2000);
          return window.__shipwreck.getState().done;
        });
        if (done) break;
        if (Date.now() - t0 > 600000) throw new Error("run never finished");
      }
    } catch (e) {
      for (const s of mine) failed.push(`${s.id}: ${e.message}`);
      console.error(`${ship}: ${e.message}`);
      await page.close();
      continue;
    }
    for (const shot of mine) {
      const file = fileFor(shot.k, shot.id);
      try {
        const t = await timeOf(page, shot);
        await seekPaused(page, t);
        const view = await levelView(page, shot.view, t);
        await page.evaluate(
          (v) => window.__shipwreck.flyToView(v.target, v.cam, true),
          view
        );
        const cam = await settledCamera(page);
        if (view.camW && cam) {
          const off = Math.hypot(...sub(cam, view.camW));
          if (off > 2)
            console.warn(`  ${shot.id}: camera ${off.toFixed(1)} m off`);
        }
        await page.waitForTimeout(3000);
        await page.screenshot({ path: join(OUT, file) });
        writeCaption(file, shot.caption);
        console.log(`${file}  t=${t.toFixed(1)}`);
      } catch (e) {
        failed.push(`${shot.id}: ${e.message}`);
        console.error(`FAILED ${shot.id}: ${e.message}`);
      }
    }
    await page.close();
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
