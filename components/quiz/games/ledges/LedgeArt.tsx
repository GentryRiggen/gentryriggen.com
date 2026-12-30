import { inkPath } from "../../ink/inkPath";
import { DISPLAY } from "../../look";
import type { Geometry } from "./geometry";

const PEN = {
  strokeWidth: 4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** The path of a ledge, with the middle of its top at 0, 0. */
const slabPath = ({ slab }: Geometry) =>
  inkPath({ ...slab, corner: slab.height * 0.45, pen: 4, wobble: 1.6 });

/** A stroke of ink to stand on. */
export function Slab({ g }: { g: Geometry }) {
  return (
    <path
      {...PEN}
      d={slabPath(g)}
      transform={`translate(${-g.slab.width / 2} 0)`}
      className="fill-dunno-body stroke-dunno-line"
    />
  );
}

/** Where there was one, or could be. */
export function DottedSlab({ g }: { g: Geometry }) {
  return (
    <path
      {...PEN}
      d={slabPath(g)}
      strokeDasharray="1 11"
      transform={`translate(${-g.slab.width / 2} 0)`}
      className="fill-none stroke-dunno-line"
    />
  );
}

/** Two pencils under it: this one isn't going anywhere. */
export function Props({ g }: { g: Geometry }) {
  const { unit: u, slab } = g;
  const long = 0.62 * u;
  const thick = Math.max(9, 0.1 * u);
  return (
    <g data-props="">
      {[-1, 1].map((side) => (
        <g
          key={side}
          transform={`translate(${side * slab.width * 0.4} ${slab.height - 3}) rotate(${side * 34})`}
          {...PEN}
          strokeWidth={3.5}
          className="stroke-dunno-ink"
        >
          <path
            d={`M${-thick / 2} 0 H${thick / 2} V${long} L0 ${long + thick * 1.5} L${-thick / 2} ${long} Z`}
            className="fill-dunno-sun"
          />
          <path
            d={`M${-thick / 5} ${long + thick * 0.95} H${thick / 5} L0 ${long + thick * 1.5} Z`}
            className="fill-dunno-ink"
          />
          <path d={`M${-thick / 2} ${long} H${thick / 2}`} />
        </g>
      ))}
    </g>
  );
}

/** An answer, pegged up under its ledge. */
export function Sheet({
  g,
  value,
  isRight,
}: {
  g: Geometry;
  value: number;
  /** It was this one. */
  isRight?: boolean;
}) {
  const { sheet, slab } = g;
  const top = slab.height + 0.1 * g.unit;
  const digits = String(value).length;
  return (
    <g transform={`translate(0 ${top})`}>
      <path
        {...PEN}
        d={inkPath({ ...sheet, corner: 9, pen: 4, wobble: 2 })}
        transform={`translate(${-sheet.width / 2} 0)`}
        className={`stroke-dunno-ink ${isRight ? "fill-dunno-sun" : "fill-dunno-page"}`}
      />
      {[-1, 1].map((side) => (
        <path
          key={side}
          {...PEN}
          strokeWidth={3}
          d={`M-4 ${-0.13 * g.unit} H4 L3.5 ${0.09 * g.unit} H-3.5 Z`}
          transform={`translate(${side * sheet.width * 0.32} 0)`}
          className="fill-dunno-body stroke-dunno-line"
        />
      ))}
      <text
        x="0"
        y={sheet.height * 0.55}
        fontSize={g.unit * (digits > 2 ? 0.5 : 0.62)}
        textAnchor="middle"
        dominantBaseline="central"
        className={`${DISPLAY} fill-dunno-ink font-extrabold`}
      >
        {value}
      </text>
    </g>
  );
}

const PIECES = [-0.38, -0.13, 0.12, 0.37];

/** A wrong one, coming apart. */
export function Crumbs({ g }: { g: Geometry }) {
  const width = g.slab.width / 4.3;
  return (
    <>
      {PIECES.map((at, i) => (
        <g
          key={at}
          transform={`translate(${at * g.slab.width} 0) scale(${i % 2 ? -1 : 1} ${1 + i * 0.12})`}
        >
          <path
            {...PEN}
            strokeWidth={3}
            d={`M${-width / 2} 0 L${width / 2} 1 L${width * 0.36} ${g.slab.height} L${-width * 0.44} ${g.slab.height * 0.86} Z`}
            className="dunno-crumb fill-dunno-body stroke-dunno-line"
          />
        </g>
      ))}
    </>
  );
}

/** How far each drop flies, and which way: up and out from under his feet. */
const FLECKS = [
  [-168, 1.5, 5],
  [-152, 1.9, 7],
  [-131, 1.3, 4],
  [-112, 1.7, 5],
  [-88, 1.2, 3.5],
  [-66, 1.8, 6],
  [-47, 1.35, 4],
  [-29, 2, 6.5],
  [-11, 1.4, 5],
] as const;

/** Ink, where he comes down. */
export function Splash({ g }: { g: Geometry }) {
  const size = g.unit / 130;
  return (
    <g transform={`scale(${size})`}>
      {FLECKS.map(([turn, far, r]) => (
        <g
          key={turn}
          transform={`rotate(${turn}) translate(36 0) scale(${far})`}
        >
          <circle
            r={r / far}
            className="dunno-fleck fill-dunno-body stroke-dunno-line"
            strokeWidth={2 / far}
          />
        </g>
      ))}
    </g>
  );
}

/** What stays on the paper afterwards: he has been here. */
export function Marks({ g, height }: { g: Geometry; height: number }) {
  const side = height % 2 ? 1 : -1;
  const at = (g.slab.width / 2 + 0.09 * g.unit) * side;
  const r = 0.045 * g.unit;
  return (
    <g className="fill-dunno-body">
      <circle cx={at} cy={-r * 1.6} r={r} />
      <circle cx={at + side * r * 2.4} cy={r * 0.8} r={r * 0.55} />
      <circle cx={-at * 0.96} cy={r * 0.2} r={r * 0.7} />
    </g>
  );
}
