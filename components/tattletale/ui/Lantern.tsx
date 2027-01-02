interface LanternProps {
  /** How many of its three flames are burning. */
  lit: number;
  /** It is the one that is chosen: it hangs a little nearer. */
  isOn: boolean;
  className?: string;
}

export const FLAME =
  "M0-11c3.400 4 4.600 6.400 4.600 8.800a4.600 4.600 0 0 1-9.200 0C-4.600-4.600-3.400-7 0-11Z";

/** A night, as a lantern: three candles in it, and a flame for each mark. */
export default function Lantern({ lit, isOn, className = "" }: LanternProps) {
  const metal = isOn ? "#ffdc98" : "#cdbf9d";
  return (
    <svg
      viewBox="0 0 64 68"
      aria-hidden="true"
      data-lit={lit}
      className={`overflow-visible transition-[filter] duration-200 motion-reduce:transition-none ${isOn ? "drop-shadow-[0_0_10px_rgba(255,190,90,.75)]" : "drop-shadow-[0_1px_3px_rgba(8,10,20,.8)]"} ${className}`}
    >
      <circle
        cx="32"
        cy="6"
        r="4.200"
        fill="none"
        stroke={metal}
        strokeWidth="1.800"
      />
      <path d="M13 19c5-6 11-8.500 19-8.500s14 2.500 19 8.500Z" fill={metal} />
      <path
        d="M12 21h40l-3.500 38h-33Z"
        fill={lit ? "#5a3312" : "#101a3c"}
        fillOpacity=".82"
        stroke={metal}
        strokeWidth="1.800"
        strokeLinejoin="round"
      />
      <path d="M11 59h42v3.500a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2Z" fill={metal} />
      {[0, 1, 2].map((i) => {
        const isLit = i < lit;
        const x = 21 + i * 11;
        return (
          <g key={i} transform={`translate(${x} 0)`}>
            <rect
              x="-3.200"
              y="46"
              width="6.400"
              height="12"
              rx="1.400"
              fill={isLit ? "#fff1cf" : "#8792b4"}
            />
            <path
              d="M0 46v-3"
              stroke={isLit ? "#6b3b18" : "#b9c2dc"}
              strokeWidth="1.300"
              strokeLinecap="round"
            />
            {isLit && (
              <g transform="translate(0 41.500)">
                <circle r="9" cy="-4" fill="#ffb64a" fillOpacity=".35" />
                <path d={FLAME} transform="scale(1.15)" fill="#ffb13c" />
                <path d={FLAME} transform="scale(.58)" fill="#fff6d8" />
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
