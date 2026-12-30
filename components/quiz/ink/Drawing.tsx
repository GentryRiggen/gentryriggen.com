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
  /** "ask" is his question mark: he doesn't know it yet. */
  of: Doodle | RoomDrawing | "ask";
  /** Known is coloured in. Still drying is only dots. */
  as?: "known" | "plain" | "drying";
  /** How thick his pen is, for how small it is drawn. */
  pen?: number;
  /** A `fill-…` class, in place of the felt pen's own colour. */
  fill?: string;
  /** Not on paper, so its lines go pale at night. */
  isInAir?: boolean;
  /** He is drawing it now. */
  isBeingDrawn?: boolean;
  className?: string;
}

/** What Dunno drew when he understood something. Never needed to follow it. */
export default function Drawing({
  of,
  as = "known",
  pen = 5,
  fill,
  isInAir,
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
        isInAir={isInAir}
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
  isInAir = as === "drying",
  isBeingDrawn,
}: Omit<DrawingProps, "className">) {
  const { line, thin, dots, felt, slip = 4, ...rest } = ALL[of];
  const stroke = {
    className: `fill-none ${isInAir ? "stroke-dunno-line" : "stroke-dunno-ink"}`,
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
        strokeDasharray={as === "drying" ? `1 ${pen * 1.7}` : undefined}
        {...(isBeingDrawn && {
          pathLength: 1,
          className: `${stroke.className} dunno-draw`,
        })}
      />
      {thin && as !== "drying" && (
        <path {...stroke} d={thin} strokeWidth={pen * 0.55} />
      )}
      {dots?.map(([x, y, r]) => (
        <circle
          key={`${x} ${y}`}
          cx={x}
          cy={y}
          r={r}
          className={`stroke-none ${isInAir ? "fill-dunno-line" : "fill-dunno-ink"}`}
        />
      ))}
    </>
  );
}
