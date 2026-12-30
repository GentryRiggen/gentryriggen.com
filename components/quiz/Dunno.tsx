import type { Doodle } from "@/lib/quiz/doodles";
import Hair from "./ink/Hair";

export type Pose =
  | "idle"
  | "talk"
  | "listen"
  | "think"
  | "shrug"
  | "cheer"
  /** No internet: eyes shut, waiting. */
  | "doze"
  /** Following along with something above him. */
  | "read"
  | "point"
  /** Pencil in hand. */
  | "write"
  /** Pleased with what hangs on the line. */
  | "up";

interface DunnoProps {
  pose: Pose;
  /** What he has just got, in place of his question mark. */
  hair?: Doodle;
  /** He swallows the question mark first, and then that pops out. */
  isGulping?: boolean;
  className?: string;
}

const LOOK: Record<Pose, [number, number]> = {
  idle: [0, 0],
  talk: [0, 1],
  listen: [5, 0],
  think: [4, -8],
  shrug: [-1, -5],
  cheer: [0, -3],
  doze: [0, 0],
  read: [5, -7],
  point: [6, -2],
  write: [5, 7],
  up: [2, -9],
};

const LEFT = "M54 168 C40 176 34 190 38 204";

const ARMS: Record<Pose, [string, string]> = {
  idle: [LEFT, "M146 168 C160 176 166 190 162 204"],
  talk: [LEFT, "M147 164 C168 164 178 152 180 138"],
  listen: [LEFT, "M147 166 C180 164 184 138 166 126"],
  think: [LEFT, "M144 180 C166 192 150 204 128 192"],
  shrug: ["M54 164 C32 172 18 160 14 138", "M146 164 C168 172 182 160 186 138"],
  cheer: ["M56 146 C38 136 26 116 26 92", "M144 146 C162 136 174 116 174 92"],
  doze: ["M54 172 C42 182 40 194 46 206", "M146 172 C158 182 160 194 154 206"],
  read: [LEFT, "M146 168 C160 176 166 190 162 204"],
  point: [LEFT, "M147 160 C168 156 188 146 204 130"],
  write: [LEFT, "M145 180 C160 192 176 194 190 184"],
  up: [LEFT, "M147 160 C172 152 182 132 180 108"],
};

/**
 * Dunno: a question mark with a face on its dot, who doesn't know either and
 * doesn't mind. Drawn in one ink, so it is the same person everywhere.
 */
export default function Dunno({
  pose,
  hair,
  isGulping,
  className = "",
}: DunnoProps) {
  const [dx, dy] = LOOK[pose];
  const [left, right] = ARMS[pose];
  const hands = [left, right].map((arm) => {
    const [y, x] = arm.split(/[ C]+/).reverse();
    return [Number(x), Number(y)];
  });
  return (
    <svg
      viewBox="0 0 200 222"
      aria-hidden="true"
      className={`shrink-0 overflow-visible ${className}`}
    >
      <g
        className="fill-none stroke-dunno-ink"
        strokeWidth="21"
        strokeLinecap="round"
      >
        {isGulping && (
          <g className="dunno-gulp">
            <Hair of="ask" />
          </g>
        )}
        <g
          className={
            isGulping ? "dunno-pop" : pose === "think" ? "dunno-sway" : ""
          }
        >
          <Hair of={hair ?? "ask"} />
        </g>
      </g>
      <g className={pose === "shrug" ? "dunno-shrug" : ""}>
        <g
          className="fill-none stroke-dunno-ink"
          strokeWidth="9"
          strokeLinecap="round"
        >
          <path d={left} />
          <path d={right} />
        </g>
        {hands.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="9" className="fill-dunno-ink" />
        ))}
      </g>
      <circle cx="100" cy="164" r="53" className="fill-dunno-ink" />
      {pose === "doze" ? (
        <g
          className="fill-none stroke-white"
          strokeWidth="5"
          strokeLinecap="round"
        >
          <path d="M68 156 q12 9 24 0" />
          <path d="M108 156 q12 9 24 0" />
        </g>
      ) : (
        <g className="dunno-blink">
          <ellipse cx="81" cy="153" rx="15" ry="18" className="fill-white" />
          <ellipse cx="119" cy="153" rx="15" ry="18" className="fill-white" />
          <g className={pose === "read" ? "dunno-eyes" : ""}>
            <circle
              cx={81 + dx}
              cy={155 + dy}
              r="6.5"
              className="fill-dunno-ink"
            />
            <circle
              cx={119 + dx}
              cy={155 + dy}
              r="6.5"
              className="fill-dunno-ink"
            />
          </g>
        </g>
      )}
      {pose === "cheer" ? (
        <path
          d="M84 182 h32 a16 15 0 0 1 -32 0 z"
          className="fill-white stroke-white"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      ) : pose === "talk" ? (
        <ellipse
          cx="100"
          cy="189"
          rx="12"
          ry="7"
          className="dunno-chat fill-white"
        />
      ) : (
        <path
          d={pose === "shrug" ? "M86 189 q16 9 27 -4" : "M89 188 q11 6 22 0"}
          className="fill-none stroke-white"
          strokeWidth="5"
          strokeLinecap="round"
        />
      )}
      {pose === "write" && (
        <g
          transform="translate(190 184) rotate(38)"
          className="stroke-dunno-ink"
          strokeWidth="5"
          strokeLinejoin="round"
        >
          <path
            d="M-8 -66 L8 -66 L8 16 L0 34 L-8 16 Z"
            className="fill-dunno-sun"
          />
          <path d="M-4 25 L4 25 L0 34 Z" className="fill-dunno-ink" />
          <path d="M-8 16 L8 16" />
        </g>
      )}
    </svg>
  );
}
