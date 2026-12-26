import { thumbUrl } from "@/lib/bug-safari/art";
import type { Bug } from "@/lib/bug-safari/bugs";
import { PAPER } from "./kit";

/** A six-year-old's hand is about 130 mm from wrist to fingertip. */
const HAND = 130;

/** The real size: the bug beside a child's hand, both to the same scale. */
export default function SizeCard({ bug }: { bug: Bug }) {
  const wide = 104 + 18 + Math.max(bug.sizeMm, 60) + 10;
  const tall = Math.max(HAND, bug.sizeMm) + 20;
  const x = 122 + Math.max(0, (60 - bug.sizeMm) / 2);
  return (
    <figure
      className={`bs-pop pointer-events-none w-[min(100%,34rem)] rounded-[14px_22px_12px_24px] p-4 text-center shadow-2xl ${PAPER}`}
      data-testid="size-card"
    >
      <svg
        viewBox={`0 0 ${wide} ${tall}`}
        className="mx-auto max-h-[34dvh] w-full"
        role="img"
        aria-label={`${bug.name} next to a child's hand`}
      >
        <g
          transform={`translate(4 ${tall / 2 - 65})`}
          stroke="#5aa7d8"
          fill="#5aa7d8"
          strokeLinecap="round"
          strokeWidth="14"
        >
          <rect x="27" y="62" width="52" height="58" rx="20" stroke="none" />
          <path d="M34 72 27 24M48 66 46 12M62 66 65 15M74 74 83 33M34 100 11 72" />
          <rect x="35" y="106" width="36" height="24" rx="6" stroke="none" />
        </g>
        {bug.sizeMm < 26 && (
          <circle
            cx={x + bug.sizeMm / 2}
            cy={tall / 2}
            r={bug.sizeMm / 2 + 7}
            fill="none"
            stroke="#ffc83a"
            strokeWidth="2.5"
          />
        )}
        <image
          href={thumbUrl(bug.id)}
          x={x}
          y={(tall - bug.sizeMm) / 2}
          width={bug.sizeMm}
          height={bug.sizeMm}
          preserveAspectRatio="xMidYMid meet"
        />
      </svg>
      <figcaption className="mt-1 text-lg  sm:text-xl">
        Real size, next to a kid&apos;s hand
      </figcaption>
    </figure>
  );
}
