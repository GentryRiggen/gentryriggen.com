/**
 * The Arabia's whole story from the side, with the earth cut open: how the
 * tree caught her in 1856, how she sank into the mud, and how the river
 * moved away and left her under a farm by 1987 (README, "The dig"). Pure,
 * and a function of the time alone, so it can be dragged back and forth.
 * Every length in metres: y = 0 the farm field's ground, z going away from
 * us behind the cut, x forward along her.
 *
 * Known: a hidden tree went through her hull, she was on the bottom in
 * minutes, everybody got ashore; the next morning only her chimneys and
 * pilothouse showed, and in days the river had taken those; mud and sand
 * filled in over her, the channel moved half a mile, and in 1987 she lay
 * 45 ft under a cornfield. How fast the rest went is ours, and the screen
 * says so.
 */
export const FROM_YEAR = 1856;
export const TO_YEAR = 1987;

/** Her keel under the field at last: 45 ft down to her deck and hold. */
export const BURIED_M = 14;
/** Her keel on the river bed when she sank. */
const BED_1856 = -7.4;
const WATER = -2.5;
/** Her keel while she floats: 4 ½ ft of water. */
const AFLOAT = WATER - 1.37;
/** Her keel the next morning: the river up to her pilothouse. */
const MORNING = -12.9;
/** The bed of the river's channel, wherever it wanders. */
const CHANNEL = -7;

const smooth = (v: number) => {
  const u = Math.min(1, Math.max(0, v));
  return u * u * (3 - 2 * u);
};
const span = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

// The strike, in seconds from the start.
/** She meets the tree, and it has stopped her. */
export const STRIKE_S = 5;
const COMES_MS = 6.2;
const RUNS_M = 10.4;
export const STOPS_S = STRIKE_S + (2 * RUNS_M) / COMES_MS;
/** The tree's broken end before she comes, hidden under the river. */
const TIP: readonly [number, number] = [14.8, -2.95];
/** Its foot in the river bed (drawn at this size of the snag's own). */
export const TREE_SCALE = 0.8;
export const TREE_FOOT: readonly [number, number] = [29.05, -6.95];
/** Where it ends up in her own frame: up through her foredeck. */
const TIP_IN_HER: readonly [number, number] = [18.6, 5.5];

/** The years start their own count (`tale`) here; hers in the mud runs slow
 *  enough to watch. */
const TALE_AT = 11;
const SLOW = 1.35;
const SLOW_TO = 11;
const taleAt = (t: number) => {
  const u = t - TALE_AT;
  if (u <= 3) return u;
  const slow = 3 + (u - 3) / SLOW;
  return slow <= SLOW_TO ? slow : SLOW_TO + (u - whenIn(SLOW_TO));
};
const whenIn = (tale: number) => {
  if (tale <= 3) return tale;
  const slow = 3 + (Math.min(tale, SLOW_TO) - 3) * SLOW;
  return slow + Math.max(0, tale - SLOW_TO);
};
/** When (s) a moment of the years' own count comes. */
export const whenTale = (tale: number) => TALE_AT + whenIn(tale);
const TALE_S = 25;
/** The whole of it, in seconds. */
export const YEARS_S = whenTale(TALE_S);

export interface YearsNow {
  year: number;
  /** The years' own count: below 0 while she still steams. */
  tale: number;
  /** Her middle along the river, and her keel (m). */
  shipX: number;
  shipY: number;
  /** The tree's broken end (x, y), and how far it goes with her (0 to 1). */
  tip: readonly [number, number];
  held: number;
  /** Her bow cut open for us to see in (0 to 1). */
  cut: number;
  /** The river in her hold (0 to 1). */
  fill: number;
  /** How much of her upper decks the river has taken (0 to 1), and how far
   *  the pieces have gone. */
  worn: number;
  swept: number;
  /** The river bed over her, rising to the field (m). */
  bed: number;
  /** The river's water (m), and its near and far banks (z). */
  water: number;
  near: number;
  far: number;
  /** 0 to 1: grass, then the farm, then its corn. */
  green: number;
  farm: number;
  corn: number;
  /** The camera close by her bow, and its way up over the field (0 to 1). */
  close: number;
  rise: number;
}

/** Her middle along the river: steaming, then stopped by the tree. */
function shipXAt(t: number): number {
  if (t <= STRIKE_S) return -RUNS_M - COMES_MS * (STRIKE_S - t);
  if (t >= STOPS_S) return 0;
  const left = (STOPS_S - t) / (STOPS_S - STRIKE_S);
  return -RUNS_M * left * left;
}

/** Mud comes down in floods: a layer, a rest, a layer. */
function layers(t: number, a: number, b: number): number {
  const N = 6;
  const u = Math.min(1, Math.max(0, (t - a) / (b - a))) * N;
  const n = Math.min(N - 1, Math.floor(u));
  return (n + smooth((u - n) / 0.72)) / N;
}

/** Everything at `t` seconds in. */
export function yearsAt(time: number): YearsNow {
  const at = Math.min(YEARS_S, Math.max(0, time));
  const t = taleAt(at);
  // The river took her top decks in days: then the years fly.
  const year =
    t < 7.2
      ? FROM_YEAR
      : t >= TALE_S
        ? TO_YEAR
        : Math.min(
            TO_YEAR,
            Math.round(
              FROM_YEAR +
                (TO_YEAR - FROM_YEAR) * span(t, 6.6, TALE_S - 4.5) ** 1.05
            )
          );
  const shipX = shipXAt(at);
  const shipY =
    AFLOAT +
    (BED_1856 - AFLOAT) * span(at, 8.4, 11.6) +
    (MORNING - BED_1856) * span(t, 2.2, 4.9) +
    (-BURIED_M - MORNING) * span(t, 6, 10.5);
  const rear = span(at, STRIKE_S + 1, STOPS_S + 0.5);
  return {
    year,
    tale: t,
    shipX,
    shipY,
    tip: [
      TIP[0] + (shipX + TIP_IN_HER[0] - TIP[0]) * rear,
      TIP[1] + (shipY + TIP_IN_HER[1] - TIP[1]) * rear,
    ],
    held: span(at, STOPS_S - 1, 11.6),
    cut: span(at, 1.8, 3.6) * (1 - span(t, 2.4, 3.6)),
    fill: span(at, 6.2, 11),
    worn: span(t, 5.5, 7.2),
    swept: span(t, 5.5, 9.5),
    bed: BED_1856 + 0.5 + (-1.2 - (BED_1856 + 0.5)) * layers(t, 6.6, 11.2),
    water: WATER,
    // Our bank grows out into the river first; then all of it wanders off.
    near: 40 - 95 * span(t, 9, 11.6) - 235 * span(t, 10.8, 16.4),
    far: -95 - 330 * span(t, 9.8, 16.4),
    green: span(t, 12, 15.5),
    farm: span(t, 15, 18),
    corn: span(t, 17, 20.5),
    close: 1 - span(at, 9.4, 12.6),
    rise: span(t, 19.5, TALE_S - 0.4),
  };
}

/** The land's height at z, `d` the river's banks cut into it. */
export function landAt(now: YearsNow, z: number): number {
  const near = smooth((z - now.near) / 18);
  const far = smooth((now.far - z) / 18);
  // Mud and sand lie along our bank; the channel past them stays deep.
  const out = smooth((now.near - z - 42) / 34);
  const bed = now.bed + (Math.min(now.bed, CHANNEL) - now.bed) * out;
  return bed * (1 - Math.max(near, far));
}

/** What is said, from `t` on. */
export const YEARS_WORDS: readonly { t: number; words: string }[] = [
  { t: 0, words: "1856. A big tree is hiding under the muddy water…" },
  { t: 2.6, words: "Here comes the Arabia. Nobody can see the tree!" },
  { t: STRIKE_S, words: "CRUNCH! It goes right through her. She's stuck!" },
  { t: 7.6, words: "The river pours in through the hole. Down she goes." },
  {
    t: whenTale(0.2),
    words: "She's on the river bottom. Everybody got safely ashore.",
  },
  {
    t: whenTale(2.6),
    words:
      "She sinks into the soft mud. Next morning, only her chimneys and pilothouse show.",
  },
  {
    t: whenTale(5.5),
    words: "The river pulls her top decks apart and carries them away.",
  },
  {
    t: whenTale(7.6),
    words: "Mud and sand settle on top of her, layer after layer.",
  },
  { t: whenTale(9.9), words: "Look! The whole river is moving away!" },
  { t: whenTale(13), words: "Grass grows where the water was." },
  {
    t: whenTale(16.5),
    words: "Now it's a farm. Nobody can see her any more.",
  },
  {
    t: whenTale(20.5),
    words: "1987. Just a cornfield. Where did she go?",
  },
];
export function yearsWords(t: number): string {
  let out = YEARS_WORDS[0].words;
  for (const w of YEARS_WORDS) if (t >= w.t) out = w.words;
  return out;
}
