import type { KeyboardEvent, ReactNode } from "react";
import type { KidRoom } from "@/lib/quiz/boat/view";
import type { Felt } from "../ink/doodles";
import { FELT, Strokes } from "../ink/Drawing";
import { DISPLAY, READING } from "../look";
import type { RoomInfo } from "./rooms";

// The boat is one drawing. These are its pieces, in its own measures.

/** What isn't there yet. */
export const DASHES = {
  className: "fill-none stroke-dunno-soft",
  strokeWidth: 2.5,
  strokeDasharray: "8 7",
  strokeLinejoin: "round",
  opacity: 0.6,
} as const;

interface BoxProps {
  x?: number;
  y?: number;
  w: number;
  h: number;
  fill?: string;
  corner?: number;
  className?: string;
}

export function Box({
  x,
  y,
  w,
  h,
  fill = "fill-dunno-page",
  corner = 12,
  className = "",
}: BoxProps) {
  return (
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={Math.min(corner, w / 2, h / 2)}
      className={`${fill} ${className}`}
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
      <circle
        cx="17"
        cy="15"
        r="16"
        className="fill-dunno-ear stroke-dunno-page"
        strokeWidth="2.5"
      />
      <path
        d="M8.5 13 V17 M14 9.5 V20.5 M20 7.5 V22.5 M25.5 13 V17"
        className="fill-none stroke-dunno-ink"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </g>
  );
}

/** It is asleep: a tag on it, and its color as it was. */
function NapTag({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Box
        w={36}
        h={27}
        corner={13}
        fill="fill-dunno-shade"
        className="stroke-dunno-page [stroke-width:2.5]"
      />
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
            className="fill-dunno-sun stroke-dunno-sun"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M1 0 V20"
            className="stroke-dunno-ink"
            strokeWidth="3"
            strokeLinecap="round"
          />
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

/** An outline, then a picture, then a picture in color: that is how it goes. */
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
  const foot = name ? name * 2.3 + 13 : 8;
  const size = Math.min(w * 0.7, h - foot - 15);
  const told = Math.max(27, w * 0.24);
  return (
    <g transform={`translate(${x} ${y})`}>
      {isNext && (
        <Box
          x={-6}
          y={-6}
          w={w + 12}
          h={h + 12}
          corner={19}
          fill="fill-dunno-sun"
        />
      )}
      <Box
        w={w}
        h={h}
        corner={14}
        fill={isNone && !isNext ? "fill-dunno-paper" : undefined}
      />
      {isNone && (
        <rect
          {...DASHES}
          x={1.5}
          y={1.5}
          width={w - 3}
          height={h - 3}
          rx={13}
        />
      )}
      {isFull && (
        <Box
          w={w}
          h={h}
          corner={14}
          fill={FELT[info.felt]}
          className="[fill-opacity:0.42]"
        />
      )}
      <g transform={`translate(${(w - size) / 2} 10) scale(${size / 100})`}>
        <Strokes
          of={info.drawing}
          as={isFull ? "known" : isNone ? "drying" : "plain"}
          fill={FELT[info.felt]}
          pen={5}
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
      {room.isResting && <NapTag x={-7} y={chip ? 24 : -9} />}
      {room.isTold && (
        <ToldBubble x={w - told * 0.92} y={-told * 0.36} size={told} />
      )}
      {chip && (
        <g transform="translate(-6 -10)">
          <Box
            w={chip.length * 11 + 18}
            h={29}
            corner={14}
            className="stroke-dunno-shade [stroke-width:2]"
          />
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
      <Box w={64} h={31} corner={15} fill="fill-dunno-ink" />
      <text
        x={32}
        y={22}
        fontSize={17.5}
        textAnchor="middle"
        className={`${DISPLAY} fill-dunno-page font-semibold`}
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

/** How high they have climbed, as a flag on its way up. */
export function Mast({ x, top, bottom, side, best, isNew }: MastProps) {
  if (isNew && best === 0) {
    return <path {...DASHES} d={`M${x} ${bottom} V${top}`} />;
  }
  const mark = bottom - 40 - (bottom - top - 70) * heightOf(best);
  const flag = { y: best > 0 ? mark : top, w: best > 99 ? 66 : 56, h: 36 };
  return (
    <g>
      <Box x={x - 4} y={top} w={8} h={bottom - top} fill="fill-dunno-soft" />
      <Box
        x={side === 1 ? x + 4 : x - 4 - flag.w}
        y={flag.y}
        w={flag.w}
        h={flag.h}
        corner={9}
        fill="fill-dunno-body"
      />
      {best > 0 && (
        <text
          x={x + (4 + flag.w / 2) * side}
          y={flag.y + 27}
          fontSize={24}
          textAnchor="middle"
          className={`${DISPLAY} fill-dunno-on font-semibold`}
        >
          {best}
        </text>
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
    return <rect {...DASHES} x={x} y={y} width={w} height={h} rx={10} />;
  }
  return (
    <g>
      <Box x={x} y={y} w={w} h={h + 12} corner={10} fill="fill-dunno-body" />
      <Box x={x} y={y + h * 0.24} w={w} h={h * 0.2} corner={0} />
    </g>
  );
}

/** One deck, with an edge in the color of what is on it. */
export function Deck({
  x,
  y,
  w,
  h,
  felt,
  isNew,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  felt: Felt;
  isNew: boolean;
}) {
  if (isNew) {
    return <rect {...DASHES} x={x} y={y} width={w} height={h} rx={14} />;
  }
  return (
    <>
      <Box x={x} y={y} w={w} h={h + 14} corner={14} fill="fill-dunno-shade" />
      <Box
        x={x - 14}
        y={y - 6}
        w={w + 28}
        h={13}
        corner={7}
        fill={FELT[felt]}
      />
    </>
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
        className="fill-transparent stroke-none group-focus-visible:stroke-dunno-ink"
        strokeWidth="5"
      />
    </g>
  );
}
