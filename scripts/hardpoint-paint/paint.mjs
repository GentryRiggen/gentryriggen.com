// Paints Hardpoint's pictures (0.71.0) with Google's image models on
// Vertex AI and writes them into public/hardpoint/art/<VERSION>:
//   node scripts/hardpoint-paint/paint.mjs [only]
// `only` is "all" or a comma list of starts of master names ("face-kessra",
// "unit-", "ref-").
// Needs `gcloud auth login` on a machine with access to the project.
//
// Two steps. Masters: every painting, kept as PNG in PAINT_MASTERS (default
// ~/.hardpoint-paint) and never painted twice; delete one to paint it
// again. Reference sheets come first and are kept in refs/ in the repo:
// every other picture of that person or Walker is painted from its sheet,
// which is what keeps them the same across moods, stages and cards. Then
// the shipped pictures are cut from the masters: sizes, a side's light
// (your Walker is painted in magenta and relit, light.mjs), the lights off, a Walker cut off its green screen.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import {
  COMMANDERS,
  MOODS,
  ORDERS,
  PILOT,
  SIDES,
  STAGES,
  STYLE,
  UNITS,
  YOUR_WALKER,
} from "./cast.mjs";
import { PAINTS } from "./paints.mjs";
import { keyGreen, powerDown, relight } from "./light.mjs";

/** ART_VERSION in components/hardpoint/art/art.ts. */
const VERSION = 5;
const PROJECT = "gentryriggen";
/** People; Walkers; card mechs and orders; repaints. One each, so each
 * kind of picture keeps one hand, and each has a quota of its own. */
const PAINTER = "gemini-nano-banana-3";
const ENGINEER = "gemini-3-pro-image";
const CARDS = "gemini-nano-banana-2.1";
const REPAINTER = "gemini-3.1-flash-image";

const here = path.dirname(fileURLToPath(import.meta.url));
const REFS = path.join(here, "refs");
const MASTERS =
  process.env.PAINT_MASTERS ?? path.join(os.homedir(), ".hardpoint-paint");
const OUT = path.resolve(here, `../../public/hardpoint/art/${VERSION}`);
/** GROUND_VERSION in components/hardpoint/ground/grounds.ts. */
const GROUND_VERSION = 2;
const GROUNDS_OUT = path.resolve(
  here,
  `../../public/hardpoint/grounds/${GROUND_VERSION}`
);
if (!process.argv[2]) {
  console.log("Say what to paint: a start of a master's name, or all.");
  process.exit(1);
}
const only = process.argv[2] === "all" ? [""] : process.argv[2].split(",");
const wanted = (name) => only.some((o) => name.startsWith(o));
const SIDE_IDS = ["brass", "rattlers", "quiet", "overwatch"];
const MAGENTA =
  "Its glowing light seams and core are pure vivid magenta (#ff00ff).";

// ---------------------------------------------------------------- Vertex

let token = null;
async function paint({ model, ar, prompt, refs, size }) {
  const parts = refs.map((file) => ({
    inlineData: {
      mimeType: file.endsWith(".jpg") ? "image/jpeg" : "image/png",
      data: readFileSync(file).toString("base64"),
    },
  }));
  parts.push({ text: `${prompt}\n${STYLE}` });
  const url = `https://aiplatform.googleapis.com/v1/projects/${PROJECT}/locations/global/publishers/google/models/${model}:generateContent`;
  for (let attempt = 0; ; attempt++) {
    token ??= execFileSync("gcloud", ["auth", "print-access-token"], {
      encoding: "utf8",
    }).trim();
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "x-goog-user-project": PROJECT,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: {
          responseModalities: ["IMAGE", "TEXT"],
          imageConfig: { aspectRatio: ar, ...(size && { imageSize: size }) },
        },
      }),
    });
    if (res.status === 401) token = null;
    const answer = await res.json().catch(() => ({}));
    const image = answer.candidates?.[0]?.content?.parts?.find(
      (p) => p.inlineData
    );
    if (res.ok && image) return Buffer.from(image.inlineData.data, "base64");
    if (attempt >= 14)
      throw new Error(`${res.status} ${JSON.stringify(answer).slice(0, 300)}`);
    await new Promise((ok) =>
      setTimeout(ok, Math.min(60000, 8000 * (attempt + 1)))
    );
  }
}

// --------------------------------------------------------------- Masters

/** name -> { model, ar, prompt, refs: [master or ref names] } */
const masters = new Map();
const master = (name, o) => masters.set(name, { refs: [], ...o });
const fileOf = (name) =>
  name.startsWith("ref-")
    ? path.join(REFS, `${name.slice(4)}.jpg`)
    : path.join(MASTERS, `${name}.png`);

const SAME = (what) =>
  `Use the attached reference as the exact design: ${what}. Do not redesign it.`;
const SHEET =
  "Character model sheet: three full-body views side by side on a plain mid grey background: front, three-quarter, back.";

// Reference sheets.
master("ref-you", {
  model: ENGINEER,
  ar: "16:9",
  prompt: `${SHEET.replace("back", "side")} A giant bipedal walking mech, three storeys tall. ${YOUR_WALKER} Thin cyan light seams (#3fd8ff) and a glowing cyan core in the chest.`,
});
for (const [id, c] of Object.entries(COMMANDERS)) {
  const light = SIDES[c.side].light;
  master(`ref-${id}`, {
    model: PAINTER,
    ar: "16:9",
    prompt: `${SHEET} ${c.person} Their face is never visible. Light seams and visor glow ${light}.`,
  });
  master(`ref-walker-${id}`, {
    model: ENGINEER,
    ar: "16:9",
    prompt: `${SHEET.replace("back", "side")} A giant bipedal walking mech, three storeys tall, tall and athletic. ${c.walker} Light seams ${light}.`,
  });
}

// Commanders: five moods, their Walker on their ground and on a stage. The
// stage is a green screen: the Walker is cut out (light.mjs), so it stands
// over any ground in the matchup.
const STUDIO =
  "lit by warm light from above left and a cool rim light from the right, the whole machine in frame with space around it, its feet near the bottom. The background must be one perfectly flat solid pure green (#00FF00), no floor, no shadow, no gradient, no smoke, so the figure can be cut out";
for (const [id, c] of Object.entries(COMMANDERS)) {
  const { ground } = SIDES[c.side];
  for (const [mood, body] of Object.entries(MOODS))
    master(`face-${id}-${mood}`, {
      model: PAINTER,
      ar: "4:5",
      refs: [`ref-${id}`],
      prompt: `${SAME("the same person, the same helmet, hair, clothes and gear")}\nPaint a waist-up commander portrait for a card game, vertical, the helmet in the upper third, facing the viewer. Setting: ${ground}. The face is never visible: the helmet, visor or hood stays on.\nMood, shown only by body language and the visor light: ${body}`,
    });
  master(`arena-${id}`, {
    model: ENGINEER,
    ar: "1:1",
    refs: [`ref-walker-${id}`],
    prompt: `${SAME("the same Walker mech, the same head, parts and proportions")}\nPaint it standing full-body in three-quarter front view, slightly from below, majestic, the whole machine in frame in the upper two thirds. Setting: ${ground}.`,
  });
  master(`stage-${id}`, {
    model: ENGINEER,
    ar: "1:1",
    refs: [`ref-walker-${id}`],
    prompt: `${SAME("the same Walker mech, the same head, parts and proportions")}\nPaint it standing full-body in three-quarter front view, ${STUDIO}.`,
  });
}

// Your Walker at each stage, in magenta, relit per side when cut.
const FARM =
  "a wide green farm plain with ripe wheat at golden hour, long view to distant hills, a real sky";
for (const [stage, text] of Object.entries(STAGES)) {
  const same = SAME(
    "the same Walker mech, the same head, smoked-glass visor band, legs and proportions"
  );
  master(`you-arena-${stage}`, {
    model: ENGINEER,
    ar: "1:1",
    refs: ["ref-you"],
    prompt: `${same} ${MAGENTA}\n${text}\nPaint it full-body in three-quarter front view, the whole machine in frame in the upper two thirds. Setting: ${FARM}.`,
  });
  master(`you-stage-${stage}`, {
    model: ENGINEER,
    ar: "1:1",
    refs: ["ref-you"],
    prompt: `${same} ${MAGENTA}\n${text}\nPaint it full-body in three-quarter front view, ${STUDIO}.`,
  });
  for (const [body, pilot] of Object.entries(PILOT))
    for (const [shape, ar, frame] of [
      [
        "tall",
        "9:16",
        "a tall phone screen: the Walker in the middle, the lower quarter quiet open ground",
      ],
      [
        "wide",
        "4:3",
        "a wide screen: the Walker right of centre, the left third quiet open sky and field",
      ],
    ])
      master(`you-title-${stage}-${body}-${shape}`, {
        model: ENGINEER,
        ar,
        refs: ["ref-you"],
        prompt: `${same} ${MAGENTA}\n${text}\nPaint the title screen of a game, framed for ${frame}. Setting: ${FARM}. The Walker is three storeys tall: beside its foot, tiny for scale and no taller than its shin, stands ${pilot}, looking up at it. Keep the whole Walker in frame.`,
      });
}

// Card mechs, on their side's ground; a neutral one in each side's light.
for (const [id, [side, text]] of Object.entries(UNITS)) {
  const sides = side === "neutral" ? [null, ...SIDE_IDS] : [side];
  for (const s of sides) {
    const look = s
      ? `Light seams ${SIDES[s].light}. Setting: ${SIDES[s].ground}.`
      : "Light seams soft white. Setting: a green farm plain under a high clear sky.";
    master(`unit-${id}${side === "neutral" && s ? `-${s}` : ""}`, {
      model: CARDS,
      ar: "1:1",
      refs: side === "neutral" && s ? [`unit-${id}`] : [],
      prompt: `${side === "neutral" && s ? `${SAME("the same mech")} Change only its light colour and the setting.\n` : ""}Card art for a collectible card game: the subject large and centred, filling the middle of a square frame with a little space round it, a strong readable silhouette at small size. Subject: a walking combat mech, ${text}. ${look}`,
    });
  }
}

// Paints: the same card mech repainted.
for (const [paintId, p] of Object.entries(PAINTS)) {
  const side = paintId.split("-")[0];
  for (const [id, [unitSide]] of Object.entries(UNITS)) {
    if (unitSide !== side && unitSide !== "neutral") continue;
    const base = unitSide === "neutral" ? `unit-${id}-${side}` : `unit-${id}`;
    master(`paint-${id}--${paintId}`, {
      model: REPAINTER,
      ar: "1:1",
      refs: [base],
      prompt: `Repaint the mech in the attached picture; keep everything else identical: the same mech, pose, framing, setting and light. Its armour plates become ${p.armour}, its frame and secondary parts ${p.second}${p.neon ? `, and its glowing light becomes ${p.neon}` : ""}.`,
    });
  }
}

// Orders.
for (const [id, [side, text]] of Object.entries(ORDERS)) {
  const sides = side === "neutral" ? [null, ...SIDE_IDS] : [side];
  for (const s of sides) {
    const look = s
      ? `The light is ${SIDES[s].light}. Setting: ${SIDES[s].ground}.`
      : "The light is soft white. Setting: a farm plain at dusk.";
    master(`order-${id}${side === "neutral" && s ? `-${s}` : ""}`, {
      model: CARDS,
      ar: "1:1",
      refs: side === "neutral" && s ? [`order-${id}`] : [],
      prompt: `${side === "neutral" && s ? `${SAME("the same scene")} Change only its light colour and the setting.\n` : ""}Card art for a collectible card game, square, one clear dramatic moment readable at small size: ${text}. ${look}`,
    });
  }
}

// The grounds under every screen: the land alone, painted big.
const GROUND_PLACES = {
  farm: "your farm: a wide green plain of ripe wheat and pasture at golden hour, a small farmhouse and a line of trees far off, snow mountains on the horizon, nothing built in the foreground",
  brass: SIDES.brass.ground,
  rattlers: SIDES.rattlers.ground,
  quiet: SIDES.quiet.ground,
  overwatch: SIDES.overwatch.ground,
};
for (const [id, place] of Object.entries(GROUND_PLACES))
  for (const [shape, ar, calm] of [
    [
      "wide",
      "16:9",
      "the middle and lower half calm and soft, little detail where panels will sit, the interest in the sky and the far distance",
    ],
    [
      "tall",
      "9:16",
      "the lower two thirds calm and soft, little detail where panels will sit, the interest in the sky and the far distance at the top",
    ],
  ])
    master(`ground-${id}-${shape}`, {
      model: ENGINEER,
      ar,
      size: "2K",
      prompt: `A majestic painted landscape to sit behind a game's menus and battles: ${place}. No people, no machines, no Walkers, no vehicles. Composition: ${calm}. Clear beautiful daylight, soft haze, a real sky, a long view.`,
    });

/** Whether a painting kept to its green screen, at three corners. */
async function isGreenScreen(png) {
  const { data, info } = await sharp(png)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const green = (x, y) => {
    const i = (y * info.width + x) * info.channels;
    return data[i + 1] - Math.max(data[i], data[i + 2]) > 100;
  };
  const [w, h] = [info.width - 5, info.height - 5];
  return green(4, 4) && green(w, 4) && green(4, h);
}

/** Paints every wanted master whose references are there, in rounds. */
async function paintAll() {
  mkdirSync(MASTERS, { recursive: true });
  mkdirSync(REFS, { recursive: true });
  const todo = [...masters.keys()].filter(
    (name) => wanted(name) && !existsSync(fileOf(name))
  );
  let made = 0;
  while (todo.length) {
    const ready = todo.filter((name) =>
      masters.get(name).refs.every((r) => existsSync(fileOf(r)))
    );
    if (!ready.length) throw new Error(`Missing references for ${todo}`);
    let next = 0;
    const worker = async () => {
      while (next < ready.length) {
        const name = ready[next++];
        const m = masters.get(name);
        const png = await paint({ ...m, refs: m.refs.map(fileOf) }).catch((e) =>
          console.log(`gave up on ${name}: ${e.message.slice(0, 80)}`)
        );
        if (!png) continue;
        if (m.prompt.includes("#00FF00") && !(await isGreenScreen(png))) {
          console.log(`no green screen on ${name}: run again`);
          continue;
        }
        const file = fileOf(name);
        if (file.endsWith(".jpg"))
          await sharp(png).jpeg({ quality: 88 }).toFile(file);
        else writeFileSync(file, png);
        made += 1;
        console.log(`painted ${name} (${made})`);
      }
    };
    await Promise.all(
      Array.from({ length: Number(process.env.PAINTERS ?? 3) }, worker)
    );
    for (const name of ready) todo.splice(todo.indexOf(name), 1);
    // What failed waits for the next run; so does what needed it.
    for (const name of [...todo])
      if (masters.get(name).refs.some((r) => !existsSync(fileOf(r))))
        todo.splice(todo.indexOf(name), 1);
  }
}

// ------------------------------------------------------------------ Cuts

const cuts = [];
const cut = (file, from, w, h, o = {}) => cuts.push({ file, from, w, h, ...o });

for (const id of Object.keys(COMMANDERS)) {
  for (const mood of Object.keys(MOODS))
    cut(`face-${id}-${mood}`, `face-${id}-${mood}`, 480, 600);
  cut(`arena-${id}`, `arena-${id}`, 1200, 1200, { quality: 68 });
  for (const isLit of [true, false])
    cut(`stage-${id}-${isLit ? "on" : "off"}`, `stage-${id}`, 1040, 1120, {
      isKeyed: true,
      isOff: !isLit,
    });
}
for (const side of SIDE_IDS) {
  const light = SIDES[side].hex;
  for (const stage of Object.keys(STAGES)) {
    const end = stage === "armoured" ? "" : `-${stage}`;
    cut(`arena-you-${side}${end}`, `you-arena-${stage}`, 1200, 1200, {
      light,
      quality: 68,
    });
    for (const isLit of [true, false])
      cut(
        `stage-you-${side}${end}-${isLit ? "on" : "off"}`,
        `you-stage-${stage}`,
        1040,
        1120,
        { light, isKeyed: true, isOff: !isLit }
      );
    for (const body of Object.keys(PILOT)) {
      const her = body === "her" ? "her-" : "";
      cut(
        `title-${her}${side}${end}`,
        `you-title-${stage}-${body}-tall`,
        1170,
        2532,
        { light, quality: 66 }
      );
      cut(
        `title-wide-${her}${side}${end}`,
        `you-title-${stage}-${body}-wide`,
        2048,
        1536,
        { light, quality: 66 }
      );
    }
  }
}
for (const [id, [side]] of Object.entries(UNITS)) {
  const both = (file, from) => {
    cut(`mech-${file}`, from, 480, 600);
    // A wide slot keeps the head and gives up the feet.
    cut(`slot-${file}`, from, 480, 360, { position: "north" });
  };
  both(id, `unit-${id}`);
  if (side === "neutral")
    for (const s of SIDE_IDS) both(`${id}-${s}`, `unit-${id}-${s}`);
  for (const paintId of Object.keys(PAINTS)) {
    const ps = paintId.split("-")[0];
    if (side === ps || side === "neutral")
      both(`${id}--${paintId}`, `paint-${id}--${paintId}`);
  }
}
for (const [id, [side]] of Object.entries(ORDERS)) {
  cut(`play-${id}`, `order-${id}`, 480, 480);
  if (side === "neutral")
    for (const s of SIDE_IDS)
      cut(`play-${id}-${s}`, `order-${id}-${s}`, 480, 480);
}

for (const id of Object.keys(GROUND_PLACES)) {
  const dir = GROUNDS_OUT;
  cut(`ground-${id}-wide`, `ground-${id}-wide`, 2400, 1500, {
    dir,
    quality: 70,
  });
  cut(`ground-${id}-tall`, `ground-${id}-tall`, 1200, 2400, {
    dir,
    quality: 70,
  });
}

async function cutAll() {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(GROUNDS_OUT, { recursive: true });
  let count = 0;
  for (const c of cuts) {
    if (!wanted(c.from) || !existsSync(fileOf(c.from))) continue;
    let png = await sharp(fileOf(c.from))
      .resize(c.w, c.h, {
        fit: "cover",
        position: c.position ?? (c.isKeyed ? "centre" : "attention"),
      })
      .png()
      .toBuffer();
    if (c.isKeyed) png = await keyGreen(png);
    if (c.light) png = await relight(png, c.light);
    if (c.isOff) png = await powerDown(png);
    await sharp(png)
      .webp({ quality: c.quality ?? 74, effort: 6 })
      .toFile(path.join(c.dir ?? OUT, `${c.file}.webp`));
    count += 1;
  }
  console.log(`${count} pictures cut`);
}

if (!process.env.CUT_ONLY) await paintAll();
await cutAll();
