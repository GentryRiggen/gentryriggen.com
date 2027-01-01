import { type Note, sing, swung, type Voice, type Written } from "./notes";
import { BARS, type SectionId, SECTIONS } from "./tune";

/**
 * Who plays what, bar by bar. Everything in a hunt is one piece in layers, and
 * `heat` (0: she is far off, 1: she is leaning over you) says which are in.
 * They all sit on the same beat and the same chords, so any of them may come
 * in or drop out at any beat without a seam.
 */

/** What is going on, as far as the band cares. */
export type Moment =
  | "off"
  | "title"
  | "plan"
  | "count"
  | "hunt"
  | "chase"
  | "tell"
  | "won"
  | "lost";

/** What was dealt for one time through a section, so no two are the same. */
export interface Hand {
  /** Whose tune it is. */
  lead: number;
  /** When the vibraphone answers. */
  comp: number;
  /** How the bass walks. */
  walk: number;
  /** What the strings nag. */
  nag: number;
}

export interface Where {
  moment: Moment;
  section: SectionId;
  /** 0 to 7. */
  bar: number;
  /** How many sections have gone by. */
  turn: number;
  heat: number;
  /** While she counts: 0 to 1, up to "ready or not". */
  climb: number;
  hand: Hand;
  /** Semitones up. */
  key: number;
  bpm: number;
  swing: number;
}

/** How much of a layer there is at this heat: none below `from`. */
export const into = (heat: number, from: number, wide = 0.14): number =>
  Math.max(0, Math.min(1, (heat - from) / wide));
/** The other way: gone above `to`. */
const until = (heat: number, to: number, wide = 0.1): number =>
  Math.max(0, Math.min(1, (to - heat) / wide));

type Hit = readonly [eighth: number, loud: number, which?: number];

class Page {
  readonly notes: Note[] = [];
  constructor(private readonly w: Where) {}

  hit(voice: Voice, hits: readonly Hit[], much: number, long = 0.5): void {
    if (much < 0.06) return;
    for (const [e, loud, which] of hits)
      this.notes.push({
        voice,
        at: swung(e, this.w.swing),
        midi: which ?? 0,
        long,
        loud: loud * much,
      });
  }
  /** Straight sixteenths and the like: beats, not eighths. */
  put(
    voice: Voice,
    beat: number,
    midi: number,
    long: number,
    loud: number,
    way?: Note["way"]
  ): void {
    if (loud < 0.05) return;
    this.notes.push({
      voice,
      at: beat,
      midi: midi + this.w.key,
      long,
      loud,
      way,
    });
  }
  sing(
    bar: Written,
    voice: Voice,
    loud: number,
    more: { up?: number; way?: Note["way"]; short?: number } = {}
  ): void {
    if (loud < 0.05) return;
    this.notes.push(
      ...sing(bar, voice, loud, this.w.swing, {
        ...more,
        up: (more.up ?? 0) + this.w.key,
      })
    );
  }
}

// ---- The parts

const ground = (w: Where) => SECTIONS[w.section].ground[w.bar];
const tune = (w: Where) => SECTIONS[w.section].tune[w.bar];
const nextRoot = (w: Where) =>
  SECTIONS[w.section].ground[(w.bar + 1) % BARS].walk[0];

/** Two notes a bar, and now and then a toe before the next. */
function bassTwo(p: Page, w: Where, loud: number): void {
  const { walk } = ground(w);
  p.put("bass", 0, walk[0], 1.5, loud, w.hand.walk === 1 ? "scoop" : undefined);
  const isLate = w.hand.walk === 2 && w.bar % 2 === 1;
  p.put("bass", isLate ? 1 + w.swing : 2, walk[2], 1.2, loud * 0.9);
  const near = nextRoot(w);
  if ((w.bar + w.hand.walk) % 2 === 1)
    p.put("bass", 3 + w.swing, near + (near > 40 ? -1 : 1), 0.3, loud * 0.72);
}
/** One on every beat. */
function bassWalk(p: Page, w: Where, loud: number): void {
  const { walk } = ground(w);
  walk.forEach((n, i) => p.put("bass", i, n, 0.92, loud * (i % 2 ? 0.94 : 1)));
  if (w.bar % 4 === 3 || w.hand.walk === 2)
    p.put("bass", 1 + w.swing, walk[1], 0.2, loud * 0.5);
}
/** The same with its knees up. */
function bassDrive(p: Page, w: Where, loud: number): void {
  const { walk } = ground(w);
  walk.forEach((n, i) => {
    p.put("bass", i, n, 0.5, loud);
    p.put("bass", i + w.swing, n, 0.22, loud * 0.62);
  });
}
/** From here on everybody is on the one note, and creeps up with it. */
const STUCK_AT = 0.88;
/** Nose to nose: it can't leave the one note alone. */
const STUCK = [38, 38, 41, 38, 44, 38, 43, 38];
function bassStuck(p: Page, w: Where, loud: number): void {
  const up = w.bar % 4;
  STUCK.forEach((n, i) =>
    p.put("bass", i / 2, n + up, 0.36, loud * (i % 2 ? 0.8 : 1))
  );
}

const COMPS: readonly (readonly Hit[])[] = [
  [
    [0, 0.8],
    [3, 1],
  ],
  [
    [3, 1],
    [7, 0.85],
  ],
  [[1, 1]],
  [
    [3, 1],
    [5, 0.7],
  ],
];
/** The vibraphone, answering. */
function comp(p: Page, w: Where, loud: number, long = 1.6): void {
  const { chords } = ground(w);
  for (const [e, much] of COMPS[w.hand.comp % COMPS.length]) {
    const chord = chords[e < 4 ? 0 : 1];
    chord.forEach((n, i) =>
      // A hair apart, as two hands are.
      p.put("vibes", swung(e, w.swing) + i * 0.012, n, long, loud * much)
    );
  }
}
/** Plucked violins on the off beats: tip, toe. */
function tiptoe(p: Page, w: Where, loud: number): void {
  const { chords } = ground(w);
  for (const e of [1, 3, 5, 7]) {
    const chord = chords[e < 4 ? 0 : 1];
    const top = chord[chord.length - 1 - ((e >> 1) % 2)];
    p.put(
      "pizz",
      swung(e, w.swing),
      top + 12,
      0.4,
      loud * (e % 4 === 3 ? 1 : 0.7)
    );
  }
}
/** The playground taunt, over and over, as steps from the fifth: a third down
 * (3), a step up (1), home (0). */
const NAG: readonly (readonly number[])[] = [
  [0, 0, 3, 0, 1, 0, 3, 5],
  [5, 3, 0, 1, 0, 3, 0, 3],
  [0, 1, 0, 3, 0, 1, 0, 5],
];
function nag(p: Page, w: Where, loud: number): void {
  const { root, chords } = ground(w);
  const has = (up: number) =>
    chords[0].some((n) => (n - root + 120) % 12 === up);
  const isMinor = has(3);
  const fifth = has(6) && !has(7) ? 6 : 7;
  let top = root + fifth;
  while (top < 65) top += 12;
  // Bent to whatever it is on: in a major bar it is the real thing.
  const steps: Record<number, number> = {
    0: 0,
    1: isMinor ? 1 : 2,
    3: (isMinor ? 3 : 4) - fifth,
    5: -fifth,
  };
  NAG[w.hand.nag % NAG.length].forEach((d, i) =>
    p.put(
      "pizz",
      swung(i, w.swing),
      top + steps[d],
      0.36,
      loud * (i % 4 === 0 ? 1 : i % 2 ? 0.72 : 0.84)
    )
  );
}
/** Up, up, up: a step higher every beat. */
function climbing(p: Page, w: Where, loud: number, bones: number): void {
  const from = 62 + (w.bar % 4);
  for (let b = 0; b < 4; b += 1)
    for (let i = 0; i < 4; i += 1) {
      const n = from + b * 3 + [0, 1, 3, 1][i];
      p.put("pizz", b + i / 4, n, 0.2, loud * (i === 0 ? 1 : 0.66));
      if (i === 0 || i === 2)
        p.put("xylo", b + i / 4, n + 12, 0.2, bones * (i === 0 ? 1 : 0.7));
    }
}
/** Running feet: up the bar's own chord and round again. */
function running(p: Page, w: Where, loud: number, bones: number): void {
  const { chords } = ground(w);
  for (let b = 0; b < 4; b += 1) {
    const chord = chords[b < 2 ? 0 : 1];
    for (let i = 0; i < 4; i += 1) {
      const n = chord[(b + i) % chord.length] + 12;
      p.put("pizz", b + i / 4, n, 0.2, loud * (i === 0 ? 1 : 0.66));
      if (i === 0) p.put("xylo", b, n, 0.2, bones);
    }
  }
}
/** A long low note that creeps up a step a bar. */
function creeping(p: Page, w: Where, loud: number): void {
  p.put("reed", 0, 57 + (w.heat < STUCK_AT ? w.bar : w.bar % 4), 3.7, loud);
}
function shiver(p: Page, w: Where, loud: number): void {
  if (loud < 0.05) return;
  if (w.moment === "hunt" && w.heat >= STUCK_AT) {
    for (const half of [0, 1])
      for (const n of [65, 74])
        p.put("trem", half * 2, n + (w.bar % 4), 1.95, loud);
    return;
  }
  const { chords } = ground(w);
  for (const half of [0, 1]) {
    const chord = chords[half];
    p.put("trem", half * 2, chord[chord.length - 1] + 12, 1.95, loud);
    p.put("trem", half * 2, chord[1] + 12, 1.95, loud * 0.8);
  }
}

const SNAPS: readonly Hit[] = [
  [2, 1, 0],
  [6, 1, 1],
];
const BRUSH: readonly Hit[] = [
  [0, 0.42, 0],
  [2, 0.8, 2],
  [3, 0.36, 1],
  [4, 0.42, 0],
  [6, 0.86, 3],
  [7, 0.42, 1],
];
/** Spang, a-lang. */
const RIDE: readonly Hit[] = [
  [0, 0.8, 1],
  [2, 1, 2],
  [3, 0.55, 0],
  [4, 0.8, 1],
  [6, 1, 2],
  [7, 0.55, 0],
];
const TRAIN: readonly Hit[] = [
  [0, 0.5, 0],
  [1, 0.45, 1],
  [2, 1, 4],
  [3, 0.5, 1],
  [4, 0.5, 0],
  [5, 0.45, 1],
  [6, 1, 5],
  [7, 0.62, 3],
];
const ALL4: readonly Hit[] = [
  [0, 1],
  [2, 0.8, 1],
  [4, 0.95],
  [6, 0.8, 1],
];
/** The tall clock: on one and three, then every beat, then twice that. */
function clock(p: Page, w: Where, fast: 1 | 2 | 4, loud: number): void {
  const n = fast === 1 ? 2 : fast === 2 ? 4 : 8;
  for (let i = 0; i < n; i += 1)
    p.notes.push({
      voice: "clock",
      at: (i * 4) / n,
      midi: i % 2,
      long: 0.1,
      loud: loud * (n === 8 && i % 2 ? 0.7 : 1),
    });
}
/** A little something into the next section. */
function fill(p: Page, w: Where, loud: number): void {
  if (w.bar !== BARS - 1 || loud < 0.05) return;
  p.hit(
    "tom",
    [
      [5, 0.7, 1],
      [6, 0.9, 1],
      [7, 1, 0],
    ],
    loud
  );
}

// ---- The moments

/**
 * The full tune, played properly: the one place where nothing else is going
 * on. Seven sections before it comes round, a different front man each time.
 */
export const TITLE: readonly SectionId[] = [
  "theme",
  "theme",
  "bridge",
  "theme",
  "gossip",
  "bridge",
  "theme",
];
function title(p: Page, w: Where): void {
  const n = w.turn % TITLE.length;
  const line = tune(w);
  const isGossip = w.section === "gossip";
  if (isGossip) {
    gossip(p, w, 0.75);
    return;
  }
  if (n === 0 && w.bar < 4) bassTwo(p, w, 0.85);
  else bassWalk(p, w, 0.82);
  p.hit("snap", SNAPS, 0.85);
  clock(p, w, 1, 0.3);
  const isFull = n > 0;
  p.hit("stir", [[0, 0.4]], n === 0 && w.bar < 4 ? 0 : 1, 3.6);
  p.hit("brush", BRUSH, isFull ? 0.62 : w.bar >= 4 ? 0.45 : 0);
  p.hit("ride", RIDE, isFull ? 0.42 : 0, 1);
  p.hit("kick", [[0, 0.5]], isFull ? 1 : 0);
  p.hit("hat", SNAPS, 0.4);
  comp(p, w, 0.34);
  fill(p, w, isFull ? 0.55 : 0.3);
  if (n === 0) p.sing(line, "reed", 0.72);
  else if (n === 1) {
    p.sing(line, "horn", 0.72, { way: "scoop" });
    tiptoe(p, w, 0.4);
  } else if (n === 2) {
    p.sing(line, "horn", 0.66, { way: "scoop" });
  } else if (n === 3) {
    p.sing(line, "pizz", 0.8);
    p.sing(line, "vibes", 0.5);
    if (w.bar % 2 === 1)
      p.hit(
        "wood",
        [
          [3, 0.7, 0],
          [4, 0.8, 1],
        ],
        0.8
      );
  } else if (n === 5) {
    p.sing(line, "reed", 0.66);
    tiptoe(p, w, 0.34);
  } else {
    p.sing(line, "horn", 0.72, { way: "scoop" });
    p.sing(line, "reed", 0.5, { up: -12 });
    tiptoe(p, w, 0.45);
    if (w.bar === 7) p.hit("splash", [[4, 0.6]], 1, 2);
  }
}
/** Stop, start: the vibraphone asks and the strings answer. */
function gossip(p: Page, w: Where, much: number): void {
  const line = tune(w);
  const { walk } = ground(w);
  const isAsking = w.bar % 2 === 0;
  p.put("bass", 0, walk[0], 0.9, 0.95 * much);
  if (w.bar >= 4) p.put("bass", 2, walk[2], 0.8, 0.8 * much);
  p.put("bass", 3 + w.swing, nextRoot(w) + 1, 0.3, 0.6 * much);
  p.hit("snap", SNAPS, 1.05 * much);
  p.hit("kick", [[0, 0.6]], much);
  p.hit("hat", SNAPS, 0.5 * much);
  if (isAsking) p.sing(line, "vibes", 0.78 * much);
  else p.sing(line, "pizz", 0.95 * much);
  if (!isAsking) p.hit("wood", [[7, 0.5, 0]], much);
}

/** Nobody is looking yet: have a good look round. */
function plan(p: Page, w: Where): void {
  bassTwo(p, w, 0.68);
  p.hit("stir", [[0, 0.42]], 1, 3.6);
  p.hit("hat", SNAPS, 0.35);
  if (w.hand.comp % 2) tiptoe(p, w, 0.4);
  else comp(p, w, 0.34, 2.2);
  const isMine = w.bar % 4 < 2 || w.turn % 3 === 2;
  const voices: readonly Voice[] = ["reed", "vibes", "pizz"];
  if (isMine) p.sing(tune(w), voices[w.hand.lead % 3], 0.55);
}

/** She is counting. It can only go up. */
function count(p: Page, w: Where): void {
  const { climb } = w;
  const rung = Math.min(12, Math.floor(climb * 12.99));
  const isHome = w.bar % 4 < 2;
  // A: the note that wants to be somewhere else.
  p.put("bass", 0, isHome ? 38 : 33, 0.8, 0.8);
  p.put("bass", 2, 45, 0.8, 0.74);
  const ring = until(climb, 0.62, 0.2) * 0.4;
  for (const n of isHome ? [57, 62, 64] : [55, 58, 61])
    p.put("vibes", w.swing + 1, n, 2, ring);
  if (climb > 0.45) {
    p.put("bass", 1, isHome ? 38 : 33, 0.5, 0.6);
    p.put("bass", 3, 45, 0.5, 0.6);
  }
  p.hit("snap", SNAPS, 0.9);
  clock(p, w, climb > 0.5 ? 2 : 1, 0.6);
  // The taunt's own rhythm, tapped on one string, a step higher each time.
  const beatOut: readonly Hit[] = [
    [0, 1],
    [2, 0.9],
    [3, 0.8],
    [6, 1],
    [7, 0.8],
  ];
  for (const [e, much] of beatOut)
    p.put("pizz", swung(e, w.swing), 57 + rung, 0.36, much * 0.8);
  if (climb > 0.3)
    for (const e of [1, 4, 5])
      p.put("pizz", swung(e, w.swing), 64 + rung, 0.3, 0.5);
  p.hit("hat", SNAPS, 0.6);
  p.hit("stir", [[0, 0.45]], until(climb, 0.5, 0.3), 3.6);
  p.hit("brush", BRUSH, 0.4 + into(climb, 0.15) * 0.35);
  p.hit(
    "kick",
    climb > 0.6
      ? ALL4
      : [
          [0, 0.7],
          [4, 0.6],
        ],
    into(climb, 0.3)
  );
  if (climb > 0.45) p.put("trem", 0, 64 + rung, 3.9, 0.2 + climb * 0.35);
  if (climb < 0.55 && w.bar % 4 < 2)
    p.sing(SECTIONS.theme.tune[w.bar % 4], "vibes", 0.5);
  if (climb > 0.62) p.put("reed", 0, 57 + rung, 3.6, 0.45);
  if (climb > 0.78)
    for (let i = 0; i < 16; i += 1)
      p.hit("brush", [[i / 2, 0.3 + (i / 16) * 0.3, i % 2]], 1);
}

/** She is looking for you. */
function hunt(p: Page, w: Where): void {
  const h = w.heat;
  const { hand } = w;
  // The bass is always there, and always says how it is going.
  if (h < 0.36) bassTwo(p, w, 0.86);
  else if (h < 0.7) bassWalk(p, w, 0.86);
  else if (h < STUCK_AT) bassDrive(p, w, 0.9);
  else bassStuck(p, w, 0.96);

  p.hit("snap", SNAPS, h < 0.7 ? 0.95 : 0.7);
  p.hit(
    "clap",
    [
      [2, 0.7, 0],
      [6, 0.8, 1],
    ],
    into(h, 0.66) * 0.7
  );
  clock(p, w, h < 0.42 ? 1 : h < 0.84 ? 2 : 4, 0.5 + h * 0.4);

  // Next door: brushes, and feet on the off beat.
  p.hit("stir", [[0, 0.42]], into(h, 0.16) * until(h, 0.8), 3.6);
  p.hit("hat", SNAPS, into(h, 0.2) * 0.7);
  p.hit("brush", h < 0.7 ? BRUSH : TRAIN, into(h, 0.26) * (0.6 + h * 0.4));
  if (h < 0.46) tiptoe(p, w, into(h, 0.24) * 0.62);

  // Your room: the drums mean it, and the strings start to nag.
  p.hit(
    "kick",
    h < 0.66
      ? [
          [0, 0.8],
          [4, 0.7],
        ]
      : ALL4,
    into(h, 0.38)
  );
  p.hit("ride", RIDE, into(h, 0.46) * until(h, 0.9) * 0.62, 1);
  if (h >= 0.46 && h < 0.74) nag(p, w, 0.5 + into(h, 0.46) * 0.35);
  creeping(p, w, into(h, 0.52, 0.2) * 0.5);
  if (h > 0.5 && h < 0.86 && w.bar % 2 === hand.comp % 2) {
    const chord = ground(w).chords[0];
    for (const n of chord.slice(-2))
      p.put("horn", 1 + w.swing, n + 12, 0.3, into(h, 0.5) * 0.5);
  }

  // On top of you: nothing left but up.
  climbing(p, w, h < 0.74 ? 0 : 0.55 + into(h, 0.74) * 0.3, into(h, 0.8) * 0.5);
  shiver(p, w, into(h, 0.66, 0.3) * 0.75);
  p.hit(
    "tom",
    [
      [0, 1, 0],
      [1, 0.5, 0],
      [2, 0.7, 1],
      [4, 1, 0],
      [5, 0.5, 0],
      [6, 0.7, 1],
      [7, 0.6, 0],
    ],
    into(h, 0.72) * 0.62
  );

  // And while she is far off, somebody hums it.
  const calm = until(h, 0.5, 0.18);
  if (w.section === "gossip") {
    const isAsking = w.bar % 2 === 0;
    p.sing(tune(w), isAsking ? "vibes" : "pizz", calm * 0.62);
    return;
  }
  comp(p, w, until(h, 0.72) * 0.34);
  const phrase = Math.floor(w.bar / 2);
  const isSung = [
    [true, false, true, false],
    [false, true, false, true],
    [true, true, false, true],
    [false, false, true, true],
  ][hand.lead % 4][phrase];
  if (!isSung) return;
  const voices: readonly Voice[] = ["reed", "vibes", "horn", "vibes"];
  const voice = voices[(hand.lead + w.turn) % 4];
  p.sing(tune(w), voice, calm * 0.6, { way: "scoop" });
}

/** Run! */
function chase(p: Page, w: Where): void {
  const h = w.heat;
  bassDrive(p, w, 0.92);
  p.hit("brush", TRAIN, 0.95);
  p.hit("kick", ALL4, 0.95);
  p.hit("ride", RIDE, 0.55, 1);
  p.hit(
    "clap",
    [
      [2, 0.9, 0],
      [6, 1, 1],
    ],
    0.75
  );
  p.hit("snap", SNAPS, 0.6);
  clock(p, w, 2, 0.5);
  for (const e of [1, 3, 5, 7]) {
    const chord = ground(w).chords[e < 4 ? 0 : 1];
    for (const n of chord.slice(-2))
      p.put("pizz", swung(e, w.swing), n + 12, 0.28, 0.55);
  }
  shiver(p, w, 0.22 + h * 0.3);
  fill(p, w, 1);
  if (w.bar === 0) p.hit("splash", [[0, 0.8]], 1, 2);
  const line = tune(w);
  if (w.section === "gossip") {
    const isAsking = w.bar % 2 === 0;
    p.sing(line, isAsking ? "horn" : "reed", 0.85);
    p.sing(line, "xylo", 0.6);
    return;
  }
  if (w.section === "bridge") {
    p.sing(line, "reed", 0.85);
    running(p, w, 0.5, 0.4);
    return;
  }
  p.sing(line, "horn", 0.8, { way: "scoop" });
  p.sing(line, "reed", 0.75);
  p.sing(line, "xylo", 0.5);
}

/** The house is telling on you, and does most of the talking. */
function tell(p: Page, w: Where): void {
  const g = SECTIONS.theme.ground[4 + (w.bar % 4)];
  p.put("bass", 0, g.walk[0], 1.8, 0.72);
  p.put("bass", 2, g.walk[2], 1.3, 0.6);
  g.chords.forEach((chord, half) =>
    chord.forEach((n, i) =>
      p.put("vibes", half * 2 + i * 0.05, n, 2, 0.32 - half * 0.06)
    )
  );
  p.hit("stir", [[0, 0.4]], 1, 3.6);
  clock(p, w, 1, 0.45);
  if (w.bar % 4 === 3)
    p.sing(
      [
        [3, 69, 1],
        [4, 74, 2],
      ],
      "pizz",
      0.45
    );
}

/** The taunt, with the curtains open. */
function won(p: Page, w: Where): void {
  const line = tune(w);
  bassWalk(p, w, 0.84);
  p.hit("snap", SNAPS, 0.9);
  p.hit("clap", SNAPS, 0.35);
  p.hit("brush", BRUSH, 0.75);
  p.hit("ride", RIDE, 0.5, 1);
  p.hit(
    "kick",
    [
      [0, 0.7],
      [4, 0.6],
    ],
    0.9
  );
  comp(p, w, 0.34);
  fill(p, w, 0.6);
  const n = w.turn % 4;
  if (n === 0 || n === 3) {
    p.sing(line, "horn", 0.74, { way: "scoop" });
    p.sing(line, "reed", 0.6);
  } else if (n === 1) {
    p.sing(line, "vibes", 0.62);
    p.sing(line, "pizz", 0.6);
  } else p.sing(line, "reed", 0.7);
  if (n !== 1) tiptoe(p, w, 0.42);
  if (w.bar === 0 && w.turn > 0) p.hit("splash", [[0, 0.5]], 1, 2);
}

/** Oh well. Hands in pockets, kicking a stone. */
function lost(p: Page, w: Where): void {
  bassTwo(p, w, 0.8);
  p.hit("snap", SNAPS, 0.7);
  p.hit("stir", [[0, 0.45]], 1, 3.6);
  p.hit("hat", SNAPS, 0.4);
  comp(p, w, 0.36, 2);
  const line = tune(w);
  if (w.turn % 2 === 0) p.sing(line, "reed", 0.62, { up: -12 });
  else {
    p.sing(line, "vibes", 0.5);
    tiptoe(p, w, 0.3);
  }
}

const PLAYS: Record<Exclude<Moment, "off">, (p: Page, w: Where) => void> = {
  title,
  plan,
  count,
  hunt,
  chase,
  tell,
  won,
  lost,
};

/** One bar, everybody's notes, in no order. */
export function barOf(w: Where): Note[] {
  if (w.moment === "off") return [];
  const p = new Page(w);
  PLAYS[w.moment](p, w);
  return p.notes;
}

/** How fast it goes. She makes it hurry. */
export function bpmOf(moment: Moment, heat: number, climb: number): number {
  switch (moment) {
    case "title":
      return 120;
    case "plan":
      return 104;
    case "count":
      return 112 + climb * 26;
    case "hunt":
      return 112 + heat * 32;
    case "chase":
      return 190 + heat * 10;
    case "tell":
      return 92;
    case "won":
      return 126;
    case "lost":
      return 98;
    default:
      return 112;
  }
}
