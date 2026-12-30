import type { ReactNode } from "react";
import type { Doodle } from "@/lib/quiz/doodles";
import Hair from "./ink/Hair";

export type Pose =
  /** Curious: whatever is next? */
  | "idle"
  | "talk"
  /** A hand behind his ear. */
  | "listen"
  | "think"
  /** Puzzled, and not at all sorry about it. */
  | "shrug"
  | "cheer"
  /** No internet: eyes shut, waiting. */
  | "doze"
  /** Following along with something above him. */
  | "read"
  /** Explaining something. */
  | "point"
  /** Pencil in hand, and the tip of his tongue out. */
  | "write"
  /** Proud of what hangs on the line. */
  | "up";

interface DunnoProps {
  pose: Pose;
  /** What he has just got, in place of his question mark. */
  hair?: Doodle;
  /** He swallows the question mark first, and then that pops out. */
  isGulping?: boolean;
  className?: string;
}

/** Hanging down, and forgotten about. */
const DOWN = {
  left: ["M48 170 C34 172 25 181 26 193", 26, 194],
  right: ["M152 170 C166 172 175 181 174 193", 174, 194],
} as const;
type Arm = readonly [d: string, x: number, y: number];
type Mouth =
  | "smirk"
  | "smile"
  | "talk"
  | "small"
  | "side"
  | "wavy"
  | "grin"
  | "tongue"
  | "sleep";

interface Look {
  /** Where he looks. */
  eyes: readonly [number, number];
  /** How far down each lid is, 0 to 1. */
  lids?: readonly [number, number];
  /** Each brow: how high, and how it tilts. */
  brows: readonly [number, number, number, number];
  mouth: Mouth;
  left?: Arm;
  right?: Arm;
  /** This hand comes in front of him. */
  isRightInFront?: boolean;
  /** How his curl stands: degrees, and how tall. */
  curl?: readonly [number, number];
  /** Something about him that is always moving a little. */
  moves?: string;
  curlMoves?: string;
}

const LOOKS: Record<Pose, Look> = {
  idle: {
    eyes: [5, -3],
    lids: [0, 0.16],
    brows: [-5, -6, 2, 4],
    mouth: "smirk",
    moves: "dunno-breathe",
  },
  talk: {
    eyes: [1, 1],
    brows: [-3, -4, -3, 6],
    mouth: "talk",
    right: ["M150 172 C170 168 180 156 180 142", 180, 141],
    curlMoves: "dunno-bob",
  },
  listen: {
    eyes: [7, -2],
    brows: [-6, -6, -7, 8],
    mouth: "small",
    right: ["M150 178 C182 184 192 160 170 142", 166, 138],
    isRightInFront: true,
    curl: [10, 1],
    curlMoves: "dunno-bob",
  },
  think: {
    eyes: [6, -9],
    lids: [0.12, 0],
    brows: [2, 8, -8, 6],
    mouth: "side",
    right: ["M152 186 C172 200 150 214 130 203", 126, 201],
    isRightInFront: true,
    curlMoves: "dunno-sway",
  },
  shrug: {
    eyes: [-3, -7],
    lids: [0, 0.2],
    brows: [-8, -12, 1, -6],
    mouth: "wavy",
    left: ["M50 172 C30 176 14 166 12 146", 12, 143],
    right: ["M150 172 C170 176 186 166 188 146", 188, 143],
    curl: [-9, 1],
  },
  cheer: {
    eyes: [0, -4],
    brows: [-8, -10, -8, 10],
    mouth: "grin",
    left: ["M52 150 C34 140 22 120 24 98", 24, 95],
    right: ["M148 150 C166 140 178 120 176 98", 176, 95],
    curl: [0, 1.06],
  },
  doze: {
    eyes: [0, 0],
    lids: [1, 1],
    brows: [5, -4, 5, 4],
    mouth: "sleep",
    curl: [17, 0.88],
    moves: "dunno-snooze",
  },
  read: {
    eyes: [6, -8],
    brows: [-2, 0, -4, 5],
    mouth: "small",
    moves: "dunno-breathe",
  },
  point: {
    eyes: [7, -3],
    lids: [0.12, 0],
    brows: [-2, 4, -7, 8],
    mouth: "smile",
    right: ["M150 170 C168 168 184 156 198 140", 200, 137],
    curlMoves: "dunno-bob",
  },
  write: {
    eyes: [7, 7],
    lids: [0.26, 0.26],
    brows: [2, 6, 2, -4],
    mouth: "tongue",
    right: ["M148 186 C162 196 176 196 188 187", 190, 185],
    curl: [6, 1],
  },
  up: {
    eyes: [4, -9],
    brows: [-6, -8, -6, 8],
    mouth: "smile",
    left: ["M50 170 C28 168 24 190 46 196", 50, 195],
    right: ["M150 168 C172 158 182 136 180 112", 180, 109],
    curl: [4, 1.02],
  },
};

/** A drop too heavy to be round, with a splash at one side, on two short feet. */
const BLOT =
  "M98 108 C119 106 137 114 147 129 C152 126 160 125 162 130 C164 135 158 140 155 144 C160 155 160 168 156 179 C153 188 148 194 142 199 C148 202 152 207 148 212 C144 217 131 217 124 213 C109 218 92 218 77 213 C70 217 56 217 52 211 C49 206 53 201 58 198 C50 191 45 182 43 171 C40 138 64 111 98 108 Z";

const INK = "fill-none stroke-dunno-on";

const MOUTHS: Record<Mouth, ReactNode> = {
  smirk: <path d="M87 191 C97 198 110 197 118 187 L122 185" />,
  smile: <path d="M83 188 C91 200 113 201 121 186" />,
  small: <path d="M95 193 C100 196 106 196 110 192" />,
  side: <path d="M90 194 C96 189 101 197 107 191" />,
  wavy: <path d="M84 192 C90 187 95 187 100 191 C105 195 111 195 118 188" />,
  sleep: <path d="M97 193 C101 196 106 196 109 193" />,
  talk: (
    <g className="dunno-chat stroke-none">
      <ellipse cx="102" cy="193" rx="13" ry="9" className="fill-dunno-on" />
      <ellipse cx="102" cy="198" rx="7" ry="3.4" className="fill-dunno-story" />
    </g>
  ),
  // One gap in it, as there is at that age.
  grin: (
    <>
      <path
        d="M76 184 C90 188 114 188 128 181 C127 200 116 209 102 209 C89 209 78 201 76 184 Z"
        className="fill-white stroke-white"
        strokeWidth="2.5"
      />
      <path
        d="M88 203 C95 196 110 196 116 202 C108 211 96 211 88 203 Z"
        className="fill-dunno-story stroke-none"
      />
      <path d="M106 187 L106 194" className="stroke-dunno-body" />
    </>
  ),
  tongue: (
    <>
      <path d="M86 194 C95 198 106 198 114 192" />
      <path
        d="M106 196 C106 206 119 206 118 193 Z"
        className="fill-dunno-story stroke-none"
      />
    </>
  ),
};

function Eye({
  at: [x, y],
  size: [rx, ry],
  look: [dx, dy],
  lid,
  isReading,
}: {
  at: readonly [number, number];
  size: readonly [number, number];
  look: readonly [number, number];
  lid: number;
  isReading: boolean;
}) {
  if (lid === 1) {
    return (
      <path
        d={`M${x - rx + 2} ${y + 2} q${rx - 2} 11 ${2 * rx - 4} 0`}
        className={INK}
        strokeWidth="5"
        strokeLinecap="round"
      />
    );
  }
  const r = rx * 0.49;
  return (
    <g>
      <g className="dunno-blink">
        <ellipse cx={x} cy={y} rx={rx} ry={ry} className="fill-white" />
        <g className={isReading ? "dunno-eyes" : ""}>
          <ellipse
            cx={x + dx}
            cy={y + dy}
            rx={r}
            ry={r * 1.12}
            className="fill-[#10252d]"
          />
          <circle
            cx={x + dx + r * 0.36}
            cy={y + dy - r * 0.46}
            r={r * 0.32}
            className="fill-white"
          />
        </g>
      </g>
      {/* His own ink, so only its lower edge shows. */}
      {lid > 0 && (
        <path
          d={`M${x - rx - 1.5} ${y - ry - 2} h${2 * rx + 3} v${2 * ry * lid + 1} q${-rx - 1.5} ${-ry * 0.24} ${-2 * rx - 3} 0 Z`}
          className="fill-dunno-body"
        />
      )}
    </g>
  );
}

const Brow = ({
  at,
  tilt,
}: {
  at: readonly [number, number];
  tilt: number;
}) => (
  <path
    d="M-12 3 C-6 -3 5 -4 12 1"
    transform={`translate(${at[0]} ${at[1]}) rotate(${tilt})`}
    className={INK}
    strokeOpacity="0.72"
    strokeWidth="5.5"
    strokeLinecap="round"
  />
);

function Reach({
  arm: [d, x, y],
  isInFront,
}: {
  arm: Arm;
  isInFront?: boolean;
}) {
  return (
    <>
      {/* Ink on ink: a gap round it, as a pen would leave. */}
      {isInFront && (
        <circle cx={x} cy={y} r="14.5" className="fill-dunno-paper" />
      )}
      <path
        d={d}
        className="fill-none stroke-dunno-line"
        strokeWidth="9.5"
        strokeLinecap="round"
      />
      <circle cx={x} cy={y} r="11" className="fill-dunno-line" />
      <circle cx={x} cy={y} r="8.4" className="fill-dunno-body" />
    </>
  );
}

function Pencil() {
  return (
    <g
      transform="translate(196 186) rotate(38)"
      className="stroke-dunno-ink"
      strokeWidth="5"
      strokeLinejoin="round"
    >
      <path
        d="M-8 -62 L8 -62 L8 16 L0 34 L-8 16 Z"
        className="fill-dunno-sun"
      />
      <path d="M-4 25 L4 25 L0 34 Z" className="fill-dunno-ink" />
      <path d="M-8 16 L8 16" />
    </g>
  );
}

/**
 * Dunno: a blot of ink with a question mark for hair, who doesn't know either
 * and rather likes it. One drawing with parts that move, so he is the same
 * somebody everywhere. He is in whichever ink [data-ink] says.
 */
export default function Dunno({
  pose,
  hair,
  isGulping,
  className = "",
}: DunnoProps) {
  const look = LOOKS[pose];
  const { eyes, lids = [0, 0], brows, isRightInFront } = look;
  const { left = DOWN.left, right = DOWN.right } = look;
  const [tilt, tall] = look.curl ?? [0, 1];
  return (
    <svg
      viewBox="0 0 200 222"
      aria-hidden="true"
      data-pose={pose}
      className={`shrink-0 overflow-visible ${className}`}
    >
      <g className={pose === "shrug" ? "dunno-shrug" : ""}>
        <Reach arm={left} />
        {!isRightInFront && <Reach arm={right} />}
      </g>
      <g className={look.moves}>
        <g
          transform={`translate(100 96) rotate(${tilt}) scale(1 ${tall}) translate(-100 -96)`}
        >
          {isGulping && (
            <g className="dunno-gulp">
              <Hair of="ask" />
            </g>
          )}
          <g className={isGulping ? "dunno-pop" : (look.curlMoves ?? "")}>
            <Hair of={hair ?? "ask"} />
          </g>
        </g>
        <path
          d={BLOT}
          className="fill-dunno-line stroke-dunno-line"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path d={BLOT} className="fill-dunno-body" />
        <circle cx="173" cy="121" r="4.5" className="fill-dunno-line" />
        <path
          d="M53 157 C54 145 59 135 67 128"
          className="fill-none stroke-white"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <circle cx="75" cy="121.5" r="2.8" className="fill-white" />
        <Brow at={[82, 131 + brows[0]]} tilt={brows[1]} />
        <Brow at={[123, 130 + brows[2]]} tilt={brows[3]} />
        <Eye
          at={[82, 160]}
          size={[19, 22]}
          look={eyes}
          lid={lids[0]}
          isReading={pose === "read"}
        />
        <Eye
          at={[121, 158]}
          size={[16.5, 19]}
          look={eyes}
          lid={lids[1]}
          isReading={pose === "read"}
        />
        <g
          className={INK}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {MOUTHS[look.mouth]}
        </g>
      </g>
      {isRightInFront && <Reach arm={right} isInFront />}
      {pose === "write" && <Pencil />}
    </svg>
  );
}
