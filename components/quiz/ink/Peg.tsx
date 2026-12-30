/** Holds a sheet to the line, which goes through it at 0, 0. */
export default function Peg({ fill }: { fill: string }) {
  return (
    <g className="stroke-dunno-line" strokeWidth="3" strokeLinejoin="round">
      <path
        d="M-6 -18 L6 -18 L5 16 L1.5 16 L0 3 L-1.5 16 L-5 16 Z"
        className={fill}
      />
      <path d="M-6 -6 L6 -6" />
    </g>
  );
}
