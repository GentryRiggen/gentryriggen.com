import { useId } from "react";
import {
  MEDALS,
  type MedalGrade,
  type MedalId,
} from "@/lib/hardpoint/file/medals";

interface MedalProps {
  id: MedalId;
  /** Not earned: a dark blank with the drawing only just there. */
  isBlank?: boolean;
  className?: string;
}

const point = (r: number, deg: number, cx = 50, cy = 74) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
};

/** A star of `n` points; `far` may be a list, taken in turn. */
function burst(n: number, near: number, far: readonly number[]): string {
  return `${Array.from({ length: n }, (_, i) => {
    const tip = point(far[i % far.length], (360 / n) * i);
    const dip = point(near, (360 / n) * (i + 0.5));
    return `${i === 0 ? "M" : "L"}${tip} L${dip}`;
  }).join(" ")} Z`;
}

const round = (r: number) =>
  `M50 ${74 - r} a${r} ${r} 0 1 1 0 ${2 * r} a${r} ${r} 0 1 1 0 ${-2 * r} Z`;

interface Metal {
  /** Light to dark, down the medal. */
  stops: readonly [string, string, string, string];
  edge: string;
  /** The ribbon's cloth and its stripes. */
  ribbon: string;
  stripe: string;
  /** The field the drawing sits on. */
  field: string;
  ink: string;
  /** The outline, and a second one laid under it, turned. */
  body: string;
  under?: string;
}

/** Steel and plain, then a gold star, then black and white-hot. */
const METAL: Readonly<Record<MedalGrade, Metal>> = {
  service: {
    stops: ["#eef3f8", "#a4b1c0", "#5d6a79", "#93a1b1"],
    edge: "#2a333e",
    ribbon: "#33506b",
    stripe: "#c9d5e2",
    field: "#1a232d",
    ink: "#e8eef6",
    body: round(31),
  },
  honour: {
    stops: ["#fff3c4", "#f0bd4a", "#96611a", "#e2a93a"],
    edge: "#4a2f0a",
    ribbon: "#7c1f28",
    stripe: "#f3cf73",
    field: "#2a1a08",
    ink: "#ffe6a3",
    body: burst(8, 30, [41]),
  },
  legend: {
    stops: ["#ffffff", "#9fe9ff", "#8a63ff", "#ff7ad0"],
    edge: "#0a0f16",
    ribbon: "#3a2b78",
    stripe: "#e6dcff",
    field: "#07090e",
    ink: "#ffffff",
    body: burst(16, 27, [45, 35]),
    under: burst(8, 24, [49]),
  },
};

/** A five-point star centred on (x, y). */
const star = (x: number, y: number, r: number) =>
  `${Array.from({ length: 10 }, (_, i) => {
    const at = point(i % 2 === 0 ? r : r * 0.42, 36 * i, x, y);
    return `${i === 0 ? "M" : "L"}${at}`;
  }).join(" ")} Z`;

/** Each drawing: thin lines, and solid shapes. About 30 across, on (50, 74). */
const DRAWING: Readonly<Record<MedalId, { line?: string; solid?: string }>> = {
  // Four Walkers' eyes round one point.
  warlord4: {
    line: "M50 60 V88 M36 74 H64",
    solid:
      "M37 62 L47 67 L45 71 L38 68 Z M63 62 L53 67 L55 71 L62 68 Z M37 86 L47 81 L45 77 L38 80 Z M63 86 L53 81 L55 77 L62 80 Z",
  },
  marks3: {
    line: "M37 70 L50 61 L63 70 M37 79 L50 70 L63 79 M37 88 L50 79 L63 88",
  },
  // Four tallies of five, twice over.
  wins500: {
    line: "M38 62 V86 M44 62 V86 M50 62 V86 M56 62 V86 M34 82 L62 64 M65 66 V82",
  },
  stars10: {
    solid: `${star(50, 63, 6.5)} ${star(40, 75, 6)} ${star(60, 75, 6)} ${star(50, 86, 5)}`,
  },
  // A swatch book, fanned.
  coats: {
    line: "M46 88 L34 68 L41 64 L50 84 Z M50 86 L46 61 L54 61 L50 86 Z M54 88 L66 68 L59 64 L50 84",
  },
  chain6: {
    line: "M50 60 a6 6 0 0 1 6 6 M62 68 a6 6 0 0 1 0 12 M50 88 a6 6 0 0 1 -6 -6 M38 80 a6 6 0 0 1 0 -12",
    solid: `${star(50, 74, 6)}`,
  },
  // A Walker's face.
  warlord: {
    line: "M50 58 L61 63 L59 79 L50 90 L41 79 L39 63 Z M50 66 V76",
    solid:
      "M41.5 68 L48 72 L47.5 75 L43 73 Z M58.5 68 L52 72 L52.5 75 L57 73 Z",
  },
  // The last one on the hill.
  mark: {
    line: "M36 87 L50 76 L64 87 M50 76 V59",
    solid: "M50 59 L62 64 L50 69 Z",
  },
  general: {
    line: "M37 84 H63 M37 80 L35 65 L43 72 L50 60 L57 72 L65 65 L63 80 Z",
  },
  captain4: {
    line: "M38 88 V62 M46 88 V62 M54 88 V62 M62 88 V62",
    solid:
      "M38 62 L44.5 65 L38 68 Z M46 62 L52.5 65 L46 68 Z M54 62 L60.5 65 L54 68 Z M62 62 L68 65 L62 68 Z",
  },
  // A sight with everything in it crossed off.
  sweep: {
    line: "M50 61 a13 13 0 1 1 0 26 a13 13 0 1 1 0 -26 M42 66 L58 82 M58 66 L42 82",
  },
  // One over three.
  leaders: {
    line: "M50 68 V74 M39 80 V74 H61 V80 M50 74 V80",
    solid:
      "M50 58 L55 63 L50 68 L45 63 Z M39 80 L43 84 L39 88 L35 84 Z M50 80 L54 84 L50 88 L46 84 Z M61 80 L65 84 L61 88 L57 84 Z",
  },
  wins100: { line: "M37 62 L63 86 M63 62 L37 86 M37 80 L43 86 M63 80 L57 86" },
  // Two barrels, nose to nose.
  duels50: {
    line: "M34 70 H47 V78 H34 M66 70 H53 V78 H66",
    solid: "M50 59 L52 65 H48 Z M50 89 L52 83 H48 Z",
  },
  rack: {
    line: "M36 64 H45 V84 H36 Z M46 61 H55 V87 H46 Z M56 64 H65 V84 H56 Z",
    solid: star(50.5, 74, 4),
  },
  riddles: {
    line: "M38 62 H62 V86 H38 Z M46 62 V70 H54 V78 H46 V86",
  },
  // A crown out of a gear.
  scrapKing: {
    line: "M50 67 a9 9 0 1 1 0 18 a9 9 0 1 1 0 -18 M50 63 V67 M50 85 V89 M35 76 H41 M59 76 H65 M40 66 L43.5 69.5 M60 66 L56.5 69.5 M40 86 L43.5 82.5 M60 86 L56.5 82.5",
    solid: star(50, 76, 4.5),
  },
  // A line, nearly cut.
  thread: {
    line: "M34 74 H46 M54 74 H66 M46 74 Q50 69 54 74",
    solid: "M50 58 L53 68 L50 70 L47 68 Z M50 90 L53 80 L50 78 L47 80 Z",
  },
  untouched: {
    line: "M50 60 L62 65 V75 C62 82 57 86 50 89 C43 86 38 82 38 75 V65 Z M44 74 L49 79 L57 69",
  },
  chain5: {
    line: "M36 74 a5 5 0 0 1 10 0 a5 5 0 0 1 -10 0 M45 74 a5 5 0 0 1 10 0 a5 5 0 0 1 -10 0 M54 74 a5 5 0 0 1 10 0 a5 5 0 0 1 -10 0",
  },
  captain: {
    solid:
      "M44 60 L47 65 V83 L44 88 L41 83 V65 Z M56 60 L59 65 V83 L56 88 L53 83 V65 Z",
  },
  sergeant: {
    line: "M38 69 L50 60 L62 69 M38 78 L50 69 L62 78 M38 87 L50 78 L62 87",
  },
  wins25: { line: "M39 63 V85 M45 63 V85 M51 63 V85 M57 63 V85 M35 81 L62 67" },
  duels10: {
    line: "M37 67 H57 M52 62 L57 67 L52 72 M63 81 H43 M48 76 L43 81 L48 86",
  },
  star: { solid: star(50, 74, 14) },
  puzzles10: {
    line: "M35 74 C40 66 45 63 50 63 C55 63 60 66 65 74 C60 82 55 85 50 85 C45 85 40 82 35 74 Z",
    solid: round(4.5),
  },
};

/**
 * A medal (0.102.0): cloth, metal and a drawing. Steel for service, a gold
 * star for an honour, and a legend black and white-hot. Static.
 */
export default function Medal({
  id,
  isBlank = false,
  className = "",
}: MedalProps) {
  const key = useId().replace(/:/g, "");
  const { grade } = MEDALS[id];
  const metal = METAL[grade];
  const { line, solid } = DRAWING[id];
  const body = isBlank ? "#141b24" : `url(#${key}-metal)`;
  const edge = isBlank ? "#3a4553" : metal.edge;
  const ink = isBlank ? "#4a5666" : metal.ink;
  return (
    <svg
      viewBox="0 0 100 124"
      aria-hidden="true"
      data-testid={`hp-medal-${id}`}
      data-grade={grade}
      data-blank={isBlank}
      className={className}
    >
      <defs>
        <linearGradient id={`${key}-metal`} x1="0.2" y1="0" x2="0.8" y2="1">
          {metal.stops.map((colour, i) => (
            <stop key={i} offset={[0, 0.38, 0.72, 1][i]} stopColor={colour} />
          ))}
        </linearGradient>
        <linearGradient id={`${key}-cloth`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </linearGradient>
        {grade === "legend" && !isBlank && (
          <radialGradient id={`${key}-light`}>
            <stop offset="0.45" stopColor="#a98bff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#a98bff" stopOpacity="0" />
          </radialGradient>
        )}
      </defs>
      {/* The ribbon, folded to a point at the ring. */}
      <path
        d="M29 2 H71 V28 L50 41 L29 28 Z"
        fill={isBlank ? "#10161e" : metal.ribbon}
        stroke={isBlank ? "#3a4553" : "none"}
      />
      {!isBlank && (
        <>
          <path
            d={
              grade === "legend"
                ? "M47.5 2 H52.5 V39.5 L50 41 L47.5 39.5 Z"
                : grade === "honour"
                  ? "M34 2 H39 V34.2 L34 31.1 Z M61 2 H66 V31.1 L61 34.2 Z"
                  : "M45 2 H55 V37.9 L50 41 L45 37.9 Z"
            }
            fill={metal.stripe}
          />
          <path d="M29 2 H71 V28 L50 41 L29 28 Z" fill={`url(#${key}-cloth)`} />
        </>
      )}
      {grade === "legend" && !isBlank && (
        <circle cx={50} cy={74} r={50} fill={`url(#${key}-light)`} />
      )}
      <circle
        cx={50}
        cy={41}
        r={4.5}
        fill="none"
        stroke={body}
        strokeWidth={2.4}
      />
      {metal.under && (
        <path
          d={metal.under}
          fill={isBlank ? "#10161e" : "#2b2350"}
          stroke={edge}
          strokeWidth={1}
          transform="rotate(22.5 50 74)"
        />
      )}
      <path
        d={metal.body}
        fill={body}
        stroke={edge}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <path d={round(24)} fill={edge} />
      <path
        d={round(22.6)}
        fill={isBlank ? "#0d131a" : metal.field}
        stroke={body}
        strokeWidth={1.2}
      />
      <g>
        {line && (
          <path
            d={line}
            fill="none"
            stroke={ink}
            strokeWidth={2.2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
        {solid && <path d={solid} fill={ink} />}
      </g>
      {/* The light along its top edge. */}
      {!isBlank && (
        <path
          d="M28.5 66 A23 23 0 0 1 50 50.5"
          fill="none"
          stroke="#fff"
          strokeOpacity={0.7}
          strokeWidth={1.4}
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
