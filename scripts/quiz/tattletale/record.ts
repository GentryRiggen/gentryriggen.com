import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { ALOUD } from "@/lib/tattletale/round";
import { countId, type LineId, LINES } from "@/lib/tattletale/voice/lines";
import { numberWord, type Speaker } from "@/lib/tattletale/voice/script";
import { finished, loudness } from "../voice/audio";
import { samplesOf } from "../voice/listen";
import { pieces, trimmed } from "./cut";

// Gran and the house, made up from descriptions by an open model on this Mac
// (README.md says whose, and what it may be used for). Everything that makes
// them sound like themselves is here, so a line added later sounds the same.

const MODEL = "maya-research/maya1@b1b9b38ca9decbfcfd6c98ea93dd502bfd0f9572";
const WHO: Record<Speaker, string> = {
  gran: "Female, in her 70s with a British accent, a sweet grandmother. Low pitch, warm timbre",
  house:
    "Female storyteller in her 40s with an American accent. Low pitch, warm smooth timbre",
};
/** How it is said, and how high that usually is, in Hz. */
const MANNERS = {
  gentle: { how: "slow pacing, gentle tone", pitch: 165 },
  fond: {
    how: "slow pacing, affectionate tone at medium intensity",
    pitch: 172,
  },
  stern: {
    how: "conversational pacing, stern firm tone at medium intensity",
    pitch: 152,
  },
  glad: {
    how: "conversational pacing, delighted tone at high intensity",
    pitch: 178,
  },
  /** Up the stairs, and a good deal higher than she talks. */
  calling: {
    how: "slow pacing, playful sing-song tone at medium intensity",
    pitch: 205,
  },
  /** The house, which has seen it all. */
  telling: {
    how: "conversational pacing, dry amused tone at medium intensity",
    pitch: 137,
  },
} as const;
type Manner = keyof typeof MANNERS;

/** Gran, by cue, or by line where one is said another way; or she is gentle. */
const MANNER: Record<string, Manner> = {
  "clue-wrong": "stern",
  "clue-many": "stern",
  "clue-moved": "stern",
  "clue-again": "stern",
  "clue-again-3": "fond",
  "clue-door": "stern",
  "clue-prints": "stern",
  "clue-place": "stern",
  "clue-dog": "fond",
  "clue-stir": "stern",
  "clue-giggle": "fond",
  "clue-giggle-2": "stern",
  "use-water": "fond",
  "use-hug": "fond",
  "use-plump": "fond",
  "use-dress": "fond",
  "use-bin": "stern",
  "use-spin": "glad",
  "use-rock": "fond",
  "use-play-1": "glad",
  "hello-1": "stern",
  "hello-3": "stern",
  "hello-4": "stern",
  "aside-4": "stern",
  "aside-8": "fond",
  "hurry-1": "stern",
  "hurry-3": "glad",
  // Aboard the boat.
  "clue-feet": "stern",
  whee: "glad",
  "use-try": "glad",
  "use-feed": "fond",
  ready: "glad",
  call: "calling",
  fooled: "fond",
  doubt: "stern",
  gasp: "glad",
  tag: "glad",
  secret: "fond",
  caught: "fond",
  "caught-2": "glad",
  kettle: "fond",
  home: "glad",
};

/** The small sounds people make. What is on the screen has none of them. */
const SOUNDS: Record<LineId, string> = {
  "use-sit-1": "<sigh> Oh, my knees.",
  "use-hug-2": "You've put on weight, bear. <chuckle>",
  "clue-giggle-3": "Aha! Somebody's ticklish. <chuckle>",
  "fooled-2": "Oh, that was clever. <chuckle>",
  "gasp-1": "<gasp> There you are!",
};

/** Another go at a line that came out wrong: any other number. */
const SEEDS: Record<LineId, number> = {
  "clue-prints-1": 11,
  "clue-wrong-1": 11,
  "use-switch-1": 11,
  "use-water-1": 11,
  "use-dust-1": 12,
  "use-play-1": 11,
  "aside-8": 11,
  "call-1": 11,
  "gasp-2": 11,
  "lost-2": 11,
  "net-type-1": 11,
};
const SEED = 197;
const TEMP = 0.5;
const TAKES = 8;
export const RATE = 24_000;

/** The last five: one person counting, so one reading, cut up. */
const COUNT = Array.from({ length: ALOUD }, (_, i) => ALOUD - i);
const COUNTED = COUNT.map(numberWord).join(", ");

const here = join(process.cwd(), "scripts/quiz/tattletale");
const TAKEN = join(here, "takes.json");
const PYTHON = join(homedir(), ".cache/tattletale-voice/venv/bin/python3");
/** No network, and nothing written but to the temporary folder. */
const SANDBOX = `(version 1)(allow default)(deny network*)(deny file-write*)
(allow file-write* (subpath "/private/tmp") (subpath "/private/var/folders")
(subpath "/dev"))`;

interface Job {
  id: string;
  text: string;
  as: string;
  seed: number;
  takes: number;
  temp: number;
}

/** What speak.py measures of a take. */
interface Measured {
  done: boolean;
  pitch: number;
  range: number;
  seconds: number;
  pause: number;
  last: number;
  jump: number;
  print: number[];
}

/** The take kept of each line, and how she sounds in it. */
interface Kept {
  asked: string;
  take: number;
  pitch: number;
  alike: number;
  heard: string;
}

const spoken = (text: string) => text.replace(/<[^>]*>/g, "").trim();

/** What sounds the same, as Whisper likes to write it. */
const SAME: readonly [RegExp, string][] = [
  [/\balright\b/g, "all right"],
  [/\bcolour\b/g, "color"],
  [/\bflower\b/g, "flour"],
  [/\bcoco\b/g, "cocoa"],
  [/\b0\b/g, "zero"],
  [/\btheatre\b/g, "theater"],
  [/\bwhe+\b/g, "whee"],
  [/\b(aye|i),? (aye|i)\b/g, "aye aye"],
];
/** As letters only, and numbers as words: how it is spelled doesn't matter. */
export const letters = (text: string) =>
  SAME.reduce(
    (said, [heard, meant]) => said.replace(heard, meant),
    text.toLowerCase()
  )
    .replace(/\d+/g, (each) => numberWord(Number(each)))
    .replace(/[^a-z]/g, "");

const whoOf = (id: string): Speaker => LINES[id]?.who ?? "gran";
const mannerOf = (id: string): Manner =>
  whoOf(id) === "house"
    ? "telling"
    : (MANNER[id] ?? MANNER[id.replace(/-\d+$/, "")] ?? "gentle");

const jobOf = (id: string, text: string, takes = TAKES): Job => ({
  id,
  text,
  as: `${WHO[whoOf(id)]}, ${MANNERS[mannerOf(id)].how}.`,
  seed: SEEDS[id] ?? SEED,
  takes,
  temp: TEMP,
});
const askedBy = (job: Job) => [MODEL, ...Object.values(job)].join("|");

function jobs(): Job[] {
  return [
    jobOf("count", `${COUNTED[0].toUpperCase()}${COUNTED.slice(1)}.`, 12),
    ...Object.entries(LINES)
      .filter(([id]) => !/^count-\d/.test(id))
      .map(([id, { say }]) => jobOf(id, SOUNDS[id] ?? say)),
  ];
}

const semitones = (a: number, b: number) => 12 * Math.log2(a / b);

/** The higher the better: herself, at her usual height, lively, in no rush. */
function worth(job: Job, take: Measured, alike: number): number {
  const usual = MANNERS[mannerOf(job.id)].pitch;
  const off = Math.abs(semitones(take.pitch, usual));
  const time = 0.5 + spoken(job.text).length * 0.075;
  const long = take.seconds - Math.max(0, take.pause - 0.5);
  const isSpoilt = !take.done || take.last > 0.05 || alike < 0.88 || off > 3;
  return (
    (alike - 0.9) * 20 -
    off * 0.35 +
    Math.min(take.range, 12) * 0.08 -
    (Math.abs(long - time) / time) * 1.5 -
    (take.jump > 1 ? 0.5 : 0) -
    (isSpoilt ? 10 : 0)
  );
}

const takes = (): Record<string, Kept> =>
  existsSync(TAKEN) ? JSON.parse(readFileSync(TAKEN, "utf8")) : {};

/** A name for the take in use, of every line recorded so far. */
export function takesInUse(): Map<LineId, string> {
  const kept = takes();
  const names = new Map<LineId, string>();
  for (const job of jobs()) {
    const mine = kept[job.id];
    if (mine?.asked !== askedBy(job)) continue;
    const ids = job.id === "count" ? COUNT.map(countId) : [job.id];
    for (const id of ids) names.set(id, `${mine.asked}|${mine.take}`);
  }
  return names;
}

/** Records what `isWanted`; each clip is handed over as it is done. */
export async function record(
  isWanted: (ids: LineId[]) => boolean,
  hear: (samples: Float32Array) => Promise<string>,
  keep: (id: LineId, samples: Float32Array, name: string) => void
): Promise<void> {
  const todo = jobs().filter(({ id }) =>
    isWanted(id === "count" ? COUNT.map(countId) : [id])
  );
  if (todo.length === 0) return;
  if (!existsSync(PYTHON)) {
    throw new Error("No voices yet: bash scripts/quiz/tattletale/setup.sh");
  }
  // Kept by what was asked, so one that was stopped goes on where it was.
  const folderOf = (job: Job) => {
    const name = createHash("sha256").update(askedBy(job)).digest("hex");
    return join(tmpdir(), "tattletale-gran", name.slice(0, 16));
  };
  const missing = todo.filter(
    (job) => !existsSync(join(folderOf(job), `${job.id}.json`))
  );
  if (missing.length > 0) {
    console.log(`${missing.length} of ${todo.length} lines still to be made`);
    const list = join(tmpdir(), "tattletale-gran", "jobs.json");
    for (const job of missing) mkdirSync(folderOf(job), { recursive: true });
    writeFileSync(
      list,
      JSON.stringify(missing.map((job) => ({ ...job, to: folderOf(job) })))
    );
    const { status } = spawnSync(
      "/usr/bin/nice",
      [
        ...["-n", "20", "/usr/bin/sandbox-exec", "-p", SANDBOX],
        ...[PYTHON, "-I", join(here, "speak.py"), list],
      ],
      { stdio: ["ignore", "inherit", "inherit"] }
    );
    if (status !== 0) throw new Error("speak.py stopped");
  }
  const prints: Record<Speaker, number[]> = JSON.parse(
    readFileSync(join(here, "prints.json"), "utf8")
  );
  const kept = takes();
  for (const job of todo) {
    const folder = folderOf(job);
    const her = prints[whoOf(job.id)];
    const made = (
      JSON.parse(
        readFileSync(join(folder, `${job.id}.json`), "utf8")
      ) as (Measured | null)[]
    )
      .flatMap((take, nth) => {
        if (!take) return [];
        const alike = take.print.reduce((sum, v, i) => sum + v * her[i], 0);
        return [{ take, nth, alike, worth: worth(job, take, alike) }];
      })
      .sort((a, b) => b.worth - a.worth);
    const wanted = letters(spoken(job.text));
    const tried: string[] = [];
    let isKept = false;
    // The best first; the next only if that one said something else.
    for (const { take, nth, alike } of made) {
      const raw = samplesOf(join(folder, `${job.id}-${nth}.wav`), RATE);
      const whole = finished(trimmed(raw, RATE), RATE).samples;
      const parts = job.id === "count" ? pieces(whole, RATE, ALOUD) : [whole];
      if (!parts || parts.some(({ length }) => length < RATE * 0.2)) continue;
      const heard = await hear(samplesOf(join(folder, `${job.id}-${nth}.wav`)));
      tried.push(heard);
      const got = letters(heard);
      // A chuckle may be heard as a word or two more.
      const isSaid = /</.test(job.text) ? got.includes(wanted) : got === wanted;
      if (!isSaid) continue;
      const asked = askedBy(job);
      parts.forEach((samples, i) =>
        keep(
          job.id === "count" ? countId(COUNT[i]) : job.id,
          samples,
          `${asked}|${nth}`
        )
      );
      kept[job.id] = {
        asked,
        take: nth,
        pitch: take.pitch,
        alike: Math.round(alike * 100) / 100,
        heard,
      };
      writeFileSync(TAKEN, `${JSON.stringify(kept, null, 2)}\n`);
      console.log(
        [
          job.id.padEnd(16),
          mannerOf(job.id).padEnd(8),
          `take ${nth}`,
          `${take.pitch.toFixed(0)} Hz`,
          `alike ${alike.toFixed(2)}`,
          `${(whole.length / RATE).toFixed(1)} s`,
          `${loudness(whole, RATE).toFixed(1)} LUFS`,
          `heard "${heard}"`,
          tried.length > 1 ? `after ${tried.length - 1} others` : "",
        ].join("  ")
      );
      isKept = true;
      break;
    }
    if (!isKept)
      console.log(`${job.id}: NONE. ${job.text} -> ${tried.join(" / ")}`);
  }
}
