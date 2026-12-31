import { DISPLAY } from "../../look";
import type { Geometry } from "./geometry";

const slabOf = ({ slab }: Geometry) => ({
  x: -slab.width / 2,
  width: slab.width,
  height: slab.height,
  rx: slab.height / 2,
});

/** Something to stand on, with the middle of its top at 0, 0. */
export function Slab({ g }: { g: Geometry }) {
  return <rect {...slabOf(g)} className="fill-dunno-body" />;
}

/** Where there was one, or could be. */
export function DottedSlab({ g }: { g: Geometry }) {
  return (
    <rect
      {...slabOf(g)}
      strokeWidth="2.5"
      strokeDasharray="8 7"
      className="fill-none stroke-dunno-soft"
    />
  );
}

/** Two legs under it: this one isn't going anywhere. */
export function Props({ g }: { g: Geometry }) {
  const { unit: u, slab } = g;
  const [x, long] = [slab.width * 0.3, 0.62 * u];
  return (
    <path
      data-props=""
      d={`M${-x} ${slab.height - 4} V${long} M${x} ${slab.height - 4} V${long}`}
      strokeWidth={Math.max(6, 0.08 * u)}
      strokeLinecap="round"
      className="fill-none stroke-dunno-sun"
    />
  );
}

/** An answer, on a card under its ledge. */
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
      <rect
        x={-sheet.width / 2}
        width={sheet.width}
        height={sheet.height}
        rx={0.16 * g.unit}
        strokeWidth="1.5"
        className={
          isRight ? "fill-dunno-sun" : "fill-dunno-page stroke-dunno-shade"
        }
      />
      <text
        x="0"
        y={sheet.height * 0.55}
        fontSize={g.unit * (digits > 2 ? 0.5 : 0.62)}
        textAnchor="middle"
        dominantBaseline="central"
        className={`${DISPLAY} fill-dunno-ink font-semibold`}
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
            d={`M${-width / 2} 0 L${width / 2} 1 L${width * 0.36} ${g.slab.height} L${-width * 0.44} ${g.slab.height * 0.86} Z`}
            className="dunno-crumb fill-dunno-body"
          />
        </g>
      ))}
    </>
  );
}

/** How far each drop flies, and which way: up and out from under its feet. */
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

/** Where it comes down. */
export function Splash({ g }: { g: Geometry }) {
  const size = g.unit / 130;
  return (
    <g transform={`scale(${size})`}>
      {FLECKS.map(([turn, far, r]) => (
        <g
          key={turn}
          transform={`rotate(${turn}) translate(36 0) scale(${far})`}
        >
          <circle r={r / far} className="dunno-fleck fill-dunno-body" />
        </g>
      ))}
    </g>
  );
}
