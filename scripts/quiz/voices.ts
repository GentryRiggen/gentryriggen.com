import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import {
  CAST,
  castName,
  folderOf,
  isVoiceId,
  VOICE_IDS,
  type VoiceId,
} from "@/lib/quiz/voice/cast";
import { fileName, pack, unpack, type ClipList } from "@/lib/quiz/voice/clips";
import { finished, writeM4a } from "./voice/audio";
import { check } from "./voice/check";
import { fetchModel } from "./voice/fetch";
import { kokoro, RATE, type Spoken } from "./voice/kokoro";
import { spokenLines, type Line } from "./voice/lines";
import { readingOf, type Reading } from "./voice/sounds";

// Records Dunno's voices, on this computer and for nothing:
//   node scripts/quiz/run.mjs voices                what is missing or changed
//   node scripts/quiz/run.mjs voices --check        and listens to every new clip
//   node scripts/quiz/run.mjs voices --only man     one of them
//   node scripts/quiz/run.mjs voices --first 200    a few, to try something out
//
// Run it whenever something Dunno says has changed (the test in
// lib/quiz/voice/__tests__ says so), and commit public/dunno-voice and
// lib/quiz/voice/*.json. It needs a Mac, for afconvert, and `npm ci` in
// functions/quiz. The model is fetched the first time: voice/fetch.ts.
// Nothing it makes is ever played out loud.

/**
 * How fast, as Kokoro counts it, slower for what a child reads back. The same
 * for both: he speaks her way (`like` in cast.ts).
 */
const PACE: Record<VoiceId, { said: number; passage: number }> = {
  woman: { said: 0.8, passage: 0.7 },
  man: { said: 0.8, passage: 0.7 },
};
/**
 * Sentences that came out as other words, and at another pace didn't: "Pip hit
 * his bone". --check finds them.
 */
const RETAKES: Record<VoiceId, Record<string, number>> = {
  woman: {
    "Pip hid his bone in a sock.": 0.74,
    "Wood is good at floating.": 0.74,
    "Clocks are odd.": 0.7,
    "Act it out.": 0.9,
    "sing to its pups": 0.9,
    "In the key.": 0.9,
    "2 each.": 0.9,
    "2 tens.": 0.9,
    "Which card do you want there?": 0.9,
    "Next it pecks a hole.": 0.9,
    "a cook and his hat": 0.9,
    "It says, unlocked the door.": 0.9,
  },
  man: {
    "unlocked the door": 0.65,
    "It says, unlocked the door.": 0.65,
    "Lay the ropes side by side.": 0.65,
    "Shed starts like shell.": 0.9,
    "Sleeping in space takes some special tricks.": 0.9,
    "Start at 5 and count up until you say 8.": 0.7,
    "People picked spots for their towns the same way.": 0.7,
    soaked: 0.74,
    chat: 0.9,
    "3 ponds with 5 frogs each": 0.9,
    "5 ponds with 5 frogs each": 0.9,
    "3 ponds with 5 frogs each.": 0.9,
    "What does abandoned mean?": 0.7,
    "Draw a line, and write the start time at one end.": 0.7,
    "Which town got to noon first?": 0.7,
    "What do you see?": 1,
    "6 cents.": 0.9,
    "Sick does.": 0.9,
    "Nest does.": 0.9,
    "It is E and E.": 0.74,
    "Heat does.": 0.74,
    "S and H start it.": 0.86,
    "It goes pop, pop, pop in the pot.": 0.9,
    "C, A, N comes first.": 0.9,
    "rearranged the kitchen": 0.7,
    "It says, rearranged the kitchen.": 0.7,
    "This animal is black and white, and it can make a big stink.": 0.9,
    cross: 0.9,
    "Fox stamps his feet.": 0.9,
    "It would be a good day for a picnic.": 0.9,
    "How did Old Grist change from summer to fall?": 0.7,
    "Who knew all along how it would go?": 0.9,
  },
};
/**
 * A word or two that no pace puts right: "Plop!" was "glob". So he says this
 * first, in one breath, and it is cut off again. It ends in a comma, as the cut
 * is made in the quiet there.
 */
const SAID_AFTER: Record<VoiceId, Record<string, string>> = {
  woman: {
    "Soap does.": "Look,",
    "Can a fourth of one cake be more than a half of another cake?": "It is,",
    "2 and 2.": "It is,",
    "8 take away 4": "It was,",
    "8 take away 4.": "It was,",
    "6 apples.": "It is,",
    "six sixths": "That is,",
    "seven sixths": "That is,",
    "in a fish": "It is,",
    fish: "It is,",
    "Ruff!": "It goes,",
    "Sick does.": "Look,",
  },
  man: {
    "Plop!": "It goes,",
  },
};
const BITS_A_SECOND = 20_000;
/** Raise it when audio.ts makes something else of the same voice. */
const MIX = 1;

const root = process.cwd();
const listOf = (id: VoiceId) => join(root, `lib/quiz/voice/${id}.json`);

function readList(id: VoiceId): ClipList {
  try {
    return JSON.parse(readFileSync(listOf(id), "utf8")) as ClipList;
  } catch {
    return { often: [], clips: {} };
  }
}

function writeList(id: VoiceId, clips: Record<string, string>, lines: Line[]) {
  const often = lines.filter((line) => line.isOften).map(({ key }) => key);
  const sorted = Object.entries(clips).sort(([a], [b]) => (a < b ? -1 : 1));
  const list: ClipList = { often, clips: Object.fromEntries(sorted) };
  writeFileSync(listOf(id), `${JSON.stringify(list, null, 2)}\n`);
}

/** Where there is the least to hear between two sounds, in samples. */
function quietest({ samples, starts }: Spoken, from: number, to: number) {
  const step = RATE / 100;
  const end = starts[to] * RATE;
  let best = { at: Math.round(end), sum: Infinity };
  for (let at = Math.round(starts[from] * RATE); at + step <= end; at += step) {
    const sum = samples
      .subarray(at, at + step)
      .reduce((total, each) => total + each * each, 0);
    if (sum <= best.sum) best = { at, sum };
  }
  return best.at;
}

async function record(id: VoiceId, lines: Line[]) {
  const { kokoro: who, like } = CAST[id];
  const voice = castName(id);
  const folder = join(root, "public", folderOf(id));
  mkdirSync(folder, { recursive: true });
  const { reader, say } = await kokoro(who, 1, like);
  const old = readList(id).clips;
  const clips: Record<string, string> = {};
  const unsure = new Map<string, string>();
  let made = 0;
  for (const line of lines) {
    const first = SAID_AFTER[id][line.text];
    let reading: Reading;
    try {
      reading = await readingOf(line.text, reader);
      if (first) {
        const whole = await readingOf(`${first} ${line.text}`, reader);
        const own = whole.starts.slice(-reading.starts.length);
        reading = { ...whole, starts: own };
      }
    } catch (error) {
      throw new Error(`"${line.text}" (${line.from})`, { cause: error });
    }
    const { sounds, starts } = reading;
    for (const word of reading.unsure) unsure.set(word, line.text);
    const pace =
      RETAKES[id][line.text] ?? PACE[id][line.isPassage ? "passage" : "said"];
    const take = createHash("sha256")
      .update([voice, sounds, pace, BITS_A_SECOND, MIX].join("|"))
      .digest("hex")
      .slice(0, 5);
    const file = join(folder, fileName(line.key, take));
    const known = old[line.key];
    if (known && unpack(known).take === take && existsSync(file)) {
      clips[line.key] = known;
      continue;
    }
    const spoken = await say(sounds, pace);
    // A sound is one letter here, but some are two to a computer.
    const at = starts.map((start) => Array.from(sounds.slice(0, start)).length);
    // From the comma before it, or from the beginning.
    const cut = first ? quietest(spoken, at[0] - 2, at[0]) : 0;
    const clip = finished(spoken.samples.slice(cut), RATE);
    writeM4a(clip.samples, RATE, file, BITS_A_SECOND);
    clips[line.key] = pack(
      take,
      clip.samples.length / RATE,
      at.map((sound) =>
        Math.max(0, spoken.starts[sound] - cut / RATE - clip.from)
      )
    );
    made += 1;
    if (made % 100 === 0) {
      // Kept as it goes, so that one that is stopped carries on.
      writeList(id, { ...old, ...clips }, lines);
      console.log(`${id}: ${made} recorded`);
    }
  }
  writeList(id, clips, lines);
  const wanted = new Set(
    Object.entries(clips).map(([key, clip]) => fileName(key, unpack(clip).take))
  );
  const all = readdirSync(folder);
  const extra = all.filter((name) => !wanted.has(name));
  for (const name of extra) rmSync(join(folder, name));
  const bytes = Array.from(wanted).reduce(
    (sum, name) => sum + statSync(join(folder, name)).size,
    0
  );
  const seconds = Object.values(clips).reduce(
    (sum, clip) => sum + unpack(clip).seconds,
    0
  );
  console.log(
    `${id} (${voice}): ${wanted.size} clips, ${(bytes / 1e6).toFixed(1)} MB, ${Math.round(seconds / 60)} minutes. ${made} new, ${extra.length} gone.`
  );
  if (made > 0 && unsure.size > 0) {
    console.log("Worth a listen, as they are guessed or have two ways:");
    for (const [word, text] of unsure) console.log(`  ${word}: ${text}`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const only = args[args.indexOf("--only") + 1];
  const ids = args.includes("--only") ? [only] : VOICE_IDS;
  if (!ids.every(isVoiceId)) throw new Error(`Which? ${VOICE_IDS.join(", ")}`);
  const most = Number(args[args.indexOf("--first") + 1]);
  const lines = spokenLines().slice(
    0,
    args.includes("--first") ? most : undefined
  );
  await fetchModel(
    ids.flatMap((id) => [CAST[id].kokoro, CAST[id].like?.kokoro ?? []].flat())
  );
  for (const id of ids) await record(id, lines);
  if (args.includes("--check")) {
    for (const id of ids) await check(id, lines, readList(id).clips);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
