import { FLAME } from "./Lantern";

interface FlamesProps {
  /** How many are burning, of three (or so many). */
  lit: number;
  of?: number;
  /** In words, for whoever can't see them. */
  label: string;
  className?: string;
}

const IN = ["tattle-stamp-1", "tattle-stamp-2", "tattle-stamp-3"];

/** What a night is worth, as on its lantern: three flames, drawn on paper. */
export default function Flames({
  lit,
  of = 3,
  label,
  className = "",
}: FlamesProps) {
  return (
    <span
      role="img"
      aria-label={label}
      data-testid="flames"
      data-lit={lit}
      className={`flex ${className}`}
    >
      {IN.slice(0, of).map((stamp, i) => (
        <svg
          key={stamp}
          viewBox="-6 -12.5 12 16"
          aria-hidden="true"
          className={`h-full flex-none overflow-visible ${i < lit ? stamp : ""}`}
        >
          <path
            d={FLAME}
            fill={i < lit ? "#f5a32c" : "none"}
            stroke={i < lit ? "#b35a14" : "#b9a68a"}
            strokeWidth=".9"
            strokeLinejoin="round"
          />
          {i < lit && <path d={FLAME} transform="scale(.5)" fill="#fff0bd" />}
        </svg>
      ))}
    </span>
  );
}
