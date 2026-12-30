import type { ReactNode } from "react";
import type { Doodle } from "@/lib/quiz/doodles";
import { Strokes } from "./Drawing";

/**
 * Everything on his head is drawn twice: first a little bigger in the colour of
 * the line, and then in his own ink, so that a bright one has an edge.
 */
export type Coat = "edge" | "ink";
const GROWS = { edge: 5, ink: 0 };
const PAINT = {
  edge: ["fill-dunno-line stroke-dunno-line", "fill-dunno-line stroke-none"],
  ink: ["fill-dunno-body stroke-dunno-body", "fill-dunno-body stroke-none"],
};
const STALK = { edge: "stroke-dunno-line", ink: "stroke-dunno-body" };

/** His question mark is a stroke of a wet brush: heavy on top, then lifted. */
export const CURL =
  "M66 58 C52 55 49 34 61 17 C76 -5 110 -13 133 3 C155 19 154 50 135 66 C123 76 114 80 110 93 C107 100 98 100 95 92 C91 76 103 63 113 53 C122 43 121 29 110 24 C99 19 87 25 84 37 C81 49 77 60 66 58 Z";

type Brush = ReturnType<typeof brush>;
function brush(coat: Coat) {
  const [solid, dot] = PAINT[coat];
  const more = GROWS[coat];
  return {
    solid: (d: string, width = 6) => (
      <path
        d={d}
        strokeWidth={width + more}
        strokeLinejoin="round"
        className={solid}
      />
    ),
    stalk: (d: string, width: number) => (
      <path
        d={d}
        strokeWidth={width + more}
        strokeLinecap="round"
        className={`fill-none ${STALK[coat]}`}
      />
    ),
    dot: (cx: number, cy: number, r: number) => (
      <circle cx={cx} cy={cy} r={r + more / 2} className={dot} />
    ),
  };
}

/** The ones that are easy to tell in solid ink. All grow from 100, 90. */
const SOLID: Partial<Record<Doodle, (b: Brush) => ReactNode>> = {
  bang: (b) =>
    b.solid("M84 -6 C84 -20 117 -21 117 -6 L108 82 C107 92 95 92 94 82 Z"),
  bone: (b) => (
    <g transform="rotate(12 100 90)">
      {b.stalk("M100 76 L100 4", 22)}
      {b.dot(85, -8, 18)}
      {b.dot(116, -7, 18)}
      {b.dot(86, 80, 15)}
      {b.dot(114, 80, 15)}
    </g>
  ),
  moon: (b) => (
    <>
      {b.stalk("M100 92 L100 74", 16)}
      {b.solid(
        "M112 -14 C70 -10 52 26 68 56 C84 82 122 82 142 56 C112 60 92 42 92 20 C92 6 100 -8 112 -14 Z"
      )}
    </>
  ),
  sun: (b) => (
    <>
      {b.dot(100, 32, 21)}
      {b.stalk(
        "M100 90 L100 66 M100 -2 L100 -14 M134 32 L148 32 M66 32 L52 32 M124 8 L133 -1 M76 8 L67 -1 M124 56 L133 65 M76 56 L67 65",
        11
      )}
    </>
  ),
  clock: (b) => (
    <>
      {b.stalk("M64 32 a36 36 0 1 0 72 0 a36 36 0 1 0 -72 0", 13)}
      {b.stalk("M100 90 L100 70 M100 12 L100 34 L114 42", 10)}
    </>
  ),
  boat: (b) => (
    <>
      {b.stalk("M100 92 L100 66", 13)}
      {b.solid(
        "M48 46 L152 46 C146 64 130 70 100 70 C70 70 54 64 48 46 Z M96 34 L96 -16 L56 34 Z M110 34 L110 -4 L138 34 Z"
      )}
    </>
  ),
  pie: (b) => (
    <>
      {b.stalk("M100 92 L100 74", 15)}
      {b.solid(
        "M96 34 L96 -4 A38 38 0 1 0 134 34 Z M112 18 L112 -14 A32 32 0 0 1 144 18 Z"
      )}
    </>
  ),
};

/**
 * What stands on Dunno's head: his question mark, or what he has just got. Any
 * other drawing stands there on a short stalk, white inside.
 */
export default function Hair({ of }: { of: Doodle | "ask" }) {
  const shape = (coat: Coat) => {
    const b = brush(coat);
    if (of === "ask") return b.solid(CURL, 0.5);
    return SOLID[of]?.(b) ?? b.stalk("M100 92 L100 76", 11);
  };
  return (
    <>
      {shape("edge")}
      {shape("ink")}
      {of === "ask" ? (
        <path
          d="M69 28 C74 14 88 5 104 5"
          className="fill-none stroke-white"
          strokeWidth="6"
          strokeLinecap="round"
        />
      ) : (
        !SOLID[of] && (
          <g transform="translate(46 -32) scale(1.08)">
            <Strokes of={of} pen={7.5} fill="fill-dunno-blank" isInAir />
          </g>
        )
      )}
    </>
  );
}
