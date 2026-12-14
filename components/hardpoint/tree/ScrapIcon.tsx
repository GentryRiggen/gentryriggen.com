interface ScrapIconProps {
  className?: string;
}

/** Scrap: a worn hex nut in workshop brass. */
export default function ScrapIcon({ className = "size-5" }: ScrapIconProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path
        d="M10 1.5 17.4 5.75v8.5L10 18.5 2.6 14.25v-8.5z"
        className="fill-[#c99a3e] stroke-[#3b2a0c]"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      <path
        d="M10 1.5 17.4 5.75 10 10 2.6 5.75z"
        className="fill-[#f2cf7a]"
        opacity={0.55}
      />
      <circle
        cx={10}
        cy={10}
        r={3.6}
        className="fill-[#2a1d08] stroke-[#7a5a1c]"
        strokeWidth={1}
      />
      <path
        d="M7.2 8.4a3.6 3.6 0 0 1 4.6-1.3"
        className="stroke-[#f8e3a8]"
        strokeWidth={0.9}
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}
