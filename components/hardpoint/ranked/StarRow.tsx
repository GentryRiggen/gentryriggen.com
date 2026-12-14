interface StarRowProps {
  /** Stars held now. */
  filled: number;
  /** Stars that fill the rank (3, 4 or 5 since 0.15.0). */
  total: number;
  /** Stars that were just won (the last `gained` of `filled` pop in). */
  gained?: number;
  /** A star just lost, at this index (it falls away). */
  lostAt?: number | null;
  size?: "small" | "large";
  className?: string;
}

const STAR =
  "M12 1.5 L15.1 8.3 L22.5 9 L16.9 14 L18.6 21.3 L12 17.4 L5.4 21.3 L7.1 14 L1.5 9 L8.9 8.3 Z";

/** One star: amber when held, an outline when not. */
function Star({
  isFilled,
  className = "",
}: {
  isFilled: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`size-full ${className}`}
    >
      <path
        d={STAR}
        fill={isFilled ? "#ffc145" : "#0b0f14"}
        fillOpacity={isFilled ? 1 : 0.5}
        stroke={isFilled ? "#7c4204" : "#e6edf0"}
        strokeOpacity={isFilled ? 1 : 0.35}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Delays for the stars that pop in, one after the other. */
const POP_DELAY = ["[animation-delay:350ms]", "[animation-delay:800ms]"];

/**
 * The stars on your rank, as many as fill it. On the result card, a star just
 * won pops in and a star just lost falls away (once; nothing loops).
 */
export default function StarRow({
  filled,
  total,
  gained = 0,
  lostAt = null,
  size = "small",
  className = "",
}: StarRowProps) {
  const firstNew = filled - gained;
  return (
    <span
      role="img"
      aria-label={`${filled} of ${total} stars`}
      data-testid="hp-stars"
      data-filled={filled}
      className={`inline-flex items-center ${
        size === "large" ? "gap-2" : "gap-0.5"
      } ${className}`}
    >
      {Array.from({ length: total }, (_, i) => {
        const isFilled = i < filled;
        const isNew = isFilled && i >= firstNew;
        return (
          <span
            key={i}
            className={`relative block ${size === "large" ? (total > 4 ? "size-10" : "size-12") : "size-5"}`}
          >
            {isNew ? (
              <>
                <Star isFilled={false} className="absolute inset-0" />
                <Star
                  isFilled
                  className={`hp-star-in absolute inset-0 ${POP_DELAY[i - firstNew] ?? ""}`}
                />
              </>
            ) : (
              <Star isFilled={isFilled} />
            )}
            {lostAt === i && (
              <Star
                isFilled
                className="hp-star-out absolute inset-0 [animation-delay:350ms]"
              />
            )}
          </span>
        );
      })}
    </span>
  );
}
