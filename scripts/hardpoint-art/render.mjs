// Renders all of Hardpoint's pictures into public/hardpoint/art/<version>:
//   node scripts/hardpoint-art/render.mjs [only]
// `only` is a start of a file name ("unit-", "face-brix"). Needs a GPU.
// Changed pictures are cached by URL: raise ART_VERSION in
// components/hardpoint/art/art.ts and VERSION here together.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { openStudio } from "./studio.mjs";

const VERSION = 1;
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, `../../public/hardpoint/art/${VERSION}`);
const only = process.argv[2] ?? "";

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
    rim: "#86e000",
  },
  "rattlers-paint-candy": {
    armour: 0x4a1290,
    second: 0x260a4a,
    neon: "#ff3dc8",
    rim: "#b026ff",
    gloss: true,
  },
  "rattlers-prestige-trophy": {
    armour: 0xd79a1c,
    second: 0x7a5510,
    neon: "#ffc21a",
    rim: "#ff9d00",
    gloss: true,
  },
  "quiet-paint-bone": {
    armour: 0xc9c2b2,
    second: 0x5f5a50,
    neon: "#ff1f4a",
    rim: "#ff0a3a",
  },
  "quiet-paint-ember": {
    armour: 0x2a201c,
    second: 0x3b2a22,
    neon: "#ff7a1a",
    rim: "#ff5200",
  },
  "quiet-prestige-moonless": {
    armour: 0x08090b,
    second: 0x101216,
    neon: "#dbe6f5",
    rim: "#8d9db5",
    gloss: true,
  },
  "overwatch-paint-night": {
    armour: 0x20344e,
    second: 0x131f30,
    neon: "#20e6ff",
    rim: "#00b4e6",
  },
  "overwatch-paint-redteam": {
    armour: 0xa81c1c,
    second: 0x4a0f0f,
    neon: "#ffffff",
    rim: "#ff3434",
  },
  "overwatch-prestige-blackops": {
    armour: 0x0b0c0f,
    second: 0x15171c,
    neon: "#ffc93d",
    rim: "#e0a010",
    gloss: true,
  },
};

const jobs = [];
const job = (name, shot, args, o = {}) =>
  name.startsWith(only) && jobs.push({ name, shot, args, ...o });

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
  job(`arena-${id}`, "arena", { who: id }, { quality: 72 });
for (const faction of FACTIONS)
  for (const stage of ["armoured", ...STAGES])
    job(
      `arena-you-${faction}${stage === "armoured" ? "" : `-${stage}`}`,
      "arena",
      { who: `you-${faction}`, stage },
      { quality: 72 }
    );
for (const id of COMMANDERS)
  for (const mood of MOODS) job(`face-${id}-${mood}`, "face", { id, mood });
for (const faction of FACTIONS) {
  job(`title-${faction}`, "title", { faction, isWide: false });
  job(`title-wide-${faction}`, "title", { faction, isWide: true });
}
for (const who of [...COMMANDERS, ...FACTIONS.map((f) => `you-${f}`)]) {
  job(`stage-${who}-off`, "stage", { who, isLit: false }, { isFaded: true });
  job(`stage-${who}-on`, "stage", { who, isLit: true }, { isFaded: true });
  job(`pilot-${who}`, "pilot", { who }, { quality: 80 });
  job(`eject-${who}`, "eject", { who }, { quality: 80 });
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
    job(`field${isWide ? "-wide" : ""}-${isLit ? "on" : "off"}`, "field", {
      isWide,
      isLit,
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
for (const { name, shot, args, isFaded, quality = 78 } of jobs) {
  let png = await studio.shoot(shot, args);
  if (isFaded) png = await fadeEdges(png);
  const webp = await sharp(png).webp({ quality, effort: 6 }).toBuffer();
  writeFileSync(path.join(out, `${name}.webp`), webp);
  bytes += webp.length;
}
await studio.close();
console.log(`${jobs.length} pictures, ${(bytes / 1e6).toFixed(1)} MB`);
