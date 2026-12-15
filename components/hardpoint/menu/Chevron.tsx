interface ChevronProps {
  direction?: "left" | "right";
  className?: string;
}

/** A thin arrowhead: back on the left, more on the right. */
export default function Chevron({
  direction = "right",
  className = "size-4",
}: ChevronProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d={
          direction === "left"
            ? "M10.5 2.5 5 8l5.5 5.5"
            : "M5.5 2.5 11 8l-5.5 5.5"
        }
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </svg>
  );
}
