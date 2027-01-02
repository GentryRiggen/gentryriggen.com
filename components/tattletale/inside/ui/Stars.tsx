interface StarsProps {
  /** How many are lit, of five. */
  lit: number;
  className?: string;
}

const STAR =
  "M16 3.500l3.700 8 8.800 1-6.500 6 1.700 8.700L16 22.800l-7.700 4.400L10 18.500l-6.500-6 8.800-1Z";

/** Five stars in Gran's pencil: what a photo is worth, without reading. */
export default function Stars({ lit, className = "" }: StarsProps) {
  return (
    <span
      role="img"
      aria-label={`${lit} of 5 stars`}
      data-testid="stars"
      data-lit={lit}
      className={`flex ${className}`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <svg
          key={n}
          viewBox="0 0 32 32"
          aria-hidden="true"
          className={`h-full flex-none origin-center transition-[scale] duration-200 ease-[cubic-bezier(.3,1.9,.5,1)] motion-reduce:transition-none ${n <= lit ? "scale-100" : "scale-75"}`}
        >
          <path
            d={STAR}
            fill={n <= lit ? "#f0a830" : "none"}
            stroke={n <= lit ? "#a8641a" : "#b9a68a"}
            strokeWidth={n <= lit ? 1.6 : 1.8}
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}
