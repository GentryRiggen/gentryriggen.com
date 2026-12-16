interface ScrapIconProps {
  className?: string;
}

/** Scrap: a hex nut in one thin line of your faction's neon. */
export default function ScrapIcon({ className = "size-5" }: ScrapIconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={`shrink-0 fill-none stroke-[var(--hp-neon,#e4ff1a)] ${className}`}
      strokeWidth={1.4}
      strokeLinejoin="round"
    >
      <path d="M10 1.5 17.4 5.75v8.5L10 18.5 2.6 14.25v-8.5z" />
      <circle cx={10} cy={10} r={3.4} />
    </svg>
  );
}
