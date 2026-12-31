import type { Doodle } from "@/lib/quiz/doodles";
import {
  ASK,
  ROOM_STROKES,
  STROKES,
  type Felt,
  type RoomDrawing,
} from "./doodles";

export const FELT: Record<Felt, string> = {
  story: "fill-dunno-story",
  number: "fill-dunno-number",
  world: "fill-dunno-world",
};

const ALL = { ...STROKES, ...ROOM_STROKES, ask: ASK };

export interface DrawingProps {
  /** "ask" is a question mark: Dunno doesn't know it yet. */
  of: Doodle | RoomDrawing | "ask";
  /** Known is colored in. "drying" isn't known yet: a pale outline. */
  as?: "known" | "plain" | "drying";
  /** How thick its lines are, for how small it is drawn. */
  pen?: number;
  /** A `fill-…` class, in place of its own color. */
  fill?: string;
  /** It is being drawn now. */
  isBeingDrawn?: boolean;
  className?: string;
}

/** The picture of something Dunno has learned. Never needed to follow it. */
export default function Drawing({
  of,
  as = "known",
  pen = 5,
  fill,
  isBeingDrawn,
  className = "",
}: DrawingProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      data-drawing={of}
      className={`overflow-visible ${className}`}
    >
      <Strokes
        of={of}
        as={as}
        pen={pen}
        fill={fill}
        isBeingDrawn={isBeingDrawn}
      />
    </svg>
  );
}

/** The same, to be put in another drawing. */
export function Strokes({
  of,
  as = "known",
  pen = 5,
  fill,
  isBeingDrawn,
}: Omit<DrawingProps, "className">) {
  const { line, thin, dots, felt, slip = 0, ...rest } = ALL[of];
  const stroke = {
    className: `fill-none ${as === "drying" ? "stroke-dunno-soft" : "stroke-dunno-ink"}`,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
  return (
    <>
      {as === "known" && rest.fill && (
        <path
          d={rest.fill}
          transform={`translate(${slip} ${slip})`}
          className={`stroke-none ${fill ?? FELT[felt]}`}
        />
      )}
      <path
        {...stroke}
        d={line}
        strokeWidth={pen}
        {...(isBeingDrawn && {
          pathLength: 1,
          className: `${stroke.className} dunno-draw`,
        })}
      />
      {thin && <path {...stroke} d={thin} strokeWidth={pen * 0.55} />}
      {dots?.map(([x, y, r]) => (
        <circle
          key={`${x} ${y}`}
          cx={x}
          cy={y}
          r={r}
          className={`stroke-none ${as === "drying" ? "fill-dunno-soft" : "fill-dunno-ink"}`}
        />
      ))}
    </>
  );
}
