import type { CardFaction } from "@/lib/hardpoint/battle/types";
import { deal, nextSeen } from "../../cinema/deal";

/**
 * How a wrecked card comes apart (0.56.0). Whatever wrecked it picks one
 * that fits; the rest are a surprise, and none repeats until they have all
 * been. Each is a few copies of the card, every one cut to its own shape and
 * thrown its own way, so there is nothing to load.
 */

export const WRECKS = [
  "crack",
  "shards",
  "slice",
  "ash",
  "crush",
  "pop",
  "tumble",
  "flare",
  "implode",
] as const;
export type WreckId = (typeof WRECKS)[number];

const BY_KILLER: Readonly<Record<CardFaction, readonly WreckId[]>> = {
  brass: ["crush", "tumble", "shards"],
  rattlers: ["pop", "shards", "crack"],
  quiet: ["slice", "implode", "ash"],
  overwatch: ["flare", "ash", "slice"],
  neutral: ["tumble", "crack", "shards"],
};

/** Test hooks: every wreck from now on. */
let forced: WreckId | null = null;
export const forceWreck = (id: WreckId | null): void => {
  forced = id;
};

export function pickWreck(
  killer: CardFaction,
  seed: number,
  seen: readonly WreckId[]
): WreckId {
  return forced ?? deal({ all: WRECKS, fits: BY_KILLER[killer], seed }, seen);
}

export const nextWrecks = (
  seen: readonly WreckId[],
  id: WreckId
): readonly WreckId[] => nextSeen(WRECKS, seen, id);

/** One copy of the card (or a plate of light), and what happens to it. */
export interface Piece {
  /** Light instead of the card: a ball of it, or something coming down. */
  light?: "ball" | "press";
  frames: Keyframe[];
  ms: number;
  delay?: number;
  easing?: string;
}

type Spot = readonly [x: number, y: number];
const shape = (spots: readonly Spot[]) =>
  `polygon(${spots.map(([x, y]) => `${x}% ${y}%`).join(",")})`;

/** Nine crooked pieces that make a card, each with its middle. */
const GRID: readonly (readonly Spot[])[] = (() => {
  const rows: readonly (readonly Spot[])[] = [
    [
      [0, 0],
      [38, 0],
      [63, 0],
      [100, 0],
    ],
    [
      [0, 28],
      [30, 36],
      [70, 27],
      [100, 38],
    ],
    [
      [0, 70],
      [37, 63],
      [61, 72],
      [100, 62],
    ],
    [
      [0, 100],
      [30, 100],
      [68, 100],
      [100, 100],
    ],
  ];
  const out: Spot[][] = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      out.push([
        rows[r][c],
        rows[r][c + 1],
        rows[r + 1][c + 1],
        rows[r + 1][c],
      ]);
  return out;
})();

const HOT = "brightness(3)";
const COLD = "brightness(.4)";
const FALL = "cubic-bezier(.3,.1,.7,.8)";

/** Blown apart from the middle, and along the shot. */
function blast(angle: number, force: number, delay = 0): Piece[] {
  return GRID.map((spots, i) => {
    const mx = spots.reduce((sum, [x]) => sum + x, 0) / 4 - 50;
    const my = spots.reduce((sum, [, y]) => sum + y, 0) / 4 - 50;
    const x = (mx * 1.5 + Math.cos(angle) * 34) * force;
    const y = (my * 1.3 + Math.sin(angle) * 34) * force;
    const turn = ((i * 97) % 220) - 110;
    const clipPath = shape(spots);
    return {
      ms: 700,
      delay,
      easing: "cubic-bezier(.1,.7,.5,1)",
      frames: [
        { clipPath, transform: "none", filter: HOT, opacity: 1 },
        {
          clipPath,
          transform: `translate(${x * 0.75}px, ${y * 0.75 - 10}px) rotate(${turn * 0.6}deg)`,
          filter: "brightness(1.1)",
          opacity: 1,
          offset: 0.5,
        },
        {
          clipPath,
          transform: `translate(${x}px, ${y + 34}px) rotate(${turn}deg) scale(.7)`,
          filter: COLD,
          opacity: 0,
        },
      ],
    };
  });
}

type Make = (angle: number) => Piece[];

const MAKE: Readonly<Record<WreckId, Make>> = {
  // Cracks across the middle, and the halves fall away.
  crack: () =>
    (
      [
        [
          [
            [0, 0],
            [62, 0],
            [48, 30],
            [60, 46],
            [38, 70],
            [44, 100],
            [0, 100],
          ],
          -1,
        ],
        [
          [
            [62, 0],
            [100, 0],
            [100, 100],
            [44, 100],
            [38, 70],
            [60, 46],
            [48, 30],
          ],
          1,
        ],
      ] as const
    ).map(([spots, s]) => {
      const clipPath = shape(spots);
      return {
        ms: 640,
        easing: "cubic-bezier(.4,0,.9,.6)",
        frames: [
          { clipPath, transform: "none", filter: HOT, opacity: 1 },
          {
            clipPath,
            transform: `translate(${s * 4}px, 0) rotate(${s * 2}deg)`,
            filter: "brightness(1.4)",
            opacity: 1,
            offset: 0.25,
          },
          {
            clipPath,
            transform: `translate(${s * 30}px, 50px) rotate(${s * 20}deg)`,
            filter: COLD,
            opacity: 0,
          },
        ],
      };
    }),
  // All at once, in every direction.
  shards: (angle) => blast(angle, 1),
  // So clean it doesn't notice. Then the top slides off.
  slice: () =>
    (
      [
        [
          [
            [0, 0],
            [100, 0],
            [100, 28],
            [0, 72],
          ],
          1,
        ],
        [
          [
            [100, 28],
            [100, 100],
            [0, 100],
            [0, 72],
          ],
          -1,
        ],
      ] as const
    ).map(([spots, s]) => {
      const clipPath = shape(spots);
      return {
        ms: 900,
        easing: "ease-in",
        frames: [
          { clipPath, transform: "none", filter: "none", opacity: 1 },
          {
            clipPath,
            transform: "none",
            filter: "none",
            opacity: 1,
            offset: 0.3,
          },
          {
            clipPath,
            transform: `translate(${s * -15}px, ${s * 12}px)`,
            filter: "brightness(1.3)",
            opacity: 1,
            offset: 0.62,
          },
          {
            clipPath,
            transform: `translate(${s * -40}px, ${s > 0 ? 44 : 14}px) rotate(${s * -13}deg)`,
            filter: COLD,
            opacity: 0,
          },
        ],
      };
    }),
  // Drifts off upwards, a strip at a time.
  ash: () =>
    Array.from({ length: 8 }, (_, i) => {
      const [a, b] = [i * 12.5, (i + 1) * 12.5];
      const clipPath = shape([
        [a, 0],
        [b, 0],
        [b, 100],
        [a, 100],
      ]);
      const late = ((i * 5) % 8) / 8;
      return {
        ms: 620,
        delay: late * 260,
        easing: "ease-in",
        frames: [
          { clipPath, transform: "none", filter: "none", opacity: 1 },
          {
            clipPath,
            transform: "translateY(-6px)",
            filter: "brightness(2.2)",
            opacity: 1,
            offset: 0.35,
          },
          {
            clipPath,
            transform: `translate(${(late - 0.5) * 26}px, ${-46 - late * 40}px) scaleY(1.25)`,
            filter: "brightness(1.6) blur(5px)",
            opacity: 0,
          },
        ],
      };
    }),
  // Something very heavy, very quickly.
  crush: () => [
    {
      ms: 860,
      frames: [
        {
          transformOrigin: "50% 100%",
          transform: "none",
          filter: "none",
          opacity: 1,
        },
        {
          transformOrigin: "50% 100%",
          transform: "scale(1.22, .1)",
          filter: HOT,
          opacity: 1,
          offset: 0.1,
        },
        {
          transformOrigin: "50% 100%",
          transform: "scale(1.16, .15)",
          filter: "brightness(1.2)",
          opacity: 1,
          offset: 0.22,
        },
        {
          transformOrigin: "50% 100%",
          transform: "scale(1.18, .13)",
          filter: "brightness(.8)",
          opacity: 1,
          offset: 0.66,
        },
        {
          transformOrigin: "50% 100%",
          transform: "scale(1.2, .1)",
          filter: COLD,
          opacity: 0,
        },
      ],
    },
    {
      light: "press",
      ms: 420,
      frames: [
        { transform: "translateY(-170%)", opacity: 1, easing: "ease-in" },
        { transform: "translateY(-6%)", opacity: 1, offset: 0.2 },
        { transform: "translateY(-9%)", opacity: 0.6, offset: 0.5 },
        { transform: "translateY(-60%)", opacity: 0 },
      ],
    },
  ],
  // Swells, rattles, and goes.
  pop: (angle) => [
    {
      ms: 280,
      easing: "ease-in",
      frames: [
        { transform: "none", filter: "none", opacity: 1 },
        {
          transform: "scale(.95) rotate(-2deg)",
          filter: "brightness(1.3)",
          opacity: 1,
        },
        {
          transform: "scale(1.04) rotate(3deg)",
          filter: "brightness(1.6)",
          opacity: 1,
        },
        {
          transform: "scale(1.08) rotate(-4deg)",
          filter: "brightness(2.2)",
          opacity: 1,
        },
        {
          transform: "scale(1.2) rotate(3deg)",
          filter: "brightness(5)",
          opacity: 1,
          offset: 0.99,
        },
        { transform: "scale(1.2)", opacity: 0 },
      ],
    },
    ...blast(angle, 1.5, 280).map((piece) => ({
      ...piece,
      ms: 600,
      // Not there until it goes.
      frames: [{ ...piece.frames[0], opacity: 0 }, ...piece.frames],
    })),
  ],
  // Knocked clean off the table.
  tumble: (angle) => {
    const x = Math.cos(angle) * 190 || 60;
    const y = Math.sin(angle) * 130;
    const s = x < 0 ? -1 : 1;
    return [
      {
        ms: 820,
        easing: FALL,
        frames: [
          { transform: "none", filter: HOT, opacity: 1 },
          {
            transform: `translate(${x * 0.35}px, ${y * 0.35 - 46}px) rotate(${s * 150}deg) scale(1.15)`,
            filter: "none",
            opacity: 1,
            offset: 0.35,
          },
          {
            transform: `translate(${x * 0.8}px, ${y * 0.8 - 20}px) rotate(${s * 400}deg) scale(.6)`,
            filter: "brightness(.8)",
            opacity: 1,
            offset: 0.78,
          },
          {
            transform: `translate(${x}px, ${y + 30}px) rotate(${s * 520}deg) scale(.25)`,
            filter: COLD,
            opacity: 0,
          },
        ],
      },
    ];
  },
  // A white-hot hole that eats it from the middle.
  flare: () => [
    {
      ms: 520,
      easing: "ease-in",
      frames: [
        { transform: "none", filter: "none", opacity: 1 },
        {
          transform: "scale(1.02)",
          filter: "brightness(1.8)",
          opacity: 1,
          offset: 0.5,
        },
        { transform: "scale(.96)", filter: "brightness(6)", opacity: 0 },
      ],
    },
    {
      light: "ball",
      ms: 760,
      easing: "ease-in-out",
      frames: [
        { clipPath: "circle(0% at 50% 50%)", opacity: 1 },
        { clipPath: "circle(16% at 50% 50%)", opacity: 1, offset: 0.2 },
        { clipPath: "circle(22% at 50% 50%)", opacity: 1, offset: 0.36 },
        { clipPath: "circle(72% at 50% 50%)", opacity: 1, offset: 0.62 },
        { clipPath: "circle(0% at 50% 50%)", opacity: 0.9 },
      ],
    },
  ],
  // Folds up into nothing.
  implode: () => [
    {
      ms: 520,
      easing: "cubic-bezier(.6,-.1,.9,.4)",
      frames: [
        { transform: "none", filter: "none", opacity: 1 },
        {
          transform: "scale(1.1) rotate(-5deg)",
          filter: "brightness(1.4)",
          opacity: 1,
          offset: 0.3,
        },
        {
          transform: "scale(.5, .7) rotate(70deg) skewX(18deg)",
          filter: "brightness(2)",
          opacity: 1,
          offset: 0.75,
        },
        {
          transform: "scale(0) rotate(230deg)",
          filter: "brightness(4)",
          opacity: 1,
        },
      ],
    },
  ],
};

/** `angle`: which way the shot was going, in radians. */
export const wreckPieces = (id: WreckId, angle: number): readonly Piece[] =>
  MAKE[id](angle);
