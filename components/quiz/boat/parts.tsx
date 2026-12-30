import type { KeyboardEvent, ReactNode } from "react";
import type { KidRoom } from "@/lib/quiz/boat/view";
import type { Felt } from "../ink/doodles";
import { FELT, Strokes } from "../ink/Drawing";
import { inkPath, type Tail } from "../ink/inkPath";
import { DISPLAY, READING } from "../look";
import type { RoomInfo } from "./rooms";

// The boat is one drawing. These are its pieces, in its own measures.

export const LINE = {
  className: "fill-none stroke-dunno-line",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** Dots for what isn't there yet. */
export const DOTS = "1 10";

interface BoxProps {
  x?: number;
  y?: number;
  w: number;
  h: number;
  fill?: string;
  line?: string;
  pen?: number;
  corner?: number;
  wobble?: number;
  dash?: string;
  tail?: Tail;
  className?: string;
}

export function Box({
  x = 0,
  y = 0,
  w,
  h,
  fill = "fill-dunno-page",
  line = "stroke-dunno-ink",
  pen = 4,
  corner = 12,
  wobble = 2,
  dash,
  tail,
  className = "",
}: BoxProps) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      d={inkPath({ width: w, height: h, corner, pen, wobble, tail })}
      className={`${fill} ${line} ${className}`}
      strokeWidth={pen}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dash}
    />
  );
}

/** Their own voice: the one pink thing there is. */
export function ToldBubble({
  x = 0,
  y = 0,
  size = 34,
}: {
  x?: number;
  y?: number;
  size?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 34})`}>
      <Box
        w={34}
        h={26}
        fill="fill-dunno-ear"
        pen={3}
        corner={11}
        wobble={0.8}
        tail={{ side: "bottom", at: 0.7, width: 10, reach: 9, lean: 6 }}
      />
      <path
        d="M9 13 C11 8 13 8 15 13 C17 18 19 18 21 13 C22 10 24 9 26 12"
        className="fill-none stroke-dunno-ink"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </g>
  );
}

/** It is asleep: a tag on its door frame, and its ink as it was. */
function NapTag({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Box w={36} h={27} corner={11} pen={3} wobble={0.8} />
      <path
        d="M8 12 H16 L8 21 H16 M20 6 H29 L20 15 H29"
        className="fill-none stroke-dunno-ink"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

/** Up on the roof of a room, for every harder grade. */
function Flags({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`translate(${9 + i * 21} -17)`}>
          <path
            d="M1 1 L19 7 L1 14 Z"
            className="fill-dunno-sun stroke-dunno-line"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path {...LINE} strokeWidth="3" d="M1 1 L1 20" />
        </g>
      ))}
    </>
  );
}

interface RoomProps {
  info: RoomInfo;
  room: KidRoom;
  x?: number;
  y?: number;
  w: number;
  h: number;
  /** How big its name is. 0: none. */
  name: number;
  isNext?: boolean;
  /** For the grown-up: which level it is at. */
  chip?: string;
}

/** Its pictures say how it goes by how much ink there is, before any color. */
export function Room({
  info,
  room,
  x = 0,
  y = 0,
  w,
  h,
  name,
  isNext = false,
  chip,
}: RoomProps) {
  const isNone = room.ink === "none";
  const isFull = room.ink === "full";
  const door = info.door.filter(Boolean);
  const foot = name ? name * 2.3 + 10 : 8;
  const size = Math.min(w * 0.7, h - foot - 15);
  const told = Math.max(27, w * 0.24);
  return (
    <g transform={`translate(${x} ${y})`}>
      {isNext && (
        <Box
          x={-8}
          y={-8}
          w={w + 16}
          h={h + 16}
          corner={18}
          fill="fill-dunno-sun"
          line="stroke-dunno-line"
        />
      )}
      <Box
        w={w}
        h={h}
        className="[fill-opacity:1]"
        dash={isNone ? "1 9" : undefined}
      />
      {isFull && (
        <Box
          x={4}
          y={4}
          w={w - 8}
          h={h - 8}
          corner={9}
          line="stroke-none"
          fill={FELT[info.felt]}
          className="[fill-opacity:0.42]"
        />
      )}
      <g transform={`translate(${(w - size) / 2} 10) scale(${size / 100})`}>
        <Strokes
          of={info.drawing}
          as={isFull ? "known" : isNone ? "drying" : "plain"}
          isInAir={false}
          fill={FELT[info.felt]}
          pen={6}
        />
      </g>
      {name > 0 && (
        <text
          fontSize={name}
          textAnchor="middle"
          className={`${READING} font-bold ${
            isNone ? "fill-dunno-soft" : "fill-dunno-ink"
          }`}
        >
          {door.map((line, i) => (
            <tspan
              key={line}
              x={w / 2}
              y={
                h - foot + name * (1.02 + (door.length === 1 ? 0.5 : i * 1.12))
              }
            >
              {line}
            </tspan>
          ))}
        </text>
      )}
      {!chip && <Flags count={room.more} />}
      {room.isResting && <NapTag x={-10} y={chip ? 24 : 10} />}
      {room.isTold && (
        <ToldBubble x={w - told * 0.92} y={-told * 0.36} size={told} />
      )}
      {chip && (
        <g transform="translate(-6 -10)">
          <Box w={chip.length * 11 + 18} h={29} corner={12} pen={2.8} />
          <text
            x={(chip.length * 11 + 18) / 2}
            y={21}
            fontSize={19}
            textAnchor="middle"
            className="fill-dunno-ink font-sans font-bold"
          >
            {chip}
          </text>
        </g>
      )}
    </g>
  );
}

export function NextTag({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Box w={64} h={31} corner={13} pen={3.6} wobble={0.8} />
      <text
        x={32}
        y={22}
        fontSize={17.5}
        textAnchor="middle"
        className={`${DISPLAY} fill-dunno-ink font-extrabold`}
      >
        Next
      </text>
    </g>
  );
}

interface MastProps {
  x: number;
  top: number;
  bottom: number;
  /** Which way the flag flies. */
  side: 1 | -1;
  /** The highest they have been on the ledges. */
  best: number;
  isNew: boolean;
}

/** Never all the way up: there is always more of it. */
const heightOf = (best: number) => best / (best + 15);

/** A ruler for how high they have climbed. */
export function Mast({ x, top, bottom, side, best, isNew }: MastProps) {
  const isBare = isNew && best === 0;
  if (isBare) {
    return (
      <path
        {...LINE}
        strokeWidth="4.5"
        strokeDasharray={DOTS}
        d={`M${x - 5} ${bottom} L${x - 4} ${top} M${x + 5} ${bottom} L${x + 4} ${top}`}
      />
    );
  }
  const low = bottom - 18;
  const marks = Math.floor((low - top - 40) / 13);
  const mark = low - (low - top - 48) * heightOf(best);
  const flag = (dx: number, dy: number) => `${x + dx * side} ${top + dy}`;
  return (
    <g>
      <path
        d={`M${x - 6} ${bottom} L${x - 5} ${top} L${x + 5} ${top} L${x + 6} ${bottom} Z`}
        className="fill-dunno-page stroke-dunno-line"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {best > 0 && (
        <path
          className="fill-none stroke-dunno-ink"
          strokeWidth="2.6"
          strokeLinecap="round"
          d={Array.from(
            { length: marks },
            (_, i) => `M${x - 4} ${low - i * 13} h${i % 5 === 4 ? 8 : 4}`
          ).join(" ")}
        />
      )}
      <path
        d={`M${x} ${top} C${flag(18, -9)} ${flag(34, 10)} ${flag(62, -1)} L${flag(60, 31)} C${flag(34, 42)} ${flag(18, 23)} ${x} ${top + 32} Z`}
        className="fill-dunno-body stroke-dunno-line"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {best > 0 && (
        <>
          <text
            x={x + 32 * side}
            y={top + 26}
            fontSize={best > 99 ? 20 : 24}
            textAnchor="middle"
            className={`${DISPLAY} fill-dunno-on font-extrabold`}
          >
            {best}
          </text>
          <path
            {...LINE}
            strokeWidth="5"
            d={`M${x - 17} ${mark} C${x - 6} ${mark - 2} ${x + 6} ${mark + 2} ${x + 17} ${mark}`}
          />
          <circle
            cx={x}
            cy={mark - 11}
            r="7.5"
            className="fill-dunno-body stroke-dunno-line"
            strokeWidth="3"
          />
        </>
      )}
    </g>
  );
}

export function Funnel({
  x,
  y,
  w,
  h,
  isNew,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  isNew: boolean;
}) {
  if (isNew) {
    return (
      <Box
        x={x}
        y={y}
        w={w}
        h={h}
        corner={6}
        fill="fill-none"
        line="stroke-dunno-line"
        dash={DOTS}
      />
    );
  }
  const [smokeX, smokeY] = [x + w * 0.5, y - 16];
  return (
    <g>
      <path
        {...LINE}
        strokeWidth="4"
        d={`M${smokeX} ${smokeY} c-6 -16 12 -20 14 -8 c12 -10 26 2 16 14 M${smokeX + 38} ${smokeY - 22} c-2 -12 12 -14 14 -5 c10 -5 18 5 11 12`}
      />
      <Box
        x={x}
        y={y}
        w={w}
        h={h}
        corner={6}
        fill="fill-dunno-body"
        line="stroke-dunno-line"
      />
      <Box
        x={x + 1}
        y={y + h * 0.26}
        w={w - 2}
        h={h * 0.26}
        corner={2}
        pen={3.4}
        wobble={0.6}
        line="stroke-dunno-line"
      />
    </g>
  );
}

/** The edge of a deck, in the color of what is on it. */
export function DeckEdge({
  d,
  felt,
  isNew,
}: {
  d: string;
  felt: Felt;
  isNew: boolean;
}) {
  return (
    <path
      d={d}
      className={`${isNew ? "fill-none" : FELT[felt]} stroke-dunno-line`}
      strokeWidth="4.5"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeDasharray={isNew ? DOTS : undefined}
    />
  );
}

/** Something in the drawing to press. A picture has no buttons of its own. */
export function Press({
  label,
  onPress,
  ring,
  children,
}: {
  label: string;
  /** Left out, it is only to be looked at. */
  onPress?: () => void;
  /** What to go round when it is picked with a keyboard. */
  ring: { x: number; y: number; w: number; h: number };
  children: ReactNode;
}) {
  if (!onPress) {
    return (
      <g role="img" aria-label={label}>
        {children}
      </g>
    );
  }
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={onPress}
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onPress();
      }}
      className="group cursor-pointer touch-manipulation outline-none active:opacity-70"
    >
      {children}
      <rect
        x={ring.x}
        y={ring.y}
        width={ring.w}
        height={ring.h}
        rx="16"
        className="fill-transparent stroke-none group-focus-visible:stroke-dunno-line"
        strokeWidth="5"
      />
    </g>
  );
}
