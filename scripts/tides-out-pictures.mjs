/**
 * Every picture of Tide's Out, taken in the game itself: the home-screen
 * icons, the seas and the lost things on its own screens, the shared menu's
 * cover and the home page's card.
 *
 *   npx next dev -p 3491        (in another terminal)
 *   node scripts/tides-out-pictures.mjs [icon|seas|lost|cards|garage|real|shop|wonks|map ...]
 *
 * They are cached for a year: a changed one that already shipped needs a new
 * name (iconVersion in app/tides-out/page.tsx, DIR in
 * components/tides-out/pictures.ts, COVER_VERSION in lib/game-kit/covers.ts).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const BASE = process.env.GAMES_URL ?? "http://localhost:3491";
const ART = "public/tides-out-art/v1";
/** The garage's tiles and the map (DIR2 in components/tides-out/pictures.ts). */
const ART2 = "public/tides-out-art/v2";
/** The wonky cars (DIR3 there). */
const ART3 = "public/tides-out-art/v3";
/** The real cars and their wheels (DIR4 there); names after `real` pick a
 *  few: real supercar alloy. */
const ART4 = "public/tides-out-art/v4";
/** The custom shop's (DIR5). */
const ART5 = "public/tides-out-art/v5";
const ICONS = "public/tides-out-icons";
const which = process.argv.slice(2);
const isOn = (what) => which.length === 0 || which.includes(what);
fs.mkdirSync(ART, { recursive: true });
fs.mkdirSync(ART2, { recursive: true });
fs.mkdirSync(ART3, { recursive: true });
fs.mkdirSync(ART4, { recursive: true });
fs.mkdirSync(ART5, { recursive: true });

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio", "--use-angle=metal"],
});

/** The game's engine at one size, with tools for posing her. */
async function stage(width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", (e) => console.error("page:", e.message));
  await page.goto(`${BASE}/tides-out`);
  await page.waitForSelector('main[data-ready="true"]', { state: "attached" });
  await page.evaluate(() => {
    const e = window.__tidesOut.engine();
    e.stop();
    e.ratio = 1;
    window.pose = (o, look = {}) => {
      const d = e.session.drive;
      Object.assign(d, { vy: 20, isAir: true, air: 0.6, turnV: 0 }, o);
      d.vx = Math.cos(d.yaw) * 40;
      d.vz = Math.sin(d.yaw) * 40;
      e.car.dress("buggy", { ...e.worn, roof: "none", ...look });
      const road = o.isAir === false ? e.view.world.ground : () => 0;
      for (let i = 0; i < 90; i += 1) e.car.update(d, road, 1 / 60);
      e.arrow.visible = false;
    };
    window.take = (eye, at, fov) => {
      e.shot(eye, at, fov);
      return document.querySelector("canvas").toDataURL("image/png");
    };
  });
  const shoot = async (f, arg) =>
    Buffer.from((await page.evaluate(f, arg)).split(",")[1], "base64");
  return { page, shoot };
}

/** Over the whirlpool she goes. */
const leap = ({ eye, over, far, pose, fov, level, t }) => {
  const e = window.__tidesOut.engine();
  e.open("coral", "drive");
  for (let i = 0; i < 20; i += 1) e.tick(1 / 60);
  e.view.whirl = 1;
  e.session.level = level;
  e.t = t;
  e.tracks.mesh.visible = false;
  const way = over.map((x, i) => x - eye[i]);
  const long = Math.hypot(...way);
  const at = way.map((x, i) => eye[i] + (x / long) * far);
  window.pose({ x: at[0], y: at[1] - 2, z: at[2], ...pose });
  return window.take(eye, [at[0], at[1] + 0.4, at[2]], fov);
};
const LEAP = {
  eye: [-30, 96, 48],
  over: [0, 38, 4],
  far: 22,
  pose: { yaw: 1.85, turn: 0.55 },
  fov: 38,
  level: 41,
  t: 3,
};

if (isOn("icon")) {
  const { page, shoot } = await stage(1024, 1024);
  const near = await shoot(leap, LEAP);
  // Android cuts a circle or worse out of this one.
  const back = await shoot(leap, { ...LEAP, far: 27 });
  const file = (from, size, name) =>
    sharp(from)
      .resize(size, size)
      .modulate({ saturation: 1.12, brightness: 1.04 })
      .sharpen({ sigma: 0.6 })
      .png({ compressionLevel: 9, palette: size > 200, quality: 95 })
      .toFile(`${ICONS}/${name}-v1.png`);
  await file(near, 180, "apple-touch-icon");
  await file(near, 192, "icon-192");
  await file(near, 512, "icon-512");
  await file(back, 512, "icon-512-maskable");
  await page.close();
}

if (isOn("seas")) {
  const { page, shoot } = await stage(960, 600);
  for (const sea of ["coral", "wrecks", "smokers", "ice", "trench"]) {
    const png = await shoot((sea) => {
      const e = window.__tidesOut.engine();
      e.open(sea, "drive");
      for (let i = 0; i < 30; i += 1) e.tick(1 / 60);
      for (const p of e.view.posts.values()) {
        p.beam.mesh.visible = false;
        p.sign.visible = false;
      }
      const w = e.session.world;
      const star = {
        coral: "galleonribs",
        wrecks: "linerbow",
        smokers: "squid",
        ice: "frozenship",
        trench: "jellygarden",
      }[sea];
      const m = w.marks.find((o) => o.id === star);
      const out = {
        coral: [62, 0.6, 0.3],
        wrecks: [96, 0.9, 0.16],
        smokers: [62, 0.4, 0.3],
        ice: [80, 0.6, -0.2],
        trench: [66, 0.5, 0.3],
      }[sea];
      const a = Math.atan2(-m.z, -m.x) + out[1];
      const x = m.x + Math.cos(a) * out[0];
      const z = m.z + Math.sin(a) * out[0];
      const y = w.ground(x, z);
      const eye = [x, y + 11, z];
      // Between us and it, up in the air, on the way there.
      const b = a + out[2];
      const cx = m.x + Math.cos(b) * (out[0] - 26);
      const cz = m.z + Math.sin(b) * (out[0] - 26);
      window.pose(
        {
          x: cx,
          y: w.ground(cx, cz) + 7,
          z: cz,
          yaw: a + 0.8 * Math.sign(out[2]) + 0.1,
          vy: 24,
        },
        { roof: "surfboard" }
      );
      e.tracks.mesh.visible = false;
      return window.take(eye, [m.x, m.foot + 13, m.z], 52);
    }, sea);
    await sharp(png)
      .resize(720, 450)
      .webp({ quality: 80 })
      .toFile(`${ART}/sea-${sea}.webp`);
  }
  await page.close();
}

if (isOn("lost")) {
  const src = fs.readFileSync("lib/tides-out/ids.ts", "utf8");
  const ids = src
    .match(/SECRET_IDS = \[([^\]]*)\]/)[1]
    .match(/"(\w+)"/g)
    .map((s) => s.slice(1, -1));
  const sheet = path.join(os.tmpdir(), "tides-out-lost.png");
  execFileSync(process.execPath, [
    "scripts/tides-out-model-shots.mjs",
    sheet,
    ...ids.map((id) => `topper:${id}`),
    ..."--plain --views 1 --cols 5 --size 360".split(" "),
  ]);
  const { width, height } = await sharp(sheet).metadata();
  const w = width / 5;
  const h = height / Math.ceil(ids.length / 5);
  for (const [i, id] of ids.entries())
    await sharp(sheet)
      .extract({
        left: Math.round((i % 5) * w + (w - h) / 2),
        top: Math.round(Math.floor(i / 5) * h),
        width: Math.floor(h),
        height: Math.floor(h),
      })
      .resize(240, 240)
      .webp({ quality: 82 })
      .toFile(`${ART}/lost-${id}.webp`);
}

if (isOn("cards")) {
  const { page, shoot } = await stage(1228, 768);
  const png = await shoot(leap, {
    ...LEAP,
    eye: [-20, 92, 58],
    over: [-4, 36, 6],
    far: 21,
    pose: { yaw: 1.3, turn: 0.55 },
    fov: 42,
  });
  await sharp(png)
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile("public/home/games/tides-out.jpg");
  await sharp(png)
    .resize(960, 600)
    .webp({ quality: 82 })
    .toFile("public/game-covers/v1/tides-out.webp");
  await page.close();
}

/** The words between the brackets of a list of ids in a file of ours. */
const idsOf = (file, list) =>
  fs
    .readFileSync(`lib/tides-out/${file}.ts`, "utf8")
    .match(new RegExp(`${list} = \\[([^\\]]*)\\]`))[1]
    .match(/"(\w+)"/g)
    .map((s) => s.slice(1, -1));

/** The custom shop's tiles: each part on a car it suits, seen from near. */
async function shop(save) {
  const parts = (list) => idsOf("custom", list).filter((id) => id !== "none");
  const put = (name, order) => save(name, order, ART5);
  const plain = { roof: "none", a: "tomato", b: "ink", pattern: "plain" };
  const WHEEL = { eye: [1.6, 0.8, 6.6], at: [3.35, 1.45, 3], fov: 27 };
  for (const id of parts("RIM_IDS"))
    await put(`rim-${id}`, {
      car: "police",
      look: { ...plain, rim: id, tyre: "low", rimColor: "silver" },
      ...WHEEL,
    });
  for (const id of parts("TYRE_IDS"))
    await put(`tyre-${id}`, {
      car: "police",
      look: { ...plain, rim: "five", tyre: id, rimColor: "gravel" },
      ...WHEEL,
      eye: [3.6, 0.8, 5.6],
    });
  const KIT = {
    splitter: { eye: [9, 4, 8], at: [5, 1.2, 0] },
    skirts: { eye: [4, 2.5, 11], at: [0.2, 1.5, 2.4], look: { ride: 1 } },
    diffuser: { eye: [-9, 2, 6], at: [-5, 1.2, 0] },
    arches: { eye: [4, 2.5, 10], at: [3, 2, 2.4], look: { width: 2 } },
    scoop: { eye: [8, 5, 7], at: [2.8, 4.2, 0] },
    blower: { eye: [8, 5, 7], at: [2.8, 4.6, 0] },
    rack: {
      car: "buggy",
      eye: [9, 4, 10],
      at: [-0.8, 5.8, 0],
      look: { a: "forest" },
    },
    hydraulics: {
      eye: [6, 3, 17],
      at: [0, 3.6, 0],
      hop: 1,
      look: { rim: "wire", tyre: "whitewall", a: "grape", b: "vanilla" },
    },
  };
  for (const id of parts("KIT_IDS")) {
    const { look, ...how } = KIT[id];
    await put(`kit-${id}`, {
      car: "police",
      look: { ...plain, kit: [id], rim: "five", tyre: "low", ...look },
      ...how,
    });
  }
  for (const id of parts("EXHAUST_IDS"))
    await put(`exhaust-${id}`, {
      car: "police",
      look: { ...plain, exhaust: id, rim: "five", tyre: "low" },
      flame: 1,
      ...(id === "side"
        ? { eye: [-7, 3, 11], at: [-0.6, 1.8, 2] }
        : id === "stacks"
          ? { eye: [-9, 5, 13], at: [-1.5, 4.6, 0] }
          : { eye: [-10, 3.4, 6], at: [-5.4, 1.9, 0] }),
    });
  for (const id of parts("STRIPE_IDS"))
    await put(`stripe-${id}`, {
      car: "police",
      look: {
        ...plain,
        a: "ocean",
        b: "ocean",
        stripe: id,
        c: "snow",
        rim: "five",
        tyre: "low",
      },
      eye: ["side", "slash"].includes(id) ? [3, 3, 17] : [12, 10, 9],
      at: [0, 3, 0],
    });
  const own = ["metallic", "pearl", "candy", "satin", "carbon", "gold"];
  for (const id of own)
    await put(`finish-${id}`, {
      car: "police",
      look: {
        ...plain,
        finish: id,
        a: {
          metallic: "ocean",
          pearl: "grape",
          candy: "cherry",
          satin: "gravel",
          carbon: "ink",
          gold: "mango",
        }[id],
        b: { pearl: "lagoon" }[id] ?? "ink",
        rim: "split",
        tyre: "low",
      },
      eye: [9, 5, 9],
      at: [1.6, 3, 0.6],
    });
  for (const id of ["ducktail", "gtwing", "dragwing"])
    await put(`back-${id}`, {
      car: "police",
      look: { ...plain, back: id, a: "lemon", rim: "five", tyre: "low" },
      eye: id === "dragwing" ? [-16, 5, 13] : [-12, 6, 10],
      at: id === "dragwing" ? [-4.6, 6, 0] : [-3.8, 4.8, 0],
    });
}

/** The garage's shelf of real cars, from lib/tides-out/looks.ts. */
const REAL = fs
  .readFileSync("lib/tides-out/looks.ts", "utf8")
  .match(/REAL_CARS[^=]*= \[([^\]]*)\]/)[1]
  .match(/"(\w+)"/g)
  .map((s) => s.slice(1, -1));
const REAL_WHEELS = ["alloy", "mesh", "dish", "trail", "wire"];

if (["garage", "real", "shop"].some(isOn)) {
  const { page, shoot } = await stage(480, 480);
  await page.evaluate(() => {
    const e = window.__tidesOut.engine();
    const p = e.progress;
    e.garage(true);
    const { scene } = e.view;
    const alone = (hex) => {
      for (const o of scene.children)
        if (!o.isLight && o !== e.car.root && o !== e.specks.points)
          o.visible = false;
      scene.background = e.car.fireM.color.clone().set(hex);
    };
    const d = e.session.drive;
    d.yaw = 0;
    const own = {};
    const boxOf = (root) => {
      root.updateMatrixWorld(true);
      let all = null;
      root.traverse((o) => {
        if (!o.geometry || !o.visible) return;
        o.geometry.computeBoundingBox();
        for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i += 1) {
          const m = o.matrixWorld.clone();
          if (o.isInstancedMesh) {
            const k = m.clone();
            o.getMatrixAt(i, k);
            m.multiply(k);
          }
          const box = o.geometry.boundingBox.clone().applyMatrix4(m);
          all = all ? all.union(box) : box;
        }
      });
      return all;
    };
    /** She stands still; `at` and `eye` are in her own measure. */
    window.tile = (order) => {
      const { car, look, eye, at, fit, fov = 30, blow = 0 } = order;
      const looks = window.__tidesOut.looks;
      own[car] = own[car] ?? looks(car);
      e.setProgress({ ...p, car, looks: { [car]: { ...own[car], ...look } } });
      e.specks.clear();
      for (let i = 0; i < 40; i += 1) e.car.update(d, () => d.y, 1 / 60);
      if (order.hop) {
        // Nose up, as high as it goes.
        e.car.hop();
        for (let i = 0; i < 15; i += 1) e.car.update(d, () => d.y, 1 / 60);
      }
      if (order.flame) {
        d.isTurbo = true;
        e.car.update(d, () => d.y, 1 / 60);
        d.isTurbo = false;
      }
      if (blow) {
        e.blow();
        for (let i = 0; i < blow; i += 1) e.tick(1 / 60);
      }
      alone(blow ? 0x1d5a68 : 0xf3dfb6);
      let [ax, ay, az] = at ?? [0, 0, 0];
      let far = 1;
      const c = e.camera;
      if (fit) {
        // All of her, whatever her shape.
        const box = boxOf(e.car.root);
        ax = (box.min.x + box.max.x) / 2 - d.x;
        ay = (box.min.y + box.max.y) / 2 - d.y;
        az = 0;
        const size = Math.hypot(
          box.max.x - box.min.x,
          box.max.y - box.min.y,
          box.max.z - box.min.z
        );
        const long = Math.hypot(...eye);
        far = ((size / 2) * fit) / Math.tan((fov * Math.PI) / 360) / long;
      }
      c.fov = fov;
      c.updateProjectionMatrix();
      c.position.set(
        d.x + ax + eye[0] * far,
        d.y + ay + eye[1] * far,
        d.z + az + eye[2] * far
      );
      c.lookAt(d.x + ax, d.y + ay, d.z + az);
      e.renderer.render(scene, c);
      return document.querySelector("canvas").toDataURL("image/png");
    };
  });
  // ONLY=car-bus,car-fire takes those again and leaves the rest.
  const save = async (name, order, to = ART2) =>
    (!process.env.ONLY || process.env.ONLY.split(",").includes(name)) &&
    sharp(await shoot((o) => window.tile(o), order))
      .resize(208, 208)
      .modulate({ saturation: 1.1, brightness: 1.05 })
      .webp({ quality: 80 })
      .toFile(`${to}/${name}.webp`);
  const isNew = (id) => REAL.includes(id) || REAL_WHEELS.includes(id);
  const some = (list) =>
    idsOf("cars", list).filter((id) => id !== "none" && !isNew(id));
  const FRONT = [1, 0.42, 1.1];
  if (isOn("shop")) await shop(save);
  if (isOn("real")) {
    const few = which.filter(isNew);
    const has = (id) => few.length === 0 || few.includes(id);
    for (const id of REAL.filter(has))
      await save(
        `car-${id}`,
        { car: id, look: {}, eye: [1, 0.4, 1.15], fit: 0.92 },
        ART4
      );
    for (const id of REAL_WHEELS.filter(has))
      await save(
        `wheels-${id}`,
        {
          car: "buggy",
          look: {
            roof: "none",
            a: "ocean",
            b: "lemon",
            wheels: id,
            wheelSize: 2,
          },
          eye: [3, 2, 10],
          at: [-3.9, 2.5, 3],
        },
        ART4
      );
  }
  const isOld = (kind, id) => !fs.existsSync(`${ART5}/${kind}-${id}.webp`);
  if (isOn("garage")) {
    // Long legs, a big box, and one that is mostly wings.
    const FITS = { stomper: 0.9, glitch: 0.9, toastbird: 0.7, dodgem: 0.82 };
    for (const id of some("CAR_IDS"))
      await save(`car-${id}`, {
        car: id,
        look: {},
        eye: FRONT,
        fit: FITS[id] ?? 0.74,
      });
    const bare = { roof: "none", a: "ocean", b: "lemon" };
    for (const id of some("PATTERN_IDS"))
      await save(`pattern-${id}`, {
        car: "icecream",
        look: { pattern: id, a: "tomato", b: "lemon", who: "duck" },
        eye: [6, 3, 17],
        at: [0, 4.6, 0],
      });
    for (const id of some("FINISH_IDS").filter((x) => isOld("finish", x)))
      await save(`finish-${id}`, {
        car: "quack",
        look: { finish: id, a: "lagoon", b: "mango" },
        eye: FRONT,
        fit: 0.72,
      });
    for (const id of some("WHEEL_IDS"))
      await save(`wheels-${id}`, {
        car: "buggy",
        look: { ...bare, wheels: id, wheelSize: 2 },
        eye: [3, 2, 10],
        at: [-3.9, 2.5, 3],
      });
    for (const id of some("WHO_IDS"))
      await save(`who-${id}`, {
        car: "bathtub",
        look: { who: id },
        eye: [9.5, 2.4, 6],
        at: [-0.7, 5.9, 0],
      });
    for (const id of some("BACK_IDS").filter((x) => isOld("back", x)))
      await save(`back-${id}`, {
        car: "buggy",
        look: { ...bare, back: id },
        eye: [-17, 9, 14],
        at: [-3, 5.6, 0],
      });
    for (const id of some("NOSE_IDS"))
      await save(`nose-${id}`, {
        car: "buggy",
        look: { ...bare, nose: id },
        eye: [15, 6, 9],
        at: [5.4, 3, 0],
      });
    await save("roof-surfboard", {
      car: "buggy",
      look: { ...bare, roof: "surfboard" },
      eye: [16, 12, 17],
      at: [0, 6, 0],
    });
    for (const id of some("TRAIL_IDS"))
      await save(`trail-${id}`, {
        car: "buggy",
        look: { ...bare, trail: id },
        eye: [-10, 10, 30],
        at: [-9, 5, 0],
        blow: 45,
      });
  }
  await page.close();
}

if (isOn("wonks")) {
  // All of them, or only some: WONKS=legs,snail.
  const only = process.env.WONKS?.split(",");
  const { page, shoot } = await stage(480, 480);
  for (const id of idsOf("wonk/types", "WONK_IDS")) {
    if (only && !only.includes(id)) continue;
    const png = await shoot((id) => {
      const e = window.__tidesOut.engine();
      const looks = window.__tidesOut.looks;
      e.setProgress({
        ...e.progress,
        car: "buggy",
        looks: { buggy: looks("buggy") },
      });
      e.garage(true);
      const d = e.session.drive;
      d.yaw = 0;
      e.wonk(id);
      for (let i = 0; i < 100; i += 1) e.tick(1 / 60);
      e.wonky.wheels.clear();
      const { scene } = e.view;
      const was = scene.children.map((o) => [o, o.visible]);
      for (const o of scene.children)
        if (!o.isLight && o !== e.car.root && o !== e.wonky.group)
          o.visible = false;
      const sky = scene.background;
      scene.background = e.car.fireM.color.clone().set(0xd9bcff);
      const c = e.camera;
      const { up } = e.wonky;
      // How much further off, how far along her and how much higher.
      const [more, on, over = 0] = {
        snail: [1.42, 3.4],
        magnet: [1.75, 0.4, 3.2],
        carrot: [1.35, -0.4, 0.4],
        ball: [1.5, 0, 1.4],
        long: [2.3, -9.5, -3],
        carpet: [1.35, 0.4, -2.6],
        balloon: [1.4, 0.4, -0.6],
      }[id] ?? [1, 0.4];
      const mid = d.y + up * 0.55 + 3 * more + over;
      const far = (21 + up * 1.15) * more;
      c.fov = 34;
      c.updateProjectionMatrix();
      c.position.set(d.x + on + far * 0.66, mid + far * 0.2, d.z + far * 0.75);
      c.lookAt(d.x + on, mid, d.z);
      e.renderer.render(scene, c);
      const out = document.querySelector("canvas").toDataURL("image/png");
      for (const [o, isSeen] of was) o.visible = isSeen;
      scene.background = sky;
      e.wonk(null);
      e.garage(false);
      return out;
    }, id);
    await sharp(png)
      .resize(208, 208)
      .modulate({ saturation: 1.1, brightness: 1.05 })
      .webp({ quality: 80 })
      .toFile(`${ART3}/wonk-${id}.webp`);
  }
  await page.close();
}

if (isOn("map")) {
  const { page, shoot } = await stage(1400, 1400);
  const png = await shoot(() => {
    const e = window.__tidesOut.engine();
    e.free();
    e.session.level = -60;
    e.tick(1 / 60);
    // Seen from very high up, through no haze.
    Object.defineProperty(e.view.scene.fog, "density", {
      get: () => 0,
      set: () => {},
    });
    e.camera.near = 3000;
    // The grain of the sand would show as wallpaper from here.
    const { data } = e.noise.image;
    for (let k = 0; k < 4; k += 1) {
      let sum = 0;
      for (let i = k; i < data.length; i += 4) sum += data[i];
      for (let i = k; i < data.length; i += 4)
        data[i] = (4 * sum) / data.length;
    }
    e.noise.needsUpdate = true;
    return window.take([0, 5200, 0.1], [0, 0, 0], 36.02);
  });
  // Off the edge of the world the sand goes on, as in a mirror: a phone held
  // sideways shows the corners.
  const size = 1024;
  const flat = await sharp(png)
    .resize(size, size)
    .removeAlpha()
    .raw()
    .toBuffer();
  const out = Buffer.from(flat);
  const mid = size / 2;
  const edge = mid * 0.95;
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const r = Math.hypot(x - mid, y - mid);
      if (r <= edge) continue;
      const k = (2 * edge - r) / r;
      const from =
        (Math.round(mid + (y - mid) * k) * size +
          Math.round(mid + (x - mid) * k)) *
        3;
      flat.copy(out, (y * size + x) * 3, from, from + 3);
    }
  await sharp(out, { raw: { width: size, height: size, channels: 3 } })
    .modulate({ saturation: 1.2, brightness: 1.08 })
    .webp({ quality: 78 })
    .toFile(`${ART2}/map-2.webp`);
  await page.close();
}

// The lands' tab: each from where it looks best, with her in the air.
const LANDS = {
  moon: {
    eye: [-92, 17, 26],
    at: [30, 26, -14],
    fov: 46,
    x: -64,
    y: 17,
    z: 13,
  },
  kitchen: {
    eye: [30, 15, 34],
    at: [150, 27, -10],
    fov: 40,
    x: 62,
    y: 13,
    z: 9,
  },
};
if (isOn("lands")) {
  const { page, shoot } = await stage(1200, 500);
  for (const [id, o] of Object.entries(LANDS)) {
    const png = await shoot(
      ({ id, eye, at, fov, x, y, z }) => {
        const e = window.__tidesOut.engine();
        e.land(id, null);
        window.pose({ x, y, z, yaw: 0.25, turn: 0.35 });
        for (let i = 0; i < 3; i += 1)
          e.view.update(
            1 / 60,
            3,
            e.session,
            e.camera.position,
            e.camera.position
          );
        e.tracks.mesh.visible = false;
        return window.take(eye, at, fov);
      },
      { id, ...o }
    );
    await sharp(png)
      .resize(960, 400)
      .modulate({ saturation: 1.12 })
      .webp({ quality: 80 })
      .toFile(`${ART2}/land-${id}.webp`);
  }
  await page.close();
}

await browser.close();
