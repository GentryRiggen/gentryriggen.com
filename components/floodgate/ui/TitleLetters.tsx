import type { ValleyId } from "@/lib/floodgate/types";
import { LETTERS } from "./letterShapes";

/** That valley's own water: under the light, and down deep. */
const WATER: Record<ValleyId, readonly [string, string]> = {
  creek: ["#6ec4c0", "#1f6d7c"],
  canyon: ["#62c6b0", "#17706f"],
  volcano: ["#45b3b6", "#135571"],
  beach: ["#6fd3d4", "#1b7499"],
};

const { w, h, d } = LETTERS;
/** One wave and the next; the row is drawn this much too long, to slide. */
const WAVE = 76;
const LEVEL = 55;

function waves(high: number): string {
  const n = Math.ceil(w / WAVE) + 2;
  let path = `M${-WAVE} ${LEVEL}`;
  for (let i = 0; i < n * 2; i += 1)
    path += `q${WAVE / 4} ${i % 2 ? high : -high} ${WAVE / 2} 0`;
  return path;
}
const NEAR = waves(5);
const FAR = waves(7);
const deep = (surface: string) => `${surface}V${h + 40}H${-WAVE}z`;

interface TitleLettersProps {
  valley: ValleyId;
  className?: string;
}

/** The name, free over the valley, half full of its water. */
export default function TitleLetters({
  valley,
  className = "",
}: TitleLettersProps) {
  const [light, dark] = WATER[valley];
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      className={`block overflow-hidden ${className}`}
    >
      <defs>
        <clipPath id="fg-letters">
          <path d={d} />
        </clipPath>
        <linearGradient id="fg-letters-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.12" stopColor={light} />
          <stop offset="0.62" stopColor={dark} />
        </linearGradient>
      </defs>
      <g clipPath="url(#fg-letters)">
        <rect width={w} height={h} fill="#f4eee0" />
        {/* A new valley sets it swinging. */}
        <g key={valley} className="fg-slosh">
          <path className="fg-wave-far" d={deep(FAR)} fill={light} />
          <g className="fg-wave">
            <path d={deep(NEAR)} fill="url(#fg-letters-water)" />
            <path d={NEAR} fill="none" stroke="#fdfaf0" strokeWidth="1.3" />
          </g>
        </g>
      </g>
    </svg>
  );
}
