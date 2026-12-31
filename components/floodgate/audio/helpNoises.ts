import {
  between,
  finished,
  hit,
  hush,
  line,
  silence,
  struck,
  thud,
} from "./dsp";
import { clank, crumbs, type Recipe } from "./matter";

/** The town's help: each is heard as it is picked. */
const once = { versions: 2, level: [0.5, 0.5], speed: [1.03, 0.97] } as const;

export const HELPS = {
  /** A cart is tipped. */
  "boon-cart": {
    ...once,
    gap: 0.5,
    make(luck) {
      const out = silence(1.1);
      struck(out, 0.01, 0.6, [
        [310, 1, 0.03],
        [690, 0.5, 0.02],
      ]);
      hush(
        out,
        0.12,
        0.8,
        luck,
        (t) => 1.6 * hit(t, 0.22, 0.12),
        (t) => 700 - 380 * t,
        0.8
      );
      crumbs(out, luck, 0.14, 0.7, 120, 0.7, 350, 2000);
      for (let i = 0; i < 6; i += 1)
        thud(out, 0.16 + 0.5 * luck(), 0.35, 420, 200, 0.03);
      return finished(out, 0.9, 0.2);
    },
  },
  /** Two chisels, not quite together. */
  "boon-masons": {
    ...once,
    gap: 0.5,
    make(luck) {
      const out = silence(1.1);
      for (const [at, up, level] of [
        [0.01, 1, 1],
        [0.19, 1.22, 0.7],
        [0.37, 1, 0.9],
        [0.53, 1.22, 0.6],
        [0.74, 1, 1],
      ]) {
        const f = 980 * up * (1 + 0.01 * luck());
        struck(out, at, level, [
          [f, 1, 0.03],
          [f * 1.51, 0.6, 0.02],
          [f * 0.41, 0.7, 0.018],
        ]);
        crumbs(out, luck, at, 0.06, 4, 0.2, 900, 2400);
      }
      return finished(out, 0.8, 0.1);
    },
  },
  /** Three of them, thrown down by a door. */
  "boon-sandbags": {
    ...once,
    gap: 0.5,
    make(luck) {
      const out = silence(1);
      for (const at of [0.01, 0.26, 0.5]) {
        thud(out, at, 0.9, between(luck, 380, 440), 190, 0.045, 1.8);
        hush(
          out,
          at,
          0.2,
          luck,
          (t) => 1.1 * hit(t, 0.04, 0.004),
          () => 760,
          0.7
        );
      }
      return finished(out, 0.9, 0.1);
    },
  },
  /** A wet slap, and a smaller one. */
  "boon-clay": {
    ...once,
    gap: 0.5,
    make(luck) {
      const out = silence(0.8);
      for (const [at, level] of [
        [0.01, 1],
        [0.3, 0.6],
      ]) {
        thud(out, at, 0.7 * level, 560, 260, 0.03, 1.8);
        hush(
          out,
          at,
          0.22,
          luck,
          (t) => 1.7 * level * hit(t, 0.03, 0.002),
          line([
            [0, 1700],
            [0.2, 500],
          ]),
          1.1
        );
      }
      return finished(out, 0.9, 0.1);
    },
  },
  /** An old engine that catches at the second try. */
  "boon-pumps": {
    ...once,
    gap: 0.5,
    make(luck) {
      const out = silence(1.3);
      let at = 0.01;
      for (let i = 0; i < 8; i += 1) {
        thud(out, at, 0.6 + 0.05 * i, 430, 230, 0.03, 2);
        clank(out, luck, at + 0.05, 0.12, 640, 0.4);
        hush(
          out,
          at + 0.04,
          0.1,
          luck,
          (t) => 0.6 * hit(t, 0.025, 0.008),
          () => 900,
          0.9
        );
        at += i === 1 ? 0.24 : 0.17 - 0.008 * i;
      }
      return finished(out, 0.85, 0.15);
    },
  },
  /** A good blade rings when you knock the earth off it. */
  "boon-spade": {
    ...once,
    gap: 0.5,
    make(luck) {
      const out = silence(1.3);
      hush(
        out,
        0,
        0.24,
        luck,
        (t) => 1.1 * Math.sin((Math.PI * t) / 0.24),
        (t) => 600 + 2400 * t,
        1
      );
      struck(out, 0.3, 0.8, [
        [740, 1, 0.22],
        [1965, 0.5, 0.13],
        [3300, 0.16, 0.06],
        [395, 0.5, 0.04],
      ]);
      crumbs(out, luck, 0.31, 0.3, 14, 0.3, 500, 2000);
      return finished(out, 0.8, 0.3);
    },
  },
} satisfies Record<string, Recipe>;
