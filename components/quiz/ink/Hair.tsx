import type { ReactNode } from "react";
import type { Doodle } from "@/lib/quiz/doodles";
import { Strokes } from "./Drawing";

/** Everything grows from where his question mark does: 100, 90. */
const solid = (d: string) => (
  <path
    d={d}
    strokeWidth="8"
    strokeLinejoin="round"
    className="fill-dunno-ink"
  />
);
const stalk = (d: string, width: number) => <path d={d} strokeWidth={width} />;
const dot = (cx: number, cy: number, r: number) => (
  <circle cx={cx} cy={cy} r={r} className="fill-dunno-ink stroke-none" />
);

const ASK = <path d="M66 43 C66 6 136 4 136 44 C136 68 101 66 100 90" />;

/** The ones that are easy to tell in solid ink. */
const SOLID: Partial<Record<Doodle, ReactNode>> = {
  bang: solid("M84 -6 C84 -20 117 -21 117 -6 L108 82 C107 92 95 92 94 82 Z"),
  bone: (
    <g transform="rotate(12 100 90)">
      {stalk("M100 76 L100 4", 22)}
      {dot(85, -8, 18)}
      {dot(116, -7, 18)}
      {dot(86, 80, 15)}
      {dot(114, 80, 15)}
    </g>
  ),
  moon: (
    <>
      {stalk("M100 92 L100 74", 16)}
      {solid(
        "M112 -14 C70 -10 52 26 68 56 C84 82 122 82 142 56 C112 60 92 42 92 20 C92 6 100 -8 112 -14 Z"
      )}
    </>
  ),
  sun: (
    <>
      {dot(100, 32, 21)}
      {stalk(
        "M100 90 L100 66 M100 -2 L100 -14 M134 32 L148 32 M66 32 L52 32 M124 8 L133 -1 M76 8 L67 -1 M124 56 L133 65 M76 56 L67 65",
        11
      )}
    </>
  ),
  clock: (
    <>
      <circle cx="100" cy="32" r="36" strokeWidth="13" />
      {stalk("M100 90 L100 70 M100 12 L100 34 L114 42", 10)}
    </>
  ),
  boat: (
    <>
      {stalk("M100 92 L100 66", 13)}
      {solid(
        "M48 46 L152 46 C146 64 130 70 100 70 C70 70 54 64 48 46 Z M96 34 L96 -16 L56 34 Z M110 34 L110 -4 L138 34 Z"
      )}
    </>
  ),
  pie: (
    <>
      {stalk("M100 92 L100 74", 15)}
      {solid(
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
  if (of === "ask") return ASK;
  return (
    SOLID[of] ?? (
      <>
        {stalk("M100 92 L100 76", 11)}
        <g transform="translate(46 -32) scale(1.08)">
          <Strokes of={of} pen={7.5} fill="fill-dunno-page" />
        </g>
      </>
    )
  );
}
