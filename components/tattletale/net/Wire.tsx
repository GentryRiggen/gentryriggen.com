import type { ReactNode } from "react";

interface WireProps {
  children: ReactNode;
  /** Lights run along it: somebody is being looked for. */
  isLooking?: boolean;
  className?: string;
}

const HANG = "M-300-62Q-90-26-20 0Q200 60 420 0Q490-26 700-62";

/** A wire across the night, for things to hang on. */
export default function Wire({
  children,
  isLooking = false,
  className = "",
}: WireProps) {
  const line = {
    d: HANG,
    fill: "none",
    vectorEffect: "non-scaling-stroke",
  } as const;
  return (
    <div className={`relative w-full ${className}`}>
      <svg
        viewBox="0 0 400 40"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-10 w-full overflow-visible"
      >
        <path {...line} className="stroke-[#070c1f] stroke-[2.5]" />
        <path
          {...line}
          className={`stroke-[#ffdc98] stroke-[1.2] ${isLooking ? "tattle-look" : "opacity-35"}`}
        />
      </svg>
      {children}
    </div>
  );
}
