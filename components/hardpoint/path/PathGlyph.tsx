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
  "M12 2 L14.4 9.2 H22 L15.9 13.7 L18.2 21 L12 16.5 L5.8 21 L8.1 13.7 L2 9.2 H9.6 Z";

/** Lit, current or dim, for the drills' numbers. */
const TILE: Record<PathNodeState, string> = {
  done: "border-[var(--hp-neon,#e4ff1a)] bg-black text-[var(--hp-neon,#e4ff1a)]",
  current:
    "border-[var(--hp-neon,#e4ff1a)] bg-[var(--hp-neon,#e4ff1a)] text-black",
  ahead: "border-[#3a414c] bg-black text-[#6b7480]",
};

const STAR_FILL: Record<PathNodeState, string> = {
  done: "fill-[var(--hp-neon,#e4ff1a)] stroke-[var(--hp-neon,#e4ff1a)]",
  current: "fill-white stroke-white",
  ahead: "fill-black stroke-[#6b7480]",
};

/**
 * One node's mark on the line: a numbered square for a drill, a big star for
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
          className={`${DISPLAY} ${fade} flex size-8 items-center justify-center rounded-[2px] border text-xl leading-none font-semibold hp-big:size-11 hp-big:text-2xl ${TILE[state]}`}
        >
          {number}
        </span>
      );
    case "graduation":
      return (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={`${fade} size-9 hp-big:size-12 ${STAR_FILL[state]}`}
        >
          <path d={STAR} strokeWidth={1.2} />
        </svg>
      );
    case "rank":
      return (
        <RankBadge
          rank={node.rank ?? 0}
          className={`${fade} size-11 hp-big:size-16 ${
            state === "ahead" ? "opacity-45" : ""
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
          <path d={STAR} strokeWidth={1.8} />
        </svg>
      );
    case "landmark":
      return (
        <span
          className={`${fade} size-2 rotate-45 border hp-big:size-2.5 ${
            state === "done"
              ? "border-white bg-white"
              : "border-[#6b7480] bg-black"
          }`}
        />
      );
  }
}
