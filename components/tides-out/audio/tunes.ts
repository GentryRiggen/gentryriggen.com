import type { SeaId } from "@/lib/tides-out/ids";
import type { DrumName, Voice } from "./samples";

/**
 * The five tunes, written for this game. One bar a line, sixteen steps a
 * bar: `E4:2` is a note and how many sixteenths it lasts, `r` a rest. After
 * the length: `~` tremolo-picked, `=` picked twice, `v` the whammy bar
 * shakes it, `/` slides up into it.
 */

export interface Section {
  chords: readonly string[];
  tune: readonly string[];
}

export type SectionName = "intro" | "A" | "A2" | "B" | "S" | "D";

/** A drum's steps in a bar: x a hit, o a soft one, X a hard one. */
export type Beat = Partial<Record<DrumName, string>>;

export interface Theme {
  bpm: number;
  /** The key's note, and the scale a second guitar harmonises in. */
  tonic: number;
  scale: readonly number[];
  isMinor: boolean;
  /** Whose the tune is, and the sound only this sea has. */
  guitar: Voice;
  signature: Voice;
  /** The signature plays the tune itself, and the guitar answers. */
  isSignatureLed?: boolean;
  /** Tremolo picks in a quarter note. */
  picks: number;
  sections: Readonly<Record<SectionName, Section>>;
  beat: Beat;
  bridgeBeat: Beat;
  /** The bass's walk, one chord tone an eighth (`.` a rest). */
  walk: string;
  bridgeWalk: string;
  /** The rhythm guitar, sixteen steps: x a chug, X a ringing chord. */
  chug: string;
}

const coral: Theme = {
  bpm: 152,
  tonic: 64,
  scale: [0, 2, 4, 5, 7, 9, 11],
  isMinor: false,
  guitar: "lead",
  signature: "sax",
  picks: 4,
  walk: "1 1 3 3 5 5 6 5",
  bridgeWalk: "1 1 5 5 8 8 5 5",
  chug: "x.xxx.x.x.xxx.x.",
  beat: {
    kick: "x.......x.x.....",
    snare: "....x.x.....x...",
    hat: "x.o.x.o.x.o.x.o.",
  },
  bridgeBeat: {
    kick: "x.....x.x.....x.",
    snare: "....x.......x.x.",
    ride: "x.o.x.o.x.o.x.o.",
  },
  sections: {
    intro: {
      chords: ["E", "E", "A", "B7"],
      tune: [
        "E3:2 E3:2 G#3:2 B3:2 C#4:2 B3:2 G#3:2 B3:2",
        "E3:2 E3:2 G#3:2 B3:2 C#4:4 E4:4v",
        "A3:2 A3:2 C#4:2 E4:2 F#4:2 E4:2 C#4:2 E4:2",
        "B3:4~ D#4:4~ F#4:4~ A4:4~",
      ],
    },
    A: {
      chords: ["E", "E", "A", "E", "B7", "A", "E", "B7"],
      tune: [
        "E4:2 G#4:2 B4:2 C#5:4/ B4:2 G#4:2 F#4:2",
        "G#4:6v E4:2 r:2 B3:2 C#4:2 E4:2",
        "A4:2 C#5:2 E5:2 F#5:4/ E5:2 C#5:2 B4:2",
        "B4:6v G#4:2 r:2 E4:2 F#4:2 G#4:2",
        "A4:3 A4:3 F#4:2 D#4:2 F#4:2 A4:2 B4:2",
        "C#5:3 C#5:3 A4:2 E4:2 A4:2 B4:2 C#5:2",
        "B4:8~ E5:6~ r:2",
        "B4:2 A4:2 G#4:2 F#4:2 E4:2 D#4:2 C#4:2 B3:2",
      ],
    },
    A2: {
      chords: ["E", "E", "A", "E", "B7", "A", "E", "E"],
      tune: [
        "E4:2 G#4:2 B4:2 C#5:4/ B4:2 G#4:2 F#4:2",
        "G#4:6v E4:2 r:2 B3:2 C#4:2 E4:2",
        "A4:2 C#5:2 E5:2 F#5:4/ E5:2 C#5:2 B4:2",
        "B4:6v G#4:2 r:2 E4:2 F#4:2 G#4:2",
        "A4:3 A4:3 F#4:2 D#4:2 F#4:2 A4:2 B4:2",
        "C#5:3 C#5:3 E5:2 F#5:4 E5:2 C#5:2",
        "E5:2 B4:2 G#4:2 B4:2 E4:2 F#4:2 G#4:2 F#4:2",
        "E4:3 E4:3 E4:6v r:4",
      ],
    },
    B: {
      chords: ["C#m", "C#m", "A", "A", "C#m", "F#", "B7", "B7"],
      tune: [
        "G#5:12~ F#5:4~",
        "E5:8~ C#5:8~",
        "C#5:4~ E5:4~ A5:8~",
        "G#5:4~ F#5:4~ E5:8~",
        "G#5:12~ A5:4~",
        "F#5:8~ A#5:8~",
        "B5:16~",
        "B4:2 r:2 D#5:2 r:2 F#5:2 r:2 A5:4v",
      ],
    },
    S: {
      chords: ["E", "E", "A", "E", "B7", "A", "E", "B7"],
      tune: [
        "B4:2 B4:2 D5:2 B4:4 G#4:2 E4:4",
        "r:4 G4:1 G#4:3 B4:4 E4:4",
        "C#5:2 C#5:2 E5:2 C#5:4 A4:2 E4:4",
        "r:4 G4:1 G#4:3 B4:8v",
        "F#5:4/ D#5:4 B4:4 A4:4",
        "E5:4/ C#5:4 A4:2 G4:2 E4:4",
        "G4:1 G#4:3 E4:2 G#4:2 B4:2 C#5:2 D5:2 D#5:2",
        "E5:6/ r:2 B4:2 r:2 B3:4",
      ],
    },
    D: {
      chords: ["E", "E", "A", "B7"],
      tune: [
        "E4:2 r:14",
        "E4:2 r:2 E4:2 r:10",
        "A4:2 r:14",
        "B3:2= C#4:2= D#4:2= E4:2= F#4:2= G#4:2= A4:2= B4:2=",
      ],
    },
  },
};

const wrecks: Theme = {
  bpm: 138,
  tonic: 57,
  scale: [0, 2, 3, 5, 7, 8, 11],
  isMinor: true,
  guitar: "twang",
  signature: "organ",
  picks: 4,
  walk: "1 . 5 5 1 . 5 7",
  bridgeWalk: "1 1 5 5 8 8 5 5",
  chug: "..x...x...x...xx",
  beat: {
    kick: "x.....x.x.......",
    snare: "....x.......x.o.",
    ride: "x...x.o.x...x.o.",
    rim: "..o.......o.....",
  },
  bridgeBeat: {
    kick: "x...x...x...x...",
    snare: "....x.x.....x...",
    ride: "x.o.x.o.x.o.x.o.",
  },
  sections: {
    intro: {
      chords: ["Am", "Am", "F", "E7"],
      tune: [
        "A2:4 r:4 E3:2 D#3:2 E3:4v",
        "A2:4 r:4 C3:2 B2:2 C3:4v",
        "F3:4 r:4 C4:2 B3:2 C4:4v",
        "B3:4~ G#3:4~ F3:4~ E3:4~",
      ],
    },
    A: {
      chords: ["Am", "Am", "F", "E7", "Am", "Dm", "E7", "Am"],
      tune: [
        "A2:4 C3:2 E3:4 D#3:2 E3:4",
        "A3:6v G#3:2 E3:8v",
        "F3:4 A3:2 C4:4 B3:2 C4:4",
        "B3:6v G#3:2 E3:8v",
        "A3:4 C4:2 E4:4 D#4:2 E4:4",
        "F4:6v E4:2 D4:8v",
        "E4:2 D4:2 B3:2 G#3:2 E3:2 F3:2 G#3:2 B3:2",
        "A3:4 r:2 E3:2 A2:8v",
      ],
    },
    A2: {
      chords: ["Am", "Am", "F", "E7", "Am", "Dm", "E7", "Am"],
      tune: [
        "A2:4 C3:2 E3:4 D#3:2 E3:4",
        "A3:6v G#3:2 E3:8v",
        "F3:4 A3:2 C4:4 B3:2 C4:4",
        "B3:6v G#3:2 E3:8v",
        "A3:4 C4:2 E4:4 D#4:2 E4:4",
        "F4:4 A4:4 D4:8v",
        "E4:2 F4:2 E4:2 D4:2 C4:2 B3:2 G#3:2 B3:2",
        "A3:3 A3:3 A3:6v r:4",
      ],
    },
    B: {
      chords: ["F", "C", "Dm", "Am", "F", "C", "E7", "E7"],
      tune: [
        "C5:8~ A4:8~",
        "G4:12~ E4:4~",
        "F4:4~ A4:4~ D5:8~",
        "C5:4~ B4:4~ A4:8~",
        "C5:8~ F5:8~",
        "E5:12~ C5:4~",
        "B4:4~ D5:4~ G#5:8~",
        "E5:2 D5:2 C5:2 B4:2 G#4:2 F4:2 E4:4v",
      ],
    },
    S: {
      chords: ["Am", "Am", "F", "E7", "Am", "Dm", "E7", "Am"],
      tune: [
        "E5:4 r:2 E5:2 D#5:4 E5:4",
        "A5:8 E5:8",
        "F5:4 r:2 F5:2 E5:4 C5:4",
        "B4:12 r:4",
        "E5:4 r:2 E5:2 D#5:4 E5:4",
        "A5:4 F5:4 D5:8",
        "G#5:4 B5:4 E5:4 D5:4",
        "C5:6 r:2 A4:4 r:4",
      ],
    },
    D: {
      chords: ["Am", "Am", "F", "E7"],
      tune: [
        "A2:2 r:14",
        "A2:2 r:2 A2:2 r:10",
        "F3:2 r:14",
        "E3:2= F3:2= G#3:2= B3:2= C4:2= D4:2= E4:2= G#4:2=",
      ],
    },
  },
};

const smokers: Theme = {
  bpm: 166,
  tonic: 64,
  scale: [0, 1, 4, 5, 7, 8, 10],
  isMinor: false,
  guitar: "lead",
  signature: "trumpet",
  picks: 4,
  walk: "1 1 1 1 5 5 8 5",
  bridgeWalk: "1 1 5 5 8 8 5 5",
  chug: "xxx.xxx.xxx.xxx.",
  beat: {
    kick: "x...x...x...x...",
    snare: "....x.......x..o",
    tom: "x..x..x.x..x..x.",
    tamb: "o.x.o.x.o.x.o.x.",
  },
  bridgeBeat: {
    kick: "x.......x.x.....",
    snare: "....x.x.....x...",
    ride: "x.o.x.o.x.o.x.o.",
    tamb: "....x.......x...",
  },
  sections: {
    intro: {
      chords: ["E", "F", "Am", "E"],
      tune: [
        "E3:16~",
        "F3:8~ G#3:8~",
        "A3:4~ G#3:4~ F3:4~ G#3:4~",
        "E3:4 r:4 E3:2 E3:2 B3:4",
      ],
    },
    A: {
      chords: ["E", "E", "F", "E", "E", "Dm", "F", "E"],
      tune: [
        "E4:2= E4:2= B4:2= A4:2= G#4:2= A4:2= B4:4~",
        "C5:2= B4:2= A4:2= G#4:2= F4:4~ E4:4~",
        "F4:2= F4:2= C5:2= B4:2= A4:2= B4:2= C5:4~",
        "D5:2= C5:2= B4:2= A4:2= G#4:4~ E4:4~",
        "E5:4~ D5:2= C5:2= B4:8~",
        "D5:4~ C5:2= B4:2= A4:8~",
        "C5:2= B4:2= A4:2= C5:2= B4:2= A4:2= G#4:2= F4:2=",
        "G#4:2 F4:2 E4:12v",
      ],
    },
    A2: {
      chords: ["E", "E", "F", "E", "E", "Dm", "F", "E"],
      tune: [
        "E4:2= E4:2= B4:2= A4:2= G#4:2= A4:2= B4:4~",
        "C5:2= B4:2= A4:2= G#4:2= F4:4~ E4:4~",
        "F4:2= F4:2= C5:2= B4:2= A4:2= B4:2= C5:4~",
        "D5:2= C5:2= B4:2= A4:2= G#4:4~ E4:4~",
        "E5:4~ D5:2= C5:2= B4:8~",
        "F5:4~ E5:2= D5:2= A4:8~",
        "C5:2= B4:2= A4:2= G#4:2= A4:2= G#4:2= F4:2= G#4:2=",
        "E4:3 E4:3 E4:6v r:4",
      ],
    },
    B: {
      chords: ["Am", "Am", "G", "G", "F", "F", "E", "E"],
      tune: [
        "A5:12~ G5:4~",
        "E5:16~",
        "G5:12~ F5:4~",
        "D5:16~",
        "F5:12~ E5:4~",
        "C5:8~ A4:8~",
        "B4:4~ C5:4~ B4:4~ A4:4~",
        "G#4:8~ E4:8v",
      ],
    },
    S: {
      chords: ["E", "F", "E", "F", "E", "Dm", "F", "E"],
      tune: [
        "B4:6 C5:2 B4:4 A4:4",
        "A4:2 G#4:2 A4:2 B4:2 C5:8v",
        "B4:4 E5:8v D5:4",
        "C5:2 B4:2 A4:2 B4:2 C5:8v",
        "E5:6 F5:2 E5:4 D5:4",
        "D5:2 C5:2 D5:2 E5:2 F5:8v",
        "E5:2 D5:2 C5:2 B4:2 A4:2 G#4:2 F4:2 G#4:2",
        "E4:12v r:4",
      ],
    },
    D: {
      chords: ["E", "E", "F", "E"],
      tune: [
        "E3:2 r:14",
        "E3:2 r:2 E3:2 r:10",
        "F3:2 r:14",
        "E4:2= F4:2= E4:2= F4:2= G#4:2= A4:2= G#4:2= B4:2=",
      ],
    },
  },
};

const ice: Theme = {
  bpm: 144,
  tonic: 62,
  scale: [0, 2, 4, 6, 7, 9, 11],
  isMinor: false,
  guitar: "glass",
  signature: "bells",
  picks: 4,
  walk: "1 . 5 1 . 5 8 5",
  bridgeWalk: "1 1 5 5 8 8 5 5",
  chug: "x...x.x...x.x...",
  beat: {
    kick: "x.......x.....x.",
    rim: "....x.......x...",
    snare: "....o.......o...",
    shaker: "x.oox.oox.oox.oo",
  },
  bridgeBeat: {
    kick: "x.....x.x.......",
    snare: "....x.......x...",
    ride: "x.o.x.o.x.o.x.o.",
    shaker: "..x...x...x...x.",
  },
  sections: {
    intro: {
      chords: ["D", "E", "G", "A"],
      tune: [
        "D4:2 A4:2 F#5:2 A4:2 E5:2 A4:2 D5:4",
        "E4:2 B4:2 G#5:2 B4:2 F#5:2 B4:2 E5:4",
        "G4:2 D5:2 B5:2 D5:2 A5:2 D5:2 G5:4",
        "A4:4~ C#5:4~ E5:4~ A5:4~",
      ],
    },
    A: {
      chords: ["D", "E", "G", "D", "Bm", "E", "G", "A"],
      tune: [
        "F#4:4 A4:2 F#4:4 E4:2 D4:4",
        "E4:4 G#4:2 E4:4 D4:2 B3:4v",
        "D4:2 G4:2 B4:4 A4:2 G4:2 F#4:4",
        "A4:12v r:4",
        "F#4:4 D4:2 B3:4 C#4:2 D4:4",
        "G#4:4 E4:2 B3:4 D4:2 E4:4",
        "D4:2 E4:2 F#4:2 G4:2 A4:2 B4:2 A4:2 G4:2",
        "A4:4 E4:4 C#4:8v",
      ],
    },
    A2: {
      chords: ["D", "E", "G", "D", "Bm", "E", "A", "D"],
      tune: [
        "F#4:4 A4:2 F#4:4 E4:2 D4:4",
        "E4:4 G#4:2 E4:4 D4:2 B3:4v",
        "D4:2 G4:2 B4:4 A4:2 G4:2 F#4:4",
        "A4:12v r:4",
        "F#4:4 D4:2 B3:4 C#4:2 D4:4",
        "G#4:4 B4:2 E4:4 F#4:2 G#4:4",
        "A4:2 B4:2 C#5:2 A4:2 E4:2 F#4:2 E4:2 C#4:2",
        "D4:3 D4:3 D4:6v r:4",
      ],
    },
    B: {
      chords: ["G", "A", "F#m", "Bm", "Em", "A", "D", "A"],
      tune: [
        "B4:8~ D5:8~",
        "C#5:12~ A4:4~",
        "A4:8~ C#5:8~",
        "B4:12~ F#4:4~",
        "G4:4~ B4:4~ E5:8~",
        "C#5:8~ A4:8~",
        "D5:16~",
        "A4:2 r:2 E4:2 r:2 C#4:2 r:2 A3:4v",
      ],
    },
    S: {
      chords: ["D", "E", "G", "D", "Bm", "E", "G", "A"],
      tune: [
        "D5:2 F#5:2 A5:2 C#6:2 B5:2 A5:2 F#5:4",
        "E5:2 G#5:2 B5:2 D6:2 C#6:2 B5:2 G#5:4",
        "G5:2 B5:2 D6:2 F#6:2 E6:2 D6:2 B5:4",
        "A5:6 F#5:2 D5:8",
        "B5:2 D6:2 C#6:2 B5:2 F#5:2 D5:2 B4:4",
        "B5:2 E6:2 D6:2 B5:2 G#5:2 E5:2 B4:4",
        "D5:2 G5:2 B5:2 D6:2 r:2 B5:2 D6:2 E6:2",
        "C#6:4 A5:4 E5:4 r:4",
      ],
    },
    D: {
      chords: ["D", "D", "G", "A"],
      tune: [
        "D4:2 r:14",
        "D4:2 r:2 D4:2 r:10",
        "G4:2 r:14",
        "A3:2= C#4:2= E4:2= G#4:2= A4:2= C#5:2= E5:2= A5:2=",
      ],
    },
  },
};

const trench: Theme = {
  bpm: 120,
  tonic: 62,
  scale: [0, 2, 3, 5, 7, 8, 11],
  isMinor: true,
  guitar: "twang",
  signature: "theremin",
  isSignatureLed: true,
  picks: 6,
  walk: "1 . . 1 5 . . .",
  bridgeWalk: "1 1 . 1 5 5 . 5",
  chug: "....X...........",
  beat: {
    kick: "x..x......x.....",
    snare: "........x.......",
    tom: "x..o............",
    ride: "x...x...x...x...",
  },
  bridgeBeat: {
    kick: "x..x....x..x....",
    snare: "....x.......x...",
    tom: "..........o.o.o.",
    ride: "x.o.x.o.x.o.x.o.",
  },
  sections: {
    intro: {
      chords: ["Dm", "Dm", "Bb", "A7"],
      tune: [
        "D3:4 r:4 F3:2 E3:2 D3:4v",
        "D3:4 r:4 A3:2 G#3:2 A3:4v",
        "Bb3:4 r:4 A3:2 F3:2 D3:4v",
        "C#3:8~ E3:4~ G3:4~",
      ],
    },
    A: {
      chords: ["Dm", "Dm", "Bb", "A7", "Dm", "Gm", "A7", "Dm"],
      tune: [
        "A4:12 Bb4:4",
        "A4:4 F4:4 D4:8",
        "D5:12 C5:4",
        "A4:8 E4:8",
        "F5:12 E5:4",
        "D5:4 Bb4:4 G4:8",
        "A4:4 C#5:4 E5:8",
        "D5:12 r:4",
      ],
    },
    A2: {
      chords: ["Dm", "Dm", "Bb", "A7", "Dm", "Gm", "A7", "Dm"],
      tune: [
        "A4:12 Bb4:4",
        "A4:4 F4:4 D4:8",
        "D5:12 C5:4",
        "A4:8 E4:8",
        "A5:12 G5:4",
        "F5:4 D5:4 Bb4:8",
        "A4:4 Bb4:4 C#5:4 E5:4",
        "D5:10 r:6",
      ],
    },
    B: {
      chords: ["Bb", "C", "Dm", "Dm", "Bb", "C", "A7", "A7"],
      tune: [
        "D4:8~ F4:8~",
        "E4:12~ C4:4~",
        "A3:8~ D4:8~",
        "F4:16~",
        "D4:8~ F4:8~",
        "G4:8~ E4:8~",
        "C#4:8~ E4:8~",
        "A3:4 r:4 C#4:4v r:4",
      ],
    },
    S: {
      chords: ["Dm", "F", "Bb", "A7", "Dm", "Gm", "A7", "Dm"],
      tune: [
        "D4:8 D5:8",
        "C5:4 A4:4 F4:8",
        "D4:8 Bb4:8",
        "A4:8 G4:4 E4:4",
        "D4:4 F4:4 A4:4 D5:4",
        "G5:12 F5:4",
        "E5:4 C#5:4 A4:4 G4:4",
        "D4:12 r:4",
      ],
    },
    D: {
      chords: ["Dm", "Dm", "Bb", "A7"],
      tune: [
        "D3:2 r:14",
        "D3:2 r:2 D3:2 r:10",
        "Bb2:2 r:14",
        "A2:2= C#3:2= E3:2= G3:2= A3:2= C#4:2= E4:2= G4:2=",
      ],
    },
  },
};

export const THEMES: Readonly<Record<SeaId, Theme>> = {
  coral,
  wrecks,
  smokers,
  ice,
  trench,
};
