import {
  between,
  bubble,
  finished,
  hit,
  hush,
  line,
  silence,
  struck,
  thud,
} from "./dsp";
import { crumbs, type Recipe } from "./matter";

/** The home note the tuned ones are made at; they are played in the key. */
export const MADE_AT = 74;
const HOME_HZ = 587.33;

/** A drop falls into a glass: the plink of it, and then the glass. */
const drop: Recipe = {
  versions: 2,
  level: [0.42, 0.42],
  speed: [1, 1],
  gap: 0.05,
  make(luck) {
    const out = silence(1.6);
    bubble([out], 0.004, 940 + 60 * luck(), 0.55, 0.5);
    bubble([out], 0.075, 1500 + 200 * luck(), 0.16, 0.3);
    struck(out, 0.012, 0.75, [
      [HOME_HZ, 1, 0.3],
      [HOME_HZ * 2.004, 0.3, 0.17],
      [HOME_HZ * 2.76, 0.22, 0.11],
      [HOME_HZ * 5.4, 0.05, 0.035],
    ]);
    return finished(out, 0.9, 0.3);
  },
};

export const SMALL = {
  /** A spade drawn over rock: grit, and the stone under it. */
  scratch: {
    versions: 5,
    level: [0.24, 0.3],
    speed: [1.08, 0.94],
    gap: 0.22,
    make(luck) {
      const out = silence(0.4);
      const long = 0.2 + 0.08 * luck();
      const rasp = between(luck, 46, 64);
      hush(
        out,
        0,
        long,
        luck,
        (t) =>
          1.5 *
          Math.sin((Math.PI * t) / long) *
          (0.45 + 0.55 * Math.abs(Math.sin(rasp * t * Math.PI))),
        line([
          [0, 1250],
          [long * 0.4, 1900],
          [long, 1100],
        ]),
        1.8
      );
      struck(out, 0.012, 0.5, [
        [between(luck, 720, 860), 1, 0.014],
        [between(luck, 1250, 1450), 0.6, 0.009],
      ]);
      crumbs(out, luck, 0.05, 0.22, 9, 0.3, 900, 2300);
      return finished(out, 0.85);
    },
  },
  /** A swipe taken back: it all slides home, and is patted flat. */
  undo: {
    versions: 3,
    level: [0.4, 0.4],
    speed: [1.05, 0.95],
    gap: 0.12,
    make(luck) {
      const out = silence(0.5);
      const end = 0.24;
      hush(
        out,
        0,
        end,
        luck,
        (t) => 1.7 * (t / end) ** 2,
        (t) => 480 + 1150 * (t / end) ** 1.5,
        1.3
      );
      thud(out, end, 0.7, 440, 250, 0.03, 1.6);
      crumbs(out, luck, end, 0.1, 7, 0.25, 500, 1600);
      return finished(out);
    },
  },
  /** A pin in the valley: a fingernail on a glass. */
  pin: {
    versions: 3,
    level: [0.24, 0.24],
    speed: [1.03, 0.97],
    gap: 0.08,
    make() {
      const out = silence(0.6);
      struck(out, 0.002, 1, [
        [1175, 1, 0.09],
        [1175 * 2.32, 0.28, 0.04],
        [1175 * 0.5, 0.25, 0.03],
      ]);
      return finished(out, 0.85, 0.1);
    },
  },
  "drop-1": drop,
  "drop-2": drop,
  "drop-3": drop,
  /** Something goes up: a few knocks on a beam, and one on the nail's head. */
  hammer: {
    versions: 5,
    level: [0.2, 0.3],
    speed: [1.25, 0.8],
    gap: 0.11,
    make(luck, version) {
      const out = silence(0.8);
      const f = between(luck, 400, 470);
      const knocks = 3 + (version % 2);
      let at = 0.005;
      for (let i = 0; i < knocks; i += 1) {
        const isLast = i === knocks - 1;
        const level = isLast ? 1 : 0.6 + 0.15 * luck();
        struck(out, at, level, [
          [f, 1, 0.022],
          [f * 2.3, 0.5, 0.012],
          [f * 4.9, 0.3, 0.006],
        ]);
        hush(
          out,
          at,
          0.02,
          luck,
          (t) => 0.6 * level * hit(t, 0.004, 0.0004),
          () => 2000,
          0.8
        );
        at += 0.125 + 0.02 * luck();
      }
      return finished(out, 0.85, 0.1);
    },
  },
  /** Somebody has moved in: three soft steps up, and a latch. */
  arrive: {
    versions: 2,
    level: [0.26, 0.34],
    speed: [1, 1],
    gap: 0.4,
    make(luck) {
      const out = silence(1.5);
      [1, 1.26, 1.498].forEach((up, i) => {
        const f = HOME_HZ * up;
        struck(out, 0.005 + 0.15 * i, 0.55 + 0.12 * i, [
          [f, 1, 0.24],
          [f * 2.003, 0.25, 0.12],
          [f * 3.9, 0.12, 0.025],
        ]);
      });
      struck(out, 0.55, 0.3, [
        [between(luck, 700, 800), 1, 0.012],
        [between(luck, 1500, 1700), 0.5, 0.008],
      ]);
      return finished(out, 0.85, 0.3);
    },
  },
  /** A wish: two notes that go up at the end, like a question. */
  wish: {
    versions: 2,
    level: [0.4, 0.4],
    speed: [1, 1],
    gap: 0.5,
    make(luck) {
      const out = silence(1.3);
      for (const [at, up, level] of [
        [0.005, 1.335, 0.7],
        [0.2, 1.888, 0.9],
      ]) {
        const f = HOME_HZ * up;
        struck(out, at, level, [
          [f, 1, 0.16],
          [f * 2.01, 0.2, 0.09],
          [f * 3.94, 0.2, 0.02],
        ]);
        bubble([out], at + 0.01, f * 1.5, 0.08, 0.4 + 0.1 * luck());
      }
      return finished(out, 0.85, 0.25);
    },
  },
  /** Three cards come up, one after the other. */
  offer: {
    versions: 2,
    level: [0.4, 0.4],
    speed: [1, 1],
    gap: 0.5,
    make(luck) {
      const out = silence(1.2);
      [1, 1.335, 1.498].forEach((up, i) => {
        const at = 0.005 + 0.14 * i;
        const f = HOME_HZ * 0.75 * up;
        hush(
          out,
          at,
          0.09,
          luck,
          (t) => 0.5 * hit(t, 0.02, 0.012),
          () => 1300,
          0.9
        );
        struck(out, at + 0.012, 0.8, [
          [f, 1, 0.11],
          [f * 3.93, 0.2, 0.02],
        ]);
      });
      return finished(out, 0.85, 0.2);
    },
  },
} satisfies Record<string, Recipe>;

/** Steps over home, for the ones that are played in the key of the band. */
export const TUNED: Partial<Record<string, number>> = {
  "drop-1": 0,
  "drop-2": 4,
  "drop-3": 7,
  offer: 0,
  arrive: 0,
  wish: 0,
};
