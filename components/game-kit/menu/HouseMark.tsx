interface HouseMarkProps {
  className?: string;
}

/** The site's own mark, in the colour of whatever it sits in. */
export default function HouseMark({ className = "" }: HouseMarkProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M15.6 8.4A5 5 0 1 0 17 12.4h-4.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
