/**
 * The pictures on Tattletale's title, all of them real frames of the game:
 * Hide, Seek and With a friend, in the real room with you in it; the two ways
 * to hide in the cut-open house; and each place, large, for behind it all. The
 * ones to press are taken twice, for a tall tile and for a wide one.
 *
 *   npx next dev -p 3461
 *   node scripts/tattletale-front.mjs [hide|seek|friend|thing|hiding|back]
 *
 * They are kept for a year: one that has shipped and changes needs the next
 * folder (`FRONT` in components/tattletale/ui/fronts.ts).
 */
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const ROOT = process.env.TATTLETALE_URL ?? "http://localhost:3461/tattletale";
const OUT = process.env.OUT ?? "public/tattletale-front/v1";
const only = process.argv[2];
const SIZES = { tall: [720, 900], wide: [1200, 520] };

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--mute-audio", "--use-angle=metal"],
});
mkdirSync(OUT, { recursive: true });

/** Small, and under a word: with a little more light than in the game. */
const keep = (url, w, h, name) =>
  sharp(Buffer.from(url.split(",")[1], "base64"))
    .resize(w, h)
    .linear(1.3, 4)
    .webp({ quality: 82 })
    .toFile(`${OUT}/${name}.webp`);

/** Runs in the page: makes the three scenes, and draws them. */
function studio() {
  const { stage } = window.__inside;
  const { look, scene, gl } = stage;
  stage.frame = () => undefined;
  stage.ghost.visible = false;
  stage.figure.root.visible = false;
  stage.hidePin();
  for (const s of stage.things.all.values())
    s.root.visible = s.root.position.y > 0.5 && s.root.position.z < 1;
  const set = [];
  const put = (o, x, y, z, turn = 0, size = 1) => {
    o.position.set(x, y, z);
    o.rotation.y = turn;
    o.scale.multiplyScalar(size);
    scene.add(o);
    set.push(o);
    return o;
  };
  const thing = (kind, x, y, z, turn, size) => {
    const o = put(look.thing(kind), x, y, z, turn, size);
    const s = stage.things.shade(0.42 * (size ?? 1));
    s.position.set(x, y + 0.004, z);
    scene.add(s);
    set.push(s);
    return o;
  };
  const clear = () => {
    for (const o of set.splice(0)) scene.remove(o);
  };
  const kidIn = async (hat) => {
    const { KidPuppet, waiting } = await window.__pictures.kid();
    const stuff = look.stuff();
    const mesh = stage.figure.root.children[0];
    let Mesh = null;
    mesh.traverse((o) => {
      if (o.isMesh) Mesh ??= o.constructor;
    });
    const kid = new KidPuppet((c) => new Mesh(c.done(), stuff));
    if (hat === "blue")
      // The same wool in the other one's colour.
      kid.root.traverse((o) => {
        const c = o.geometry?.getAttribute("color");
        if (!c) return;
        for (let i = 0; i < c.count; i += 1) {
          const [r, g, b] = [c.getX(i), c.getY(i), c.getZ(i)];
          if (r > 0.3 && g < 0.09 && b < 0.09 && g > 0.02)
            c.setXYZ(i, r * 0.13, r * 0.5, r * 1.25);
          else if (r > 0.6 && g > 0.25 && g < 0.45 && b < 0.08)
            c.setXYZ(i, 0.12, 0.42, 0.36);
        }
      });
    return { kid, waiting };
  };
  const shot = (w, h, { from, to, fov, focus }) => {
    const camera = stage.peek.clone();
    camera.fov = fov;
    camera.aspect = w / h;
    camera.near = 0.03;
    camera.updateProjectionMatrix();
    camera.position.set(...from);
    camera.lookAt(...to);
    camera.updateMatrixWorld();
    look.open(new Set());
    const gap = Math.hypot(...from.map((a, i) => a - to[i]));
    look.draw(gl, scene, camera, null, { as: "place", focus: focus ?? gap });
    return gl.domElement;
  };
  window.__studio = { stage, look, scene, put, thing, kidIn, clear, shot, set };
}

const SCENES = {
  /** A row of bears, and one of them is you. */
  hide: async ([w, h, isTall]) => {
    const s = window.__studio;
    s.clear();
    const z = 1.3;
    const gap = 0.335;
    const x = 2.95;
    for (const [i, turn, size] of [
      [-2, 0.1, 1.02],
      [-1, -0.06, 1],
      [1, 0.05, 1.03],
      [2, -0.1, 1],
      [3, 0.1, 1],
      [-3, 0, 1],
    ])
      s.thing("teddy", x + i * gap, 0, z, turn, size);
    const { kid, waiting } = await s.kidIn("red");
    kid.pose({
      ...waiting(),
      yaw: 0,
      sink: -0.2,
      footL: [0.11, -0.02, 0.25],
      footR: [-0.11, -0.02, 0.25],
      left: [0.16, -0.2, 0.12],
      right: [-0.16, -0.2, 0.12],
      look: [0.95, 0.15],
      headYaw: -0.1,
      headPitch: -0.14,
      mouth: "smile",
    });
    s.put(kid.root, x, 0, z, 0, 0.7);
    return s
      .shot(
        w,
        h,
        isTall
          ? { from: [x - 0.1, 0.95, 3.1], to: [x, 0.35, z], fov: 32 }
          : { from: [x - 0.15, 0.95, 3.1], to: [x, 0.33, z], fov: 21 }
      )
      .toDataURL("image/png");
  },

  /** Her magnifying glass, and somebody behind the table in it. */
  seek: async ([w, h, isTall]) => {
    const s = window.__studio;
    s.clear();
    const { kid, waiting } = await s.kidIn("red");
    kid.pose({
      ...waiting(),
      yaw: -0.35,
      headYaw: -0.1,
      headTip: 0.12,
      lids: 1.1,
      mouth: "o",
      headPitch: -0.1,
      look: [-0.1, 0.1],
      left: [0.14, -0.02, 0.2],
      right: [-0.14, -0.02, 0.2],
    });
    const at = [4.3, 0, 0.62];
    s.put(kid.root, ...at, 0, 0.86);
    const face = [at[0], 0.63, at[2]];
    const view = isTall
      ? { from: [3.55, 1.05, 2.75], to: [4.4, 0.62, 0.9], fov: 40 }
      : { from: [3.45, 1.0, 2.6], to: [4.55, 0.66, 0.9], fov: 32 };
    const { Craft, ring, tube, brass, leather } =
      await window.__pictures.craft();
    const g = new Craft();
    g.add(ring(1, 0.085), "#d3a44d", brass);
    g.add(
      tube(
        [
          [0, -1.06, 0],
          [0, -1.3, 0],
        ],
        [0.07, 0.1],
        3,
        12
      ),
      "#d3a44d",
      brass
    );
    g.add(
      tube(
        [
          [0, -1.28, 0],
          [0, -2.0, 0],
          [0, -2.8, 0],
        ],
        [0.11, 0.17, 0.13],
        8,
        14
      ),
      "#5a3020",
      { ...leather, rough: 0.3 }
    );
    let Mesh = null;
    kid.root.traverse((o) => {
      if (o.isMesh) Mesh ??= o.constructor;
    });
    const lens = new Mesh(g.done(), s.look.stuff());
    // Held up before the camera: so far off, and as wide as that.
    const r = isTall ? 0.27 : 0.34;
    const far = 0.8;
    const half = Math.tan((view.fov * Math.PI) / 360);
    const camera = s.stage.peek.clone();
    camera.position.set(...view.from);
    camera.lookAt(...view.to);
    camera.updateMatrixWorld();
    const [cx, cy] = isTall ? [-0.06, 0.1] : [0.0, 0.14];
    lens.position
      .set(cx * 2 * far * half * (w / h), cy * 2 * far * half, -far)
      .applyMatrix4(camera.matrixWorld);
    lens.quaternion.copy(camera.quaternion);
    lens.rotateZ(0.5);
    lens.scale.setScalar(r * 2 * far * half);
    s.scene.add(lens);
    s.set.push(lens);
    const out = document.createElement("canvas");
    out.width = w * 2;
    out.height = h * 2;
    const c = out.getContext("2d");
    c.drawImage(s.shot(w, h, { ...view, focus: 2.2 }), 0, 0);
    lens.visible = false;
    const [px, py, pr] = [
      (0.5 + cx) * out.width,
      (0.5 - cy) * out.height,
      r * out.height * 0.935,
    ];
    c.save();
    c.beginPath();
    c.arc(px, py, pr, 0, Math.PI * 2);
    c.clip();
    // What the glass shows: the same place, from the same eyes, and larger.
    const near = s.shot(w, h, {
      from: view.from,
      to: face,
      fov: isTall ? 17 : 17,
    });
    const side = Math.min(near.width, near.height);
    c.drawImage(
      near,
      (near.width - side) / 2,
      (near.height - side) / 2,
      side,
      side,
      px - pr,
      py - pr,
      pr * 2,
      pr * 2
    );
    const edge = c.createRadialGradient(px, py, pr * 0.72, px, py, pr);
    edge.addColorStop(0, "rgba(20,10,6,0)");
    edge.addColorStop(1, "rgba(20,10,6,.5)");
    c.fillStyle = edge;
    c.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    const shine = c.createLinearGradient(px - pr, py - pr, px, py);
    shine.addColorStop(0.2, "rgba(255,246,222,.34)");
    shine.addColorStop(0.62, "rgba(255,246,222,0)");
    c.fillStyle = shine;
    c.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    c.restore();
    return out.toDataURL("image/png");
  },

  /** Two of you, and a hat each. */
  friend: async ([w, h, isTall]) => {
    const s = window.__studio;
    s.clear();
    const z = 1.45;
    const x = 2.95;
    for (const [hat, side] of [
      ["red", -1],
      ["blue", 1],
    ]) {
      const { kid, waiting } = await s.kidIn(hat);
      kid.pose({
        ...waiting(),
        yaw: side * -0.3,
        headYaw: side * -0.22,
        headTip: side * 0.1,
        look: [side * -0.85, 0.05],
        mouth: "grin",
        headPitch: -0.14,
        // Hand in hand.
        [side < 0 ? "left" : "right"]: [side * -0.2, -0.05, 0.14],
        [side < 0 ? "right" : "left"]: [side * 0.2, -0.16, 0.08],
        bob: side * 0.12,
      });
      s.put(kid.root, x + side * 0.23, 0, z, 0, 0.9);
    }
    return s
      .shot(
        w,
        h,
        isTall
          ? { from: [x, 0.95, 3.2], to: [x, 0.52, z], fov: 35 }
          : { from: [x, 0.9, 3.2], to: [x, 0.55, z], fov: 27 }
      )
      .toDataURL("image/png");
  },
};

const isAsked = (...names) => !only || names.includes(only);
const page = await browser.newPage({
  viewport: { width: 1200, height: 900 },
  deviceScaleFactor: 1,
});
page.on("pageerror", (e) => console.log(String(e).slice(0, 400)));
if (isAsked(...Object.keys(SCENES), "back")) {
  await page.goto(`${ROOT}/inside?seed=3`);
  await page.waitForSelector("[data-testid=inside-canvas][data-ready=true]", {
    timeout: 120_000,
  });
  await page.waitForTimeout(3000);
  await page.evaluate(studio);
  for (const [name, scene] of Object.entries(SCENES)) {
    if (!isAsked(name)) continue;
    for (const [kind, [w, h]] of Object.entries(SIZES)) {
      // Twice as many dots as are kept: smoother than it is drawn.
      await page.evaluate(
        ([w, h]) => {
          const { stage } = window.__studio;
          stage.gl.setPixelRatio(1);
          stage.gl.setSize(w * 2, h * 2, false);
          stage.look.resize(w * 2, h * 2);
        },
        [w, h]
      );
      const url = await page.evaluate(scene, [w, h, kind === "tall"]);
      await keep(url, w, h, `${name}-${kind}`);
    }
  }

  if (isAsked("back")) {
    await page.evaluate(() => {
      const { stage } = window.__studio;
      stage.gl.setSize(3200, 2000, false);
      stage.look.resize(3200, 2000);
      window.__studio.clear();
      for (const t of stage.things.all.values()) t.root.visible = true;
      stage.me.root.visible = false;
    });
    await keep(
      await page.evaluate(() =>
        window.__studio
          .shot(1600, 1000, {
            from: [1.5, 1.45, 3.9],
            to: [3.7, 0.85, 0.6],
            fov: 52,
          })
          .toDataURL("image/png")
      ),
      1600,
      1000,
      "back-gran"
    );
  }
}

/** The cut-open house or the boat, with nothing written on it. */
async function house(place, w, h) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(ROOT);
  await page.click(`[data-testid=place-${place}]`);
  await page.click("[data-testid=side-hide]");
  await page.waitForSelector("[data-testid=tattletale][data-ready=true]", {
    timeout: 120_000,
  });
  await page.addStyleTag({
    content: "main > :not(canvas), nextjs-portal { visibility: hidden }",
  });
  await page.waitForTimeout(1500);
}
const snap = async (w, h, name) =>
  sharp(await page.screenshot())
    .resize(w, h)
    .webp({ quality: 80 })
    .toFile(`${OUT}/${name}.webp`);

if (isAsked("back"))
  for (const place of ["house", "boat"]) {
    await house(place, 1600, 1000);
    await page.evaluate(() => {
      const g = window.__tattletale.game;
      g.keep({ top: 0, bottom: 90, left: 0 });
      Object.defineProperty(g.look.cloud.group, "visible", {
        get: () => false,
        set() {},
      });
    });
    await page.waitForTimeout(4000);
    await snap(1600, 1000, `back-${place}`);
  }

for (const name of ["thing", "hiding"])
  if (isAsked(name)) {
    await house("house", 1200, 520);
    await page.evaluate((name) => {
      const g = window.__tattletale.game;
      g.start(1, 7, window.__tattletale.save().houses.gran.memory);
      g.speed = 0;
      const r = g.round;
      r.phase = "hunt";
      r.gran.at.x = 16;
      r.gran.at.f = 0;
      const clear = (f, x, far) => {
        for (const t of r.things)
          if (t.f === f && Math.abs(t.x - x) < far) t.x = x + 40;
      };
      const at = (f, x) =>
        Object.assign(r.kid.at, { f, x, face: 1, link: null });
      if (name === "thing") {
        // Three lamps, and one of them is looking at you.
        const [f, x] = [1, 9.6];
        clear(f, x, 2.4);
        const lamps = r.things.filter((t) => t.kind === "lamp").slice(0, 2);
        lamps.forEach((t, i) =>
          Object.assign(t, { f, x: x + (i ? 0.95 : -0.95), isUp: false })
        );
        Object.assign(r.kid, { as: "lamp", fold: 0, giggle: 0 });
        at(f, x);
        g.watch = { x, y: f * 2.8 + 1.1, tall: 1.6 };
      } else {
        const spot = r.house.spots.find((s) => s.kind === "den");
        clear(spot.f, spot.x, 1.6);
        Object.assign(r.kid, { as: null, fold: 0, giggle: 0, spot: spot.id });
        at(spot.f, spot.x);
        g.watch = { x: spot.x + 0.12, y: spot.f * 2.8 + 0.56, tall: 1.1 };
      }
      g.eye.cut(g.watch);
      g.isPaused = false;
    }, name);
    await page.waitForTimeout(3000);
    await snap(1200, 520, `${name}-wide`);
  }
await browser.close();
