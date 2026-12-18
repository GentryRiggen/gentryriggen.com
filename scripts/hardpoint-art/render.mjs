// Renders Hardpoint's 3D pictures into public/hardpoint/art/<version>:
//   node scripts/hardpoint-art/render.mjs [only]
// Since 0.71.0 the commanders, the Walkers, the cards and the orders are
// painted instead (scripts/hardpoint-paint): this only makes the pilots,
// Juno and Cass, unless ART_OUT asks for a look elsewhere.
// `only` is a start of a file name ("unit-", "face-brix"). Needs a GPU.
// Changed pictures are cached by URL: raise ART_VERSION in
// components/hardpoint/art/art.ts and VERSION here together.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { openStudio } from "./studio.mjs";

const VERSION = 5;
// Your pilot's own pictures: PILOT_VERSION in art.ts.
const PILOT_VERSION = 2;
const here = path.dirname(fileURLToPath(import.meta.url));
const out =
  process.env.ART_OUT ??
  path.resolve(here, `../../public/hardpoint/art/${VERSION}`);
const only = (process.argv[2] ?? "").split(",");

const UNITS = {
  brass: [
    "bulwark",
    "mortar",
    "artillery",
    "cathedral",
    "breacher",
    "loader",
    "grudge",
  ],
  rattlers: [
    "scout",
    "strider",
    "lancer",
    "wrecker",
    "scavenger",
    "chainGun",
    "ripsaw",
  ],
  quiet: ["decoy", "stalker", "shade", "wraith", "sleeper", "knife"],
  overwatch: [
    "picket",
    "spotter",
    "dronebay",
    "hunterKiller",
    "fireControl",
    "railGun",
  ],
  neutral: ["militia", "brawler"],
};
const ORDERS = {
  brass: ["barrage", "holdTheLine", "rangingShot"],
  rattlers: ["overcharge", "allIn", "getaway"],
  quiet: ["emp", "blackout", "rigged", "turncoat"],
  overwatch: ["scan", "orbitalLance", "tripwire", "rerun"],
  neutral: ["fieldRepair", "flare"],
};
const FACTIONS = ["brass", "rattlers", "quiet", "overwatch"];
const COMMANDERS =
  "brix okoro rook harrow varga kessra vane rattle wren pell".split(" ");
/** Your Walker's other stages: "armoured" is the one with no suffix. */
const STAGES = ["wreck", "standing", "armed", "warlord"];
const MOODS = "smug angry rattled gloat defeated".split(" ");

/** The paints you can wear: armour tones, and sometimes another light. */
const PAINTS = {
  "brass-paint-ivory": { armour: 0xd9cba6, second: 0x6b5f48 },
  "brass-paint-court": { armour: 0x1c3a8c, second: 0x101d44 },
  "brass-prestige-marshal": { armour: 0xf4efe2, second: 0xa8802a, gloss: true },
  "rattlers-paint-lime": {
    armour: 0x1c2a08,
    second: 0x2c3d10,
    neon: "#a6ff00",
  },
  "rattlers-paint-candy": {
    armour: 0x4a1290,
    second: 0x260a4a,
    neon: "#ff3dc8",
  },
  "rattlers-prestige-trophy": {
    armour: 0xd79a1c,
    second: 0x7a5510,
    neon: "#ffc21a",
  },
  "quiet-paint-bone": {
    armour: 0xc9c2b2,
    second: 0x5f5a50,
    neon: "#ff1f4a",
  },
  "quiet-paint-ember": {
    armour: 0x2a201c,
    second: 0x3b2a22,
    neon: "#ff7a1a",
  },
  "quiet-prestige-moonless": {
    armour: 0x08090b,
    second: 0x101216,
    neon: "#dbe6f5",
  },
  "overwatch-paint-night": {
    armour: 0x20344e,
    second: 0x131f30,
    neon: "#20e6ff",
  },
  "overwatch-paint-redteam": {
    armour: 0xa81c1c,
    second: 0x4a0f0f,
    neon: "#ffffff",
  },
  "overwatch-prestige-blackops": {
    armour: 0x0b0c0f,
    second: 0x15171c,
    neon: "#ffc93d",
  },
};

/** Painted by scripts/hardpoint-paint: never drawn over here. */
const PAINTED = /^(face|arena|stage|title|mech|slot|play)-/;
const jobs = [];
const job = (name, shot, args, o = {}) =>
  (process.env.ART_OUT || !PAINTED.test(name)) &&
  only.some((o) =>
    o.endsWith("$") ? name === o.slice(0, -1) : name.startsWith(o)
  ) &&
  jobs.push({ name, shot, args, ...o });

/** A mech tall for a card in hand, and wide for a slot on the board. */
const mech = (name, args) => {
  job(`mech-${name}`, "unit", args);
  job(`slot-${name}`, "unit", { ...args, isBoard: true });
};
for (const [faction, ids] of Object.entries(UNITS))
  for (const id of ids) {
    mech(id, { id, faction });
    // A neutral card wears the colour of the side that plays it.
    if (faction === "neutral")
      for (const side of FACTIONS) mech(`${id}-${side}`, { id, faction: side });
    for (const [paint, look] of Object.entries(PAINTS)) {
      const side = paint.split("-")[0];
      if (faction === "neutral" || faction === side)
        mech(`${id}--${paint}`, { id, faction: side, look });
    }
  }
for (const [faction, ids] of Object.entries(ORDERS))
  for (const id of ids) {
    job(`play-${id}`, "order", { id, faction, size: 240 });
    if (faction === "neutral")
      for (const side of FACTIONS)
        job(`play-${id}-${side}`, "order", { id, faction: side, size: 240 });
  }
for (const id of COMMANDERS)
  job(`arena-${id}`, "arena", { who: id }, { quality: 68 });
for (const faction of FACTIONS)
  for (const stage of ["armoured", ...STAGES])
    job(
      `arena-you-${faction}${stage === "armoured" ? "" : `-${stage}`}`,
      "arena",
      { who: `you-${faction}`, stage },
      { quality: 68 }
    );
for (const id of COMMANDERS)
  for (const mood of MOODS) job(`face-${id}-${mood}`, "face", { id, mood });
// Juno and Cass (0.63.0), and the two pilots you can fly as.
for (const who of ["juno", "cass"])
  for (const mood of ["soft", "grin", "smirk", "wink", "worried", "shy"])
    job(`costar-${who}-${mood}`, "costar", { who, mood });
for (const body of ["her", "him"])
  job(`pick-${body}`, "person", {
    who: body === "her" ? "her" : "you",
    side: "neutral",
    yaw: body === "her" ? -0.35 : 0.35,
    w: 480,
    h: 720,
  });
for (const faction of FACTIONS) {
  job(`title-${faction}`, "title", { faction, isWide: false });
  job(`title-wide-${faction}`, "title", { faction, isWide: true });
}
for (const who of [...COMMANDERS, ...FACTIONS.map((f) => `you-${f}`)]) {
  job(`stage-${who}-off`, "stage", { who, isLit: false }, { isFaded: true });
  job(`stage-${who}-on`, "stage", { who, isLit: true }, { isFaded: true });
  const file = who.startsWith("you-") ? `${who}-${PILOT_VERSION}` : who;
  job(`pilot-${file}`, "pilot", { who }, { quality: 80 });
  job(`eject-${file}`, "eject", { who }, { quality: 80 });
}

// Flying as her (0.63.0): her own title, running and ejecting.
for (const faction of FACTIONS) {
  for (const stage of ["armoured", ...STAGES]) {
    const end = stage === "armoured" ? "" : `-${stage}`;
    for (const isWide of [false, true])
      job(`title-${isWide ? "wide-" : ""}her-${faction}${end}`, "title", {
        faction,
        stage,
        isWide,
        isHer: true,
      });
  }
  job(
    `pilot-her-${faction}-${PILOT_VERSION}`,
    "pilot",
    { who: `her-${faction}` },
    { quality: 80 }
  );
  job(
    `eject-her-${faction}-${PILOT_VERSION}`,
    "eject",
    { who: `her-${faction}` },
    { quality: 80 }
  );
}

for (const stage of STAGES)
  for (const faction of FACTIONS) {
    const who = `you-${faction}`;
    job(`title-${faction}-${stage}`, "title", {
      faction,
      stage,
      isWide: false,
    });
    job(`title-wide-${faction}-${stage}`, "title", {
      faction,
      stage,
      isWide: true,
    });
    for (const isLit of [false, true])
      job(
        `stage-${who}-${stage}-${isLit ? "on" : "off"}`,
        "stage",
        { who, stage, isLit },
        { isFaded: true }
      );
  }
for (const isWide of [false, true])
  for (const isLit of [false, true])
    for (const isHer of [false, true])
      job(
        `field-${isHer ? "her-" : ""}${isWide ? "wide-" : ""}${isLit ? "on" : "off"}`,
        "field",
        { isWide, isLit, isHer }
      );

// Looking a trophy over, all round: `trophy-vane`. Never shipped.
if (process.env.ART_OUT)
  for (const id of COMMANDERS)
    ["front", "side", "back"].forEach((side, i) =>
      job(`trophy-${id}-${side}`, "stage", {
        who: `you-${process.env.SIDE ?? "brass"}`,
        stage: process.env.STAGE ?? "armoured",
        trophy: id,
        isLit: true,
        yaw: [0.45, 1.7, 3.5][i],
      })
    );

// The same for a pilot: `person-you`.
if (process.env.ART_OUT)
  for (const who of ["you", "her", ...COMMANDERS]) {
    const side = process.env.SIDE;
    const see = (name, o) =>
      job(`person-${who}-${name}`, "person", { who, side, ...o });
    see("front", { yaw: -0.35 });
    see("side", { yaw: -1.5 });
    see("back", { yaw: 2.7 });
    see("run", { yaw: -1.2, p: 0.9, mode: "run" });
    see("face", { yaw: -0.5, crop: [5.95, 2.6] });
    see("facefront", { yaw: 0, crop: [5.95, 2.4] });
    see("faceside", { yaw: -1.57, crop: [5.95, 2.4] });
    see("chest", { yaw: 0.3, crop: [4.7, 2.8] });
  }

// And for a face: `look-juno-soft`.
if (process.env.ART_OUT)
  for (const who of ["juno", "cass", "kessra", "wren", "pell"])
    for (const [name, o] of Object.entries({
      near: { mood: "soft", yaw: -0.25, crop: [6.02, 0.95] },
      front: { mood: "soft" },
      turn: { mood: "soft", yaw: 0.55 },
      side: { mood: "soft", yaw: 1.5 },
      grin: { mood: "grin", yaw: -0.35 },
      smirk: { mood: "smirk", yaw: 0.3 },
      wink: { mood: "wink", yaw: -0.2 },
      worried: { mood: "worried", yaw: 0.25 },
      shy: { mood: "shy", yaw: -0.4 },
    }))
      job(`look-${who}-${name}`, "look", {
        who,
        detail: Number(process.env.DETAIL ?? 1.4),
        ...o,
      });

/** Fades a picture's edges to black, so it can sit anywhere on black. */
async function fadeEdges(png) {
  const { width: w, height: h } = await sharp(png).metadata();
  const mask = Buffer.from(
    `<svg width="${w}" height="${h}"><defs>
      <linearGradient id="x"><stop offset="0"/><stop offset=".1" stop-opacity="0"/><stop offset=".9" stop-opacity="0"/><stop offset="1"/></linearGradient>
      <linearGradient id="y" x2="0" y2="1"><stop offset="0"/><stop offset=".07" stop-opacity="0"/><stop offset=".86" stop-opacity="0"/><stop offset="1"/></linearGradient>
    </defs><rect width="100%" height="100%" fill="url(#x)"/><rect width="100%" height="100%" fill="url(#y)"/></svg>`
  );
  return sharp(png)
    .composite([{ input: mask }])
    .png()
    .toBuffer();
}

mkdirSync(out, { recursive: true });
const studio = await openStudio();
let bytes = 0;
for (const { name, shot, args, isFaded, quality = 74 } of jobs) {
  let png = await studio.shoot(shot, args);
  if (isFaded) png = await fadeEdges(png);
  const webp = await sharp(png).webp({ quality, effort: 6 }).toBuffer();
  writeFileSync(path.join(out, `${name}.webp`), webp);
  bytes += webp.length;
}
await studio.close();
console.log(`${jobs.length} pictures, ${(bytes / 1e6).toFixed(1)} MB`);
