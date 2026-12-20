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
// 0.73.0 adds a glow pass: a mech or Walker master is edited once more
// into glow-<name>, its light made intense at a few key places, and the
// cuts take glow-<name> wherever it has been painted.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import {
  COMMANDERS,
  DOOM_GLOW,
  DOOMS,
  DUEL_ANYONE,
  DUEL_STANCES,
  DUEL_YOU,
  GROWN,
  HER_IN_THE_SALT,
  KID,
  MARCH_DARK,
  MOODS,
  OPENING,
  OPENING_YOU,
  ORDER_LOOK,
  ORDERS,
  PILOT,
  SALT,
  SIDES,
  STAGES,
  STYLE,
  UNITS,
  YOU_BACK,
  YOUR_WALKER,
} from "./cast.mjs";
import { PAINTS } from "./paints.mjs";
import { keyGreen, powerDown, relight } from "./light.mjs";

/** ART_VERSION in components/hardpoint/art/art.ts. */
const VERSION = 6;
const PROJECT = "gentryriggen";
/** People; Walkers; card mechs and orders; repaints. One each, so each
 * kind of picture keeps one hand, and each has a quota of its own. */
const PAINTER = "gemini-nano-banana-3";
const ENGINEER = "gemini-3-pro-image";
const CARDS = "gemini-nano-banana-2.1";
const REPAINTER = "gemini-3.1-flash-image";
/** The glow pass (0.73.0): edits, on whichever of these has quota. */
const GLOWERS = [REPAINTER, CARDS];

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
  // A list of models takes turns, so one busy quota doesn't stall a run.
  const models = [model].flat();
  for (let attempt = 0; ; attempt++) {
    const url = `https://aiplatform.googleapis.com/v1/projects/${PROJECT}/locations/global/publishers/google/models/${models[attempt % models.length]}:generateContent`;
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
    if (process.env.PAINT_DEBUG)
      console.log(`retry ${attempt} ${model} ${res.status}`);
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
      prompt: `${side === "neutral" && s ? `${SAME("the same scene")} Change only its light colour and the setting.\n` : ""}Card art for a collectible card game, square, one clear dramatic moment readable at small size: ${text}. ${look}\n${ORDER_LOOK}`,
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

// How a Walker goes (0.72.0): each commander's and yours in the end
// scenes' poses, on the green screen, painted from the sheet and the
// stage picture so the view and the light match it.
const FALL_STAGES = ["standing", "armoured", "armed", "warlord"];
for (const [doom, body] of Object.entries(DOOMS)) {
  for (const id of Object.keys(COMMANDERS))
    master(`fall-${id}-${doom}`, {
      model: process.env.FALL_MODEL ?? ENGINEER,
      ar: "1:1",
      refs: [`ref-walker-${id}`],
      prompt: `${SAME("the same Walker mech, the same head, parts, proportions and light colour; only its pose changes")}\nIts pose, which must read clearly from far away: ${body}\n${DOOM_GLOW}\nPaint it full-body in three-quarter front view, ${STUDIO}.`,
    });
  for (const stage of FALL_STAGES)
    master(`you-fall-${stage}-${doom}`, {
      model: PAINTER,
      ar: "1:1",
      refs: ["ref-you"],
      prompt: `${SAME("the same Walker mech, the same head, smoked-glass visor band, legs and proportions; only its pose changes")} ${MAGENTA}\n${STAGES[stage]}\nIts pose, which must read clearly from far away: ${body}\n${DOOM_GLOW.replace("in its side's colour", "pure vivid magenta")}\nPaint it full-body in three-quarter front view, ${STUDIO}.`,
    });
}

// You, for the Hangar (0.72.0): a sheet each, then full-body.
for (const [body, pilot] of Object.entries(PILOT)) {
  master(`ref-pilot-${body}`, {
    model: REPAINTER,
    ar: "16:9",
    prompt: `${SHEET} A Walker pilot: ${pilot}. The face is never visible: the visor stays down.`,
  });
  master(`pilot-${body}`, {
    model: REPAINTER,
    ar: "3:4",
    refs: [`ref-pilot-${body}`],
    prompt: `${SAME("the same pilot, the same helmet, jacket, harness and boots")}\nPaint them standing full-body in three-quarter front view, relaxed and steady, helmet on with the visor down, one hand on the harness strap, ${STUDIO}.`,
  });
}

// The showdown (0.80.0): every pilot full-body, squared up, off a green
// screen. Theirs face left, yours faces right: they meet in the middle.
const DUSK =
  "Light: a low warm dusk key light from the front and a hard cool rim light from behind outlining the helmet, shoulders and arms; deep soft shadows. The whole figure in frame from the top of the helmet to the boots with a little space around it, the boots near the bottom. The background must be one perfectly flat solid pure green (#00FF00), no floor, no shadow, no gradient, no smoke, so the figure can be cut out";
const FACING = {
  left: "Their body is turned three-quarters to the viewer's LEFT: chest, helmet and boots face the left side of the frame, as if squaring up to someone standing off the left edge.",
  right:
    "Their body is turned three-quarters to the viewer's RIGHT: chest, helmet and boots face the right side of the frame, as if squaring up to someone standing off the right edge.",
};
for (const [id, c] of Object.entries(COMMANDERS))
  master(`duel-${id}`, {
    model: PAINTER,
    ar: "9:16",
    refs: [`ref-${id}`],
    prompt: `${SAME("the same person, the same helmet, hair, clothes and gear")}\nPaint them standing full-body before a duel, squared up to their opponent, grim and adult, a strong readable silhouette: ${DUEL_STANCES[id]}. ${FACING.left} The face is never visible: the helmet, visor or hood stays on. Their light seams and visor glow ${SIDES[c.side].light}.\n${DUSK}.`,
  });
for (const [body, pilot] of Object.entries(PILOT))
  master(`duel-you-${body}`, {
    model: PAINTER,
    ar: "9:16",
    refs: [`ref-pilot-${body}`, `pick-${body}`],
    prompt: `Use the attached pictures for the pilot: the same white helmet with the visor down, the same tailored white flight jacket, black under-suit, grey harness, dark trousers and boots, and cyan light seams; the second picture is how they look at their best. The pilot: ${pilot}. ${DUEL_YOU[body]}\nPaint them standing full-body before a duel, squared up to their opponent, grim and adult, a strong readable silhouette. ${FACING.right} The face is never visible: the visor stays down, dark smoked glass. Tasteful and fully clothed.\n${DUSK}.`,
  });
master("duel-anyone", {
  model: PAINTER,
  ar: "9:16",
  prompt: `Paint ${DUEL_ANYONE}, standing full-body before a duel, squared up to their opponent, grim and adult, a strong readable silhouette. ${FACING.left} The face is never visible: the visor stays down.\n${DUSK}.`,
});

// The home-screen icon (0.74.0, v6): Old Thunder's head, close. Cut by
// scripts/hardpoint-paint/icons.mjs.
master("icon", {
  model: ENGINEER,
  ar: "1:1",
  refs: ["ref-you"],
  prompt: `${SAME("the same Walker mech, the same compact armoured head with one wide band of dark smoked glass, and the same shoulder plates")}\nAn app icon: a tight, heroic close-up of the Walker's head and the tops of its shoulders, head-on and very slightly from below, the head filling the middle 70% of a square frame, centred, a bold readable silhouette even at a tiny size. Its visor band blazes with an intense, saturated, emissive bright cyan (#3fd8ff) light with a white-hot core and soft bloom, the brightest thing in the picture; thin cyan seams glow on the shoulder plates. Background: deep night-blue and plum darkness with a soft cyan haze behind the head, nothing else. Dramatic rim light.`,
});

// Who climbs in? (0.74.0): a hero portrait each for the first pick, then
// the glow pass on it.
const PICK_POSE = {
  her: "She is striking: tall, athletic and confident, with a curvy hourglass figure, full hips, a full bust, long legs and a narrow waist. Her suit is the reference's, tailored and sleek: a cropped fitted white flight jacket, half unzipped at the collar over a black fitted under-suit, the grey harness cinched snug at the waist, form-fitting dark flight trousers and tall boots. She stands in a relaxed contrapposto, weight on one hip, one gloved hand on her hip and the other resting lightly on the harness strap at her collarbone, head tilted, as if she has just caught the viewer looking. Her long glossy blonde ponytail flies out behind her in the downdraft.",
  him: "He is striking: tall, ruggedly handsome and confident, powerfully muscular, with broad shoulders, a strong chest, big arms and a narrow waist, a V-shaped build, masculine and rugged. His suit is the reference's, tailored and sleek: a fitted white flight jacket half unzipped at the collar over a black fitted under-suit, the grey harness cinched snug, form-fitting dark flight trousers and boots. He leans back against the Walker's shin with one boot crossed over the other, arms folded, head tilted, as if he has just caught the viewer looking.",
};
for (const [body, pilot] of Object.entries(PILOT)) {
  master(`pick-${body}`, {
    model: PAINTER,
    ar: "2:3",
    refs: [`ref-pilot-${body}`],
    prompt: `Use the attached reference for the pilot's helmet, colours and kit: the same white helmet with the visor down, white and black suit, grey harness and cyan light seams. Tailor the suit closer and sleeker than the reference: slim fitted panels, no bulky padding, no chest pouches. The pilot: ${pilot}.\nA striking hero portrait for a character select screen, like the cover of a premium game: the pilot from the knees up, in a slight low angle, three-quarter front view, the whole figure from the head to just below the knees filling a tall frame, the helmet in the upper third, nothing cut off at the top. ${PICK_POSE[body]} Glamorous, cool and magnetic, like a film star on a movie poster: the best-looking pilot in the fleet. Tasteful and fully clothed. The face is never visible: the visor stays down, a dark smoked glass with a thin cyan reflection across it.\nSetting: a vast dim Walker hangar at dusk, out of focus behind them: the huge armoured foot and shin of their Walker looming at one side, bay doors open on an orange sky, haze in the air. Light: glamorous cinematic lighting, a warm golden key light from the open doors sculpting the figure, a hard cyan rim light outlining the helmet, shoulders and hair, deep shadows. The lower fifth of the frame is darker and quiet.`,
  });
  master(`glow-pick-${body}`, {
    model: GLOWERS,
    ar: "2:3",
    refs: [`pick-${body}`],
    prompt:
      "Edit the attached picture; keep everything else identical: the same pilot, pose, framing, hangar and light, no new parts. Make the suit's light intense and vibrant at a few key places: the thin line across the visor, the light seams on the sleeves and shoulders, the lights on the gloves and the seams down the trousers. That light becomes a strong, saturated, emissive bright cyan (#3fd8ff), far brighter than in the attached picture, with a white-hot core and a soft bloom spilling onto the suit and the air; the brightest thing on the pilot. Everywhere else stays as it is.",
  });
}

// Where your Walker came from (0.72.0): each place wide, then the same
// place again for a tall screen; her, kneeling in the salt, dark and lit.
const BACK_LIT =
  "The background must be one perfectly flat solid pure green (#00FF00), no floor, no shadow, no gradient, so the figure can be cut out";
for (const [id, place] of Object.entries(SALT)) {
  master(`salt-${id}-wide`, {
    model: CARDS,
    ar: "16:9",
    size: "2K",
    prompt: `A cinematic painted film still, wide: ${place} No people in frame unless described.`,
  });
  master(`salt-${id}-tall`, {
    model: CARDS,
    ar: "9:16",
    size: "2K",
    refs: [`salt-${id}-wide`],
    prompt: `${SAME("the same place, the same light and the same things in it")}\nRecompose it as a tall cinematic film still for a phone screen: ${place}`,
  });
}
master("salt-her", {
  model: process.env.HER_MODEL ?? ENGINEER,
  ar: "1:1",
  refs: ["ref-you", "you-stage-armoured"],
  prompt: `${SAME("the same Walker mech as in the second picture, the same head, smoked-glass visor band, parts and proportions")}\n${HER_IN_THE_SALT}\nPaint it full-body in three-quarter front view, the whole machine in frame with space around it, its knee and foot near the bottom. ${BACK_LIT}.`,
});
master("salt-her-lit", {
  model: REPAINTER,
  ar: "1:1",
  refs: ["salt-her"],
  prompt: `Keep everything in the attached picture identical: the same mech, pose, framing, plates and the flat pure green (#00FF00) background. Change only its light: its smoked-glass visor band now glows warm amber (#ffa64d) from within, a soft amber core glows in its chest, and thin amber light lines glow faintly along its plate seams, casting a little amber light on the nearby plates.`,
});

// The opening (0.87.0): the war, 02:14 and twenty years on. Places wide,
// then tall from the wide; the places with you in them once per body; you
// from behind off a green screen, to stand before her in the cavern.
const FILM = "A cinematic painted film still";
/** Places take turns on whichever painter has quota. */
const PLACE_PAINTERS = [CARDS, REPAINTER, PAINTER];
const wideTall = (name, place, refs = []) => {
  master(`${name}-wide`, {
    model: refs.length ? PAINTER : PLACE_PAINTERS,
    ar: "16:9",
    size: "2K",
    refs,
    prompt: `${refs.length ? `${SAME("the same machine design as in the attached reference")}\n` : ""}${FILM}, wide: ${place}`,
  });
  master(`${name}-tall`, {
    model: refs.length ? PAINTER : PLACE_PAINTERS,
    ar: "9:16",
    size: "2K",
    refs: [`${name}-wide`, ...refs],
    prompt: `${SAME("the same place, the same light and the same things and people in it")}\nRecompose it as a tall cinematic film still for a phone screen, keeping every person in it: ${place}`,
  });
};
for (const [id, place] of Object.entries(OPENING))
  wideTall(`opening-${id}`, place);
for (const isWide of [true, false]) {
  const end = isWide ? "wide" : "tall";
  master(`opening-march-dark-${end}`, {
    model: [ENGINEER, REPAINTER],
    ar: isWide ? "16:9" : "9:16",
    refs: [`opening-march-${end}`],
    prompt: MARCH_DARK,
  });
}
for (const body of Object.keys(PILOT))
  for (const [id, place] of Object.entries(OPENING_YOU)) {
    const isKid = ["fog", "road", "knelt"].includes(id);
    const you = isKid ? KID[body] : GROWN[body];
    const refs = id === "knelt" ? ["ref-you"] : [];
    wideTall(`opening-${id}-${body}`, place.replace("{you}", you), refs);
  }
for (const body of Object.keys(PILOT))
  master(`opening-you-back-${body}`, {
    model: PAINTER,
    ar: "1:1",
    prompt: `Paint ${GROWN[body]}. ${YOU_BACK} ${BACK_LIT}.`,
  });

// The glow (0.73.0): a mech's or a Walker's light, intense where it
// matters. An edit of the master, so nothing else in it changes.
const HOT_SPOTS =
  "at three to five key places only: the visor or eye lights, the core in the chest, the shoulder seams, the weapon's emitter or muzzle, and one main armour seam";
const glow = (colour, where = HOT_SPOTS) =>
  `Edit the attached picture; keep everything else identical: the same machine, pose, framing, setting, daylight and pale ceramic armour, no new parts. Make its light intense and vibrant ${where}: the light becomes a strong, saturated, emissive ${colour}, far brighter than in the attached picture: blazing with a white-hot core, a real glow and soft bloom spilling onto the armour and the air around it, like a seam of molten light against pale ceramic; the brightest thing in the picture. Everywhere else stays restrained and unlit: colour used sparingly, but with intense vibrancy where it matters.`;
const KEEP_GREEN =
  "\nThe background stays one perfectly flat solid pure green (#00FF00), no glow or haze on it, no floor, no shadow.";
const glowOf = (from, prompt) =>
  master(`glow-${from}`, { model: GLOWERS, ar: "1:1", refs: [from], prompt });

/** Where a mech's own light already is: it stays, and burns brightest. */
const GLOW_FIRST = {
  bulwark:
    "the chevron of light on the shield, which keeps its exact shape and place on the pale shield and burns brightest of all",
  cathedral: "the tall lit windows, which burn brightest of all",
  grudge: "the caged core in its chest, which burns brightest of all",
  ripsaw:
    "the furnace between the saws, which burns brightest of all; the armour round it stays pale ceramic, not tinted",
  decoy: "its body of shimmering light, which stays a hologram",
};
const first = (id) =>
  GLOW_FIRST[id] ? ` The first hot spot is ${GLOW_FIRST[id]}.` : "";
for (const [id, [side]] of Object.entries(UNITS)) {
  if (side !== "neutral")
    glowOf(`unit-${id}`, glow(SIDES[side].light) + first(id));
  else {
    glowOf(`unit-${id}`, glow("brilliant white"));
    for (const s of SIDE_IDS) glowOf(`unit-${id}-${s}`, glow(SIDES[s].light));
  }
}
for (const [paintId, p] of Object.entries(PAINTS)) {
  const side = paintId.split("-")[0];
  for (const [id, [unitSide]] of Object.entries(UNITS))
    if (unitSide === side || unitSide === "neutral")
      glowOf(
        `paint-${id}--${paintId}`,
        glow(p.neon ?? SIDES[side].light) +
          first(id) +
          " Keep the armour's paint colours exactly as they are."
      );
}
for (const [id, c] of Object.entries(COMMANDERS)) {
  glowOf(`arena-${id}`, glow(SIDES[c.side].light));
  glowOf(`stage-${id}`, glow(SIDES[c.side].light) + KEEP_GREEN);
}
// Portraits whose visor read flat beside the others; defeated stays dim.
// (Wren angry kept her own: every edit turned her dark suit to ceramic.)
for (const id of ["okoro", "vane", "wren"])
  for (const mood of ["smug", "gloat", "angry", "rattled"]) {
    if (id === "wren" && mood === "angry") continue;
    const from = `face-${id}-${mood}`;
    master(`glow-${from}`, {
      model: GLOWERS,
      ar: "4:5",
      refs: [from],
      prompt: glow(
        SIDES[COMMANDERS[id].side].light,
        "in the visor and at one or two small seams on the gear only, keeping the mood's light (steady, bright, blazing or flickering)"
      )
        .replace("machine, pose", "person, pose")
        .replace(
          "and pale ceramic armour",
          "and the colours of the clothes and armour"
        ),
    });
  }

const YOUR_SPOTS = {
  wreck:
    "at two places only, still weak but saturated: a flicker in the core of the chest and a faint line in the visor band",
  standing:
    "at two or three places only: the core in the chest, the visor band and one shoulder seam",
};
for (const stage of Object.keys(STAGES)) {
  const light = glow("pure vivid magenta (#ff00ff)", YOUR_SPOTS[stage]);
  glowOf(`you-arena-${stage}`, light);
  glowOf(`you-stage-${stage}`, light + KEEP_GREEN);
  for (const body of Object.keys(PILOT))
    for (const shape of ["tall", "wide"]) {
      const from = `you-title-${stage}-${body}-${shape}`;
      master(`glow-${from}`, {
        model: GLOWERS,
        ar: shape === "tall" ? "9:16" : "4:3",
        refs: [from],
        prompt: `${light} The pilot stays exactly as painted.`,
      });
    }
}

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

for (const doom of Object.keys(DOOMS)) {
  for (const id of Object.keys(COMMANDERS))
    cut(`fall-${id}-${doom}`, `fall-${id}-${doom}`, 1040, 1120, {
      isKeyed: true,
    });
  for (const side of SIDE_IDS)
    for (const stage of FALL_STAGES) {
      const end = stage === "armoured" ? "" : `-${stage}`;
      cut(
        `fall-you-${side}${end}-${doom}`,
        `you-fall-${stage}-${doom}`,
        1040,
        1120,
        { light: SIDES[side].hex, isKeyed: true }
      );
    }
}
for (const body of Object.keys(PILOT))
  cut(`hangar-pilot-${body}-2`, `pilot-${body}`, 900, 1200, { isKeyed: true });
// The showdown's pilots (0.80.0); another player's in each side's light.
for (const id of Object.keys(COMMANDERS))
  cut(`duel-${id}`, `duel-${id}`, 720, 1280, { isKeyed: true });
// Painted facing the wrong way, so mirrored: yours must face right.
const DUEL_FLOP = new Set(["duel-you-him-2"]);
for (const body of Object.keys(PILOT))
  cut(`duel-you-${body}-2`, `duel-you-${body}`, 720, 1280, {
    isKeyed: true,
    isFlopped: DUEL_FLOP.has(`duel-you-${body}-2`),
  });
for (const side of SIDE_IDS)
  cut(`duel-anyone-${side}`, "duel-anyone", 720, 1280, {
    isKeyed: true,
    light: SIDES[side].hex,
  });
for (const body of Object.keys(PILOT))
  cut(`pick-${body}-3`, `pick-${body}`, 960, 1440, { position: "north" });
for (const id of Object.keys(SALT)) {
  cut(`salt-${id}-wide`, `salt-${id}-wide`, 1920, 1080, { quality: 70 });
  cut(`salt-${id}-tall`, `salt-${id}-tall`, 1080, 1920, { quality: 70 });
}
cut("salt-her", "salt-her", 1040, 1040, { isKeyed: true });
for (const id of [...Object.keys(OPENING), "march-dark"]) {
  cut(`opening-${id}-wide`, `opening-${id}-wide`, 1920, 1080, { quality: 70 });
  cut(`opening-${id}-tall`, `opening-${id}-tall`, 1080, 1920, { quality: 70 });
}
for (const body of Object.keys(PILOT)) {
  for (const id of Object.keys(OPENING_YOU)) {
    const name = `opening-${id}-${body}`;
    cut(`${name}-wide`, `${name}-wide`, 1920, 1080, { quality: 70 });
    cut(`${name}-tall`, `${name}-tall`, 1080, 1920, { quality: 70 });
  }
  cut(`opening-you-back-${body}`, `opening-you-back-${body}`, 1040, 1040, {
    isKeyed: true,
  });
}

cut("salt-her-lit", "salt-her-lit", 1040, 1040, { isKeyed: true });

async function cutAll() {
  mkdirSync(OUT, { recursive: true });
  mkdirSync(GROUNDS_OUT, { recursive: true });
  let count = 0;
  for (const c of cuts) {
    // The glow pass's edit, where it has been painted.
    const from = existsSync(fileOf(`glow-${c.from}`))
      ? `glow-${c.from}`
      : c.from;
    if (!(wanted(c.from) || wanted(from)) || !existsSync(fileOf(from)))
      continue;
    let png = await sharp(fileOf(from))
      .resize(c.w, c.h, {
        fit: "cover",
        position: c.position ?? (c.isKeyed ? "centre" : "attention"),
      })
      .png()
      .toBuffer();
    if (c.isKeyed) png = await keyGreen(png);
    if (c.isFlopped) png = await sharp(png).flop().png().toBuffer();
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
