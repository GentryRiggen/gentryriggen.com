import { SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Seen } from "@/lib/tattletale/inside/types";

interface LeftProps {
  seen: Seen;
  /** "Gran has", or "You have": nobody has any yet, while you hide. */
  whose?: string;
  /** All the time there is for this, in seconds. */
  most?: number;
}

/** A candle's worth of time, and the pokes that are left. */
export default function Left({ seen, whose, most = 90 }: LeftProps) {
  const isGoing = seen.phase !== "count";
  const pokes = seen.seekers[0]?.pokes ?? 0;
  const left = seen.left ?? 0;
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 top-0 flex justify-center ${SAFE_TOP}`}
    >
      <div
        role="timer"
        data-testid="left"
        aria-label={`${Math.ceil(left)} seconds left`}
        className="mt-3 w-[min(34vw,22rem)] max-md:w-[24vw] max-sm:translate-x-3 max-sm:w-28"
      >
        <div className="h-1 rounded-full bg-[#fbf0d9]/20">
          <div className="h-full origin-left rounded-full bg-[#ffcf7a] shadow-[0_0_10px_1px_rgba(255,190,90,.8)] transition-transform duration-1000 ease-linear motion-reduce:transition-none">
            <svg
              aria-hidden="true"
              preserveAspectRatio="none"
              viewBox="0 0 90 4"
              className="block h-full w-full"
            >
              <rect
                x={isGoing ? Math.min(90, (left / most) * 90) : 90}
                width="90"
                height="4"
                fill="#3c3430"
              />
            </svg>
          </div>
        </div>
        {whose && (
          <div
            className="mt-2 flex justify-center gap-2 max-sm:gap-0.5"
            role="img"
            aria-label={`${whose} ${pokes} pokes left`}
            data-testid="pokes"
            data-left={pokes}
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <svg
                key={i}
                viewBox="0 0 24 24"
                aria-hidden="true"
                className={`size-5 drop-shadow-[0_0_3px_rgba(8,10,20,.9)] transition-opacity duration-300 ${i < pokes ? "text-[#ffdc98]" : "text-[#fbf0d9] opacity-25"}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="10" cy="10" r="6" />
                <path d="M14.500 14.500L21 21" />
                {i >= pokes && <path d="M6.500 13.500l7-7" />}
              </svg>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
