import type { PathNode, PathNodeState } from "@/lib/hardpoint/path/path";
import RankBadge from "../ranked/RankBadge";
import { DISPLAY } from "../styles";

interface PathGlyphProps {
  node: PathNode;
  /** The state to draw (the node's own once the marker has landed). */
  state: PathNodeState;
  /** A drill's number on its disc (1 to 5). */
  number?: number;
}

const STAR =
  "M12 2.2l2.9 6.5 7.1.7-5.4 4.7 1.6 7L12 17.4l-6.2 3.7 1.6-7L2 9.4l7.1-.7z";

/** Lit, current or dim, for the discs and stars. */
const DISC: Record<PathNodeState, string> = {
  done: "border-[#ffd400] bg-gradient-to-b from-[#ffd400] to-[#ffd400] text-[#000000]",
  current:
    "border-[#ffd400] bg-[#08090c] text-[#ffd400] shadow-[0_0_0_4px_rgba(255,193,69,.18)]",
  ahead: "border-[#3a414c] bg-[#000000] text-[#6b7480]",
};

const STAR_FILL: Record<PathNodeState, string> = {
  done: "fill-[#ffd400] stroke-[#5c4d00]",
  current: "fill-[#ffd400] stroke-[#ffd400]",
  ahead: "fill-[#000000] stroke-[#3a414c]",
};

/**
 * One node's mark on the line: a numbered disc for a drill, a big star for
 * Graduation, the rank's badge, a small star per star slot, a diamond
 * under a landmark's sign. Lit when done, dim ahead; it never animates.
 */
export default function PathGlyph({ node, state, number }: PathGlyphProps) {
  const fade =
    "transition-[color,background-color,border-color,opacity,filter] duration-300";
  switch (node.kind) {
    case "drill":
      return (
        <span
          className={`${DISPLAY} ${fade} flex size-8 items-center justify-center rounded-full border text-sm font-black hp-big:size-10 hp-big:text-base ${DISC[state]}`}
        >
          {number}
        </span>
      );
    case "graduation":
      return (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={`${fade} size-10 drop-shadow-[0_2px_4px_rgba(0,0,0,.6)] hp-big:size-12 ${STAR_FILL[state]}`}
        >
          <path d={STAR} strokeWidth={1.4} strokeLinejoin="round" />
        </svg>
      );
    case "rank":
      return (
        <RankBadge
          rank={node.rank ?? 0}
          className={`${fade} size-10 drop-shadow-[0_3px_6px_rgba(0,0,0,.6)] hp-big:size-14 ${
            state === "ahead" ? "opacity-40 grayscale" : ""
          } ${state === "current" ? "scale-110" : ""}`}
        />
      );
    case "star":
      return (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={`${fade} ${state === "current" ? "size-6 hp-big:size-7" : "size-4 hp-big:size-5"} ${STAR_FILL[state]}`}
        >
          <path d={STAR} strokeWidth={2} strokeLinejoin="round" />
        </svg>
      );
    case "landmark":
      return (
        <span
          className={`${fade} size-2.5 rotate-45 border hp-big:size-3 ${
            state === "done"
              ? "border-[#ffd400] bg-[#ffd400]"
              : "border-[#6b7480]/70 bg-[#000000]"
          }`}
        />
      );
  }
}
