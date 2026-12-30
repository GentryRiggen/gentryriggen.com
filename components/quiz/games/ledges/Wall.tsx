import { memo, type RefObject } from "react";
import type { Doodle } from "@/lib/quiz/doodles";
import type { Run, Slot } from "@/lib/quiz/games/ledges/run";
import { Strokes } from "../../ink/Drawing";
import { HAND } from "../../look";
import { slotX, LINE_OVER, type Geometry } from "./geometry";
import {
  Crumbs,
  DottedSlab,
  Marks,
  Props,
  Sheet,
  Slab,
  Splash,
} from "./LedgeArt";
import type { StageState } from "./stage";

const SLOTS: Slot[] = [0, 1, 2];

/** What there is to climb past, from the ground to the moon and on. */
const SIGHTS: Doodle[] = [
  "ant",
  "crab",
  "bug",
  "house",
  "bee",
  "bat",
  "kite",
  "plane",
  "snow",
  "sun",
  "moon",
  "star",
  "robot",
  "whale",
];
const SIGHT_EVERY = 3;

interface WallProps {
  g: Geometry;
  state: StageState;
  /** The ink under him, which is made shorter as it runs out. */
  ink: RefObject<SVGGElement | null>;
  drips: RefObject<SVGGElement | null>;
}

/**
 * The wall by itself, with the ground at 0 and up the page being up. Only what
 * is near him is there. It is drawn again when something happens, and not for
 * every frame.
 */
function Wall({ g, state, ink, drips }: WallProps) {
  const { run, is, was, splash } = state;
  const { height } = run;
  const near = Array.from({ length: 8 }, (_, i) => height - 3 + i).filter(
    (row) => row >= 0
  );
  const at = (row: number, slot: Slot) =>
    `translate(${slotX(g, slot)} ${-row * g.rise})`;
  const isMissing = is === "missing";
  const isUp = is === "asking" || is === "hopping";
  const isWhole = run.asked.inkMs === null;
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 h-px w-full overflow-visible"
    >
      <Ruler g={g} rows={near} />
      {near.map((row) => (
        <Sight key={row} g={g} row={row} isPassed={run.top >= row} />
      ))}
      <BestLine g={g} run={run} />

      {/* Where he has been, and is. The ground is no ledge. */}
      {run.path.map((slot, row) =>
        row === 0 || row < height - 3 ? null : (
          <g key={`${row} ${slot}`} transform={at(row, slot)}>
            <Marks g={g} height={row} />
            {row < height || is === "hopping" || is === "resting" ? (
              <Slab g={g} />
            ) : is === "falling" ? (
              <DottedSlab g={g} />
            ) : isMissing || isWhole ? (
              <>
                {!isMissing && run.asked.isNew && <Props g={g} />}
                <Slab g={g} />
              </>
            ) : (
              <>
                <DottedSlab g={g} />
                <g ref={ink}>
                  <Slab g={g} />
                </g>
                <g ref={drips}>
                  {[-1, 1].map((side) => (
                    <g
                      key={side}
                      transform={`translate(${side} ${g.slab.height + 2})`}
                    >
                      <circle
                        r={0.045 * g.unit}
                        className="dunno-drip fill-dunno-body"
                      />
                    </g>
                  ))}
                </g>
              </>
            )}
          </g>
        )
      )}

      {/* The one he left, on a miss: it goes with the other. */}
      {isMissing && was && was.height > 0 && (
        <Broken key="own" g={g} at={at(was.height, was.from)} />
      )}

      {/* The last three, on their way out. */}
      {was &&
        (is === "hopping" || isMissing || is === "resting") &&
        SLOTS.map((slot) => {
          const isRight = slot === was.asked.slot;
          const value = was.asked.choices[slot];
          const place = at(was.height + 1, slot);
          if (was.isRight) {
            return (
              <g key={`was ${was.height} ${slot}`} transform={place}>
                {isRight ? (
                  <g className="dunno-letgo">
                    <Sheet g={g} value={value} isRight />
                  </g>
                ) : (
                  <g className="dunno-letgo">
                    <Slab g={g} />
                    <Sheet g={g} value={value} />
                  </g>
                )}
              </g>
            );
          }
          if (slot === was.tapped) {
            return (
              <g key={`was ${slot}`} transform={place}>
                <Crumbs g={g} />
                <g className="dunno-letgo">
                  <Sheet g={g} value={value} />
                </g>
              </g>
            );
          }
          return (
            <g key={`was ${slot}`} transform={place}>
              {/* The right one is there for as long as he is up there. */}
              <g
                className={`dunno-letgo ${isRight ? "[animation-delay:0.9s]" : ""}`}
              >
                <Slab g={g} />
                <Sheet g={g} value={value} isRight={isRight} />
              </g>
            </g>
          );
        })}

      {isUp &&
        SLOTS.map((slot) => (
          <g
            key={`${run.climber.asked} ${slot}`}
            transform={at(height + 1, slot)}
          >
            <g className="dunno-rise">
              <Slab g={g} />
              <Sheet g={g} value={run.asked.choices[slot]} />
            </g>
          </g>
        ))}

      {splash && (
        <g key={splash.n} transform={at(splash.height, splash.slot)}>
          <Splash g={g} />
        </g>
      )}
    </svg>
  );
}
export default memo(Wall);

function Broken({ g, at }: { g: Geometry; at: string }) {
  return (
    <g transform={at}>
      <Crumbs g={g} />
    </g>
  );
}

/** Ledges up, along the edge, as on the door where they are measured. */
function Ruler({ g, rows }: { g: Geometry; rows: number[] }) {
  return (
    <g className="stroke-dunno-shade" strokeWidth="4" strokeLinecap="round">
      {rows.flatMap((row) =>
        [0, 0.25, 0.5, 0.75].map((part) => {
          const y = -(row + part) * g.rise;
          const long = (part === 0 ? 0.24 : 0.1) * g.unit + 5;
          return (
            <g key={row + part}>
              <path d={`M0 ${y} H${g.width}`} strokeWidth="2" opacity="0.6" />
              <path d={`M-4 ${y} h${long}`} />
            </g>
          );
        })
      )}
      {rows.map((row) =>
        row === 0 ? null : (
          <text
            key={row}
            x={0.08 * g.unit}
            y={-row * g.rise - 0.1 * g.unit}
            fontSize={0.26 * g.unit}
            className={`${HAND} fill-dunno-line stroke-none opacity-55`}
          >
            {row}
          </text>
        )
      )}
    </g>
  );
}

/** Only dots until he is past it, and then in colour, like all he gets to know. */
function Sight({
  g,
  row,
  isPassed,
}: {
  g: Geometry;
  row: number;
  isPassed: boolean;
}) {
  if (row % SIGHT_EVERY !== 2) return null;
  const n = Math.floor(row / SIGHT_EVERY);
  const size = 0.5 * g.unit;
  // Between two of the places he can stand.
  const x = (g.width * (n % 2 ? 2 : 1)) / 3 - size / 2;
  const y = -row * g.rise - 0.98 * g.unit;
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 100})`}>
      <Strokes
        of={SIGHTS[n % SIGHTS.length]}
        as={isPassed ? "known" : "drying"}
        pen={6}
        isInAir
      />
    </g>
  );
}

function BestLine({ g, run }: { g: Geometry; run: Run }) {
  const { line, top } = run;
  if (line === 0) return null;
  const isPassed = top > line;
  const { unit: u, width: w } = g;
  const words = isPassed ? "new best!" : "my best";
  const wide = (isPassed ? 1.18 : 0.98) * u;
  return (
    <g transform={`translate(0 ${-line * g.rise - LINE_OVER * u})`}>
      <path
        d={`M-6 2 C${w * 0.2} -5 ${w * 0.3} 6 ${w * 0.5} 1 C${w * 0.7} -5 ${w * 0.84} 5 ${w + 6} -1`}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={isPassed ? undefined : "16 12"}
        className="fill-none stroke-dunno-line"
      />
      <g transform={`translate(${w - wide - 0.1 * u} ${-0.2 * u}) rotate(-2)`}>
        <rect
          width={wide}
          height={0.4 * u}
          rx="7"
          strokeWidth="3.5"
          className="fill-dunno-sun stroke-dunno-ink"
        />
        <text
          x={wide / 2}
          y={0.21 * u}
          fontSize={0.29 * u}
          textAnchor="middle"
          dominantBaseline="central"
          className={`${HAND} fill-dunno-ink`}
        >
          {words}
        </text>
      </g>
    </g>
  );
}
