import { useId, type ReactNode } from "react";
import type { Doodle } from "@/lib/quiz/doodles";
import { Strokes } from "./ink/Drawing";

export type Pose =
  /** Waiting for whatever is next. */
  | "idle"
  | "talk"
  | "listen"
  | "think"
  /** It doesn't know either. */
  | "shrug"
  | "cheer"
  /** No internet. */
  | "doze"
  /** There is something to read. */
  | "read"
  /** Explaining something. */
  | "point"
  | "write"
  /** Up on the boat, or at the end. */
  | "up";

interface DunnoProps {
  pose: Pose;
  /** What it has just got, in place of its question mark. */
  hair?: Doodle;
  /** The question mark goes first, and then that comes. */
  isGulping?: boolean;
  className?: string;
}

const LINE = {
  className: "fill-none stroke-dunno-on",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function Question({ isTilted }: { isTilted?: boolean }) {
  return (
    <g transform={isTilted ? "rotate(-13 100 122)" : undefined}>
      <path
        {...LINE}
        strokeWidth="17"
        d="M71 101 A29.5 29.5 0 1 1 113 127.5 C104 132 100 137 100 146"
      />
      <circle cx="100" cy="171" r="10.5" className="fill-dunno-on" />
    </g>
  );
}

/** How high each bar of its voice goes. */
const VOICE = [
  [58, 40, "[animation-delay:-.1s]"],
  [79, 72, "[animation-delay:-.55s]"],
  [100, 96, "[animation-delay:-.3s]"],
  [121, 72, "[animation-delay:-.75s]"],
  [142, 40, "[animation-delay:-.45s]"],
] as const;

const Talking = () =>
  VOICE.map(([x, height, delay]) => (
    <rect
      key={x}
      x={x - 6}
      y={122 - height / 2}
      width="12"
      height={height}
      rx="6"
      className={`dunno-chat fill-dunno-on ${delay}`}
    />
  ));

const Thinking = () =>
  [62, 100, 138].map((x, i) => (
    <circle
      key={x}
      cx={x}
      cy="122"
      r="12"
      className={`dunno-thought fill-dunno-on ${["", "[animation-delay:.25s]", "[animation-delay:.5s]"][i]}`}
    />
  ));

const Writing = () => (
  <g {...LINE} strokeWidth="12">
    <path d="M62 96 H138" />
    <path d="M62 124 H138" />
    <path d="M62 152 H112" pathLength={1} className="dunno-draw" />
  </g>
);

const FACES: Record<Pose, () => ReactNode> = {
  idle: () => <Question />,
  read: () => <Question />,
  up: () => <Question />,
  cheer: () => <Question />,
  doze: () => <Question />,
  listen: () => <Question />,
  shrug: () => <Question isTilted />,
  talk: Talking,
  point: Talking,
  think: Thinking,
  write: Writing,
};

/** What it has just got. */
function Got({ of }: { of: Doodle }) {
  if (of === "bang") {
    return (
      <>
        <path {...LINE} strokeWidth="19" d="M100 78 V134" />
        <circle cx="100" cy="168" r="11.5" className="fill-dunno-on" />
      </>
    );
  }
  return (
    <>
      <circle cx="100" cy="122" r="74" className="fill-dunno-page" />
      <g transform="translate(54 76) scale(0.92)">
        <Strokes of={of} pen={5.5} />
      </g>
    </>
  );
}

/**
 * Dunno's mark: a disc in the child's color, with a question mark in it that
 * turns into whatever is going on. It has no face. It is the same everywhere,
 * and never needed to follow what to do.
 */
export default function Dunno({
  pose,
  hair,
  isGulping,
  className = "",
}: DunnoProps) {
  const sheen = useId();
  const Face = FACES[pose];
  return (
    <svg
      viewBox="0 0 200 222"
      aria-hidden="true"
      data-pose={pose}
      className={`shrink-0 overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={sheen} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="[stop-color:white] [stop-opacity:0.2]" />
          <stop offset="1" className="[stop-color:white] [stop-opacity:0]" />
        </linearGradient>
      </defs>
      {pose === "listen" &&
        ["", "[animation-delay:1.2s]"].map((delay) => (
          <circle
            key={delay}
            cx="100"
            cy="122"
            r="94"
            className={`dunno-ears fill-none stroke-dunno-body ${delay}`}
            strokeWidth="7"
          />
        ))}
      <g className={pose === "doze" ? "opacity-45" : ""}>
        <circle cx="100" cy="122" r="94" className="fill-dunno-body" />
        <circle cx="100" cy="122" r="94" fill={`url(#${sheen})`} />
        {isGulping && (
          <g className="dunno-gulp">
            <Question />
          </g>
        )}
        <g className={isGulping ? "dunno-pop" : ""}>
          {hair ? <Got of={hair} /> : <Face />}
        </g>
      </g>
    </svg>
  );
}
