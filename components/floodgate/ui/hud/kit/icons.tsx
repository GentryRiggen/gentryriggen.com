import type { ReactNode } from "react";
import type { BoonId, FindId, Goal, Tool, ToyId } from "@/lib/floodgate/types";
import { Line, type IconProps } from "./Line";

const TOOLS: Record<Exclude<Tool, "toy">, ReactNode> = {
  // A spade, going in.
  dig: (
    <g transform="rotate(42 16 16)">
      <path d="M12 3h8M16 3v12M10.5 15h11v5.5c0 3.8-2.5 6.3-5.5 8.5-3-2.2-5.5-4.7-5.5-8.5zM16 15v5.5" />
    </g>
  ),
  // A mound, and more on its way.
  pile: (
    <>
      <path d="M4 26c3.5-.5 5-9 12-9s8.5 8.5 12 9z" />
      <path d="M16 5v7M13 9.3l3 3 3-3" />
    </>
  ),
  // Three laid stones.
  stone: (
    <>
      <path d="M5 17.5h10v8H5zM17 17.5h10v8H17zM11 7.5h10v8H11z" />
    </>
  ),
  boom: (
    <path d="M17.5 3.6L19.0 10.6L24.7 9.2L22.0 14.3L28.4 17.5L21.4 19.0L22.5 24.3L17.7 22.0L14.5 28.4L13.0 21.4L7.3 22.8L10.0 17.7L4.1 14.6L10.6 13.0L8.9 7.0L14.3 10.0z" />
  ),
};

const TOYS: Record<ToyId, ReactNode> = {
  duck: (
    <>
      <path d="M5 18.5c0 5 4 7.5 10.5 7.5S27 23.5 27 18.5c0-1.8-1.8-2.6-3.5-1.6-2 1.2-4.7 1-6-.4 2-1.2 3-2.9 3-5a5.5 5.5 0 1 0-10.6 2c.4 1 .4 2-.4 2.5H6.5c-1 0-1.5.8-1.5 2.5z" />
      <path d="M10 10.5l-3.5.8 3.3 1.7M15 10v.1" />
    </>
  ),
  bathtub: (
    <>
      <path d="M4 16h24M6 16c0 5 2 8 6 8h8c4 0 6-3 6-8M10 24l-1.5 3M22 24l1.5 3M9 16V8c0-3.5 5-3.5 5-.5M12 9.5h4" />
    </>
  ),
  rowboat: (
    <>
      <path d="M4 16c8 2.5 16 2.5 24 0-.8 5-3.5 8-7 8H11c-3.5 0-6.2-3-7-8z" />
      <path d="M19 20L27 7M12.5 17.5v-3h7" />
    </>
  ),
  beachball: (
    <>
      <circle cx="16" cy="16" r="10.5" />
      <path d="M13 9.5c3.5 4 4.5 10 3.5 17M13 9.5C9.5 11 7 14 5.7 18M13 9.5c5-1 9 .5 12 4M13 9.5c-.3-1.5 0-2.7.8-3.7" />
    </>
  ),
  piano: (
    <>
      <path d="M5 26V13.5C5 8 8.5 5 13 5c5.5 0 5 6 9 7.5 3 1 5 2 5 5V26M5 18.5h22M5 22h22M10.5 18.5V22M16 18.5V22M21.5 18.5V22" />
    </>
  ),
  toilet: (
    <>
      <path d="M8 5h6v9H8zM8 14h16c0 4.5-2.5 7-6 7.8V27H10.5v-5C9 20 8 17.5 8 14zM11 8h.1" />
    </>
  ),
  barrel: (
    <>
      <path d="M10 5h12c2.7 7 2.7 15 0 22H10c-2.7-7-2.7-15 0-22zM8.7 11h14.6M8.7 21h14.6" />
    </>
  ),
  log: (
    <>
      <path d="M8.5 10H24c2 0 3.5 2.7 3.5 6S26 22 24 22H8.5" />
      <ellipse cx="8.5" cy="16" rx="4" ry="6" />
      <path d="M8.5 15.8v.4M16 14h6M15 18h4" />
    </>
  ),
  canoe: (
    <>
      <path d="M3.5 12c1.5 7.5 6 11 12.5 11s11-3.5 12.5-11c-3 3-7 4-12.5 4s-9.5-1-12.5-4zM11 21.5L19.5 6M18 5l3 2" />
    </>
  ),
  gnome: (
    <>
      <path d="M16 3.5l5.5 10h-11zM11.5 13.5c0 7 1.5 9 4.5 9s4.5-2 4.5-9M12.5 20c-2.5 1-4 3.5-4 7h15c0-3.5-1.5-6-4-7M16 14.5v1.5" />
    </>
  ),
};

/** What stands there, thirsty. */
const GOALS: Record<Goal["drawn"], ReactNode> = {
  wheel: (
    <>
      <circle cx="16" cy="16" r="9" />
      <path d="M16 4v24M4 16h24M7.5 7.5l17 17M24.5 7.5l-17 17" />
    </>
  ),
  fountain: (
    <>
      <path d="M6 21h20c-.8 4-4 6-10 6S6.8 25 6 21zM16 21V8M16 9c-1.8-4-7.5-2.5-7.5 3M16 9c1.8-4 7.5-2.5 7.5 3" />
    </>
  ),
  pond: (
    <>
      <ellipse cx="17" cy="21.5" rx="11" ry="5.5" />
      <path d="M8 17.5V11M13 16V8.5M8 11V6.5M13 8.5V5M15 21.5h7" />
    </>
  ),
  field: (
    <>
      <path d="M16 27V10M16 10c-2.5-2-2.5-4.5 0-6.5 2.5 2 2.5 4.5 0 6.5zM16 17c-4 0-6-2-6-5.5 4 0 6 2 6 5.5zM16 17c4 0 6-2 6-5.5-4 0-6 2-6 5.5zM16 24c-4 0-6-2-6-5.5 4 0 6 2 6 5.5zM16 24c4 0 6-2 6-5.5-4 0-6 2-6 5.5z" />
    </>
  ),
  oasis: (
    <>
      <path d="M14.5 27c0-6 .5-10.5 2.5-14.5M17 12.5c-4-4-9-3-11.5 1.5M17 12.5C15.5 7 11 5 7 6.5M17 12.5c.5-5 4.5-7.5 9-6M17 12.5c4.5-2 8.5 0 9.5 4.5M7 27h18" />
    </>
  ),
  moat: (
    <>
      <path d="M7 21V9h4v3h3V9h4v3h3V9h4v12M4 26c3-2 5-2 8 0s5 2 8 0 5-2 8 0M14 21v-3c0-2.7 4-2.7 4 0v3" />
    </>
  ),
  lamp: (
    <>
      <path d="M12.5 13h7l2 14h-11zM13 8.5h6V13h-6zM12.5 8.5L16 5l3.5 3.5M8 9L4 7.5M24 9l4-1.5M8 13l-4 1.5M24 13l4 1.5" />
    </>
  ),
  steps: <path d="M4 27v-5h6v-5h6v-5h6V7h6v20z" />,
  rockpool: (
    <>
      <path d="M16 5.5l2.7 6.2 6.8.7-5.1 4.5 1.5 6.6-5.9-3.5-5.9 3.5 1.5-6.6-5.1-4.5 6.8-.7z" />
    </>
  ),
};

/** What lies buried: the same line, found or not. */
const FINDS: Record<FindId, ReactNode> = {
  trex: (
    <path d="M4 12c1.5-4.5 7-6.5 13-6C23 6.5 28 9 28 13v4l-7 .5M4 12c-1 4-.5 9 3 11.5 3 2 8 1.5 14-.5l1-3-9 .5-2-3.5M11 12v.1M14 17l1.5 2.2L17 17l1.5 2.2L20 17.5" />
  ),
  minecart: (
    <path d="M4 11h24l-3 11H7zM8 11l3.5-5 4 3 3.5-3.5 4.5 5.5M3 28h26M11.5 22a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM20.5 22a2 2 0 1 0 0 4 2 2 0 0 0 0-4z" />
  ),
  mammoth: (
    <path d="M9 26v-6c-3-1-4.5-4-3.5-8C6.5 8 10 5.5 14 5.5c3 0 4.5 2 6 3 5 .5 7.5 4 7.5 8.5v9h-4.5v-5c-3 1-6 1-9 0v5zM9 20c-1 3-2 4.5-4.5 4M12 11.5v.1M8 16c0 3 2 4.5 5 4" />
  ),
  pharaoh: (
    <path d="M16 4c6 0 9 4 9 10l2 12h-6.5l-1-4M16 4c-6 0-9 4-9 10L5 26h6.5l1-4M11 13c0-2.5 2-3.5 5-3.5s5 1 5 3.5c0 5-2 9-5 9s-5-4-5-9zM13.5 14.5h.1M18.5 14.5h.1M14.5 22v5h3v-5" />
  ),
  pot: (
    <path d="M12 4.5h8M13 4.5v4c-5 2-7.5 5-7.5 9.5 0 5 3 8.5 7 9.5h7c4-1 7-4.5 7-9.5 0-4.5-2.5-7.5-7.5-9.5v-4M6 16.5l3.5 3 3.5-3 3 3 3-3 3.5 3 3.5-3" />
  ),
  rocket: (
    <path d="M16 3.5c4 3.5 6 7.5 6 12.5v7H10v-7c0-5 2-9 6-12.5zM10 17l-5 4.5V27l5-3M22 17l5 4.5V27l-5-3M16 11a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM14 27l2 2 2-2" />
  ),
  submarine: (
    <path d="M10 14h10c4.5 0 8 2.5 8 6s-3.5 6-8 6H10c-3 0-5-2.5-5-6s2-6 5-6zM5 20l-2.5-4v8zM14 14V9.5h5V14M16 9.5V5.5h3.5M13 20h.1M18 20h.1M23 20h.1" />
  ),
  stonehead: (
    <path d="M10 4h12c1.5 1 2 3 1.5 6L23 18l1 6c0 3-3 4.5-8 4.5S8 27 8 24l1-6-.5-8C8 7 8.5 5 10 4zM10 10.5h4.5M17.5 10.5H22M16 11l-2 7h4M12.5 23h7" />
  ),
  treasure: (
    <path d="M4 14c0-4.5 2.5-7 6-7h12c3.5 0 6 2.5 6 7v11.5H4zM4 15.5h9M19 15.5h9M13 13.5h6V19h-6zM16 15.5v1.5" />
  ),
  anchor: (
    <path d="M16 9.5a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4zM16 9.5V28M11 13.5h10M4.5 18.5c.5 5.5 5 9 11.5 9.5 6.5-.5 11-4 11.5-9.5M3 21.5l1.5-3.5 3 2.5M29 21.5l-1.5-3.5-3 2.5" />
  ),
  whale: (
    <path d="M3 17c0-5 5-8 11-8 6.5 0 9 3.5 11 6.5 1.5 1 2.5 0 2.5-2-1.5-1-2.5-2.5-2.5-4.5M27.5 13.5c1-1 1.7-2.5 1.5-4.5M3 17c0 5 5 8 11.5 8 7 0 11.5-4 12-10M8.5 16v.1M4 20c4 1.5 8 1.5 12-.5M14 5.5V4" />
  ),
  bottle: (
    <path d="M13 3.5h6M14 3.5V10c-3 1.5-4.5 3.5-4.5 6.5V26c0 1.5 1 2.5 2.5 2.5h8c1.5 0 2.5-1 2.5-2.5v-9.5c0-3-1.5-5-4.5-6.5V3.5M13 16.5h6v7h-6zM15 19h2" />
  ),
};

const BOONS: Record<BoonId, ReactNode> = {
  // A wheelbarrow with a good heap in it.
  cart: (
    <>
      <path d="M3 12.5h23l-4.5 8.5H11zM9.5 12.5c1.5-4.5 4.5-6.5 7.5-6.5s5 2 6 6.500M12.5 21L10 27M3 12.5l8 8.5" />
      <circle cx="22.5" cy="24.5" r="3" />
    </>
  ),
  masons: (
    <path d="M4 20h7.5v6H4zM12.5 20h7v6h-7zM20.5 20H28v6h-7.5zM8 13h7.5v6H8zM16.5 13H24v6h-7.5zM12 6h8v6h-8z" />
  ),
  sandbags: (
    <path d="M6 20.5h7.5c2 0 2 6 0 6H6c-2 0-2-6 0-6zM18.5 20.5H26c2 0 2 6 0 6h-7.5c-2 0-2-6 0-6zM12.2 13.5h7.6c2 0 2 6 0 6h-7.6c-2 0-2-6 0-6zM12.2 6.5h7.6c2 0 2 6 0 6h-7.6c-2 0-2-6 0-6z" />
  ),
  // Tamped down hard.
  clay: (
    <path d="M16 3v9M12.5 3h7M9.5 12h13v3.5h-13zM4 27c2-.5 3.5-7.5 6-9.5h12c2.5 2 4 9 6 9.5zM10 23h12" />
  ),
  pumps: (
    <path d="M10 27V11h8v16M7 27h14M12 11V7h4v4M18 14h5c1.5 0 2 1 2 2.5M14 7V4.5M14 4.5H6V9M25 21v.1M25 25.5v.1" />
  ),
  spade: (
    <path d="M16 4v12M12 4h8M9 16h14v5c0 3.5-3.5 5-7 7.5-3.5-2.5-7-4-7-7.5zM16 16v5" />
  ),
};

export const MARKS = {
  // The lines on a map, round two hills.
  depths: (
    <path d="M11 9.500c0-2 2.200-3.300 5-3.300s5 1.300 5 3.300-2.200 3.300-5 3.300-5-1.300-5-3.300zM9.300 13c-1.400.8-2.300 1.900-2.300 3.200 0 2.700 4 4.700 9 4.700s9-2 9-4.700c0-1.300-.9-2.400-2.300-3.200M5.600 19.200C4.200 20.300 3.500 21.400 3.500 22.500c0 3 5.500 4.800 12.500 4.800s12.500-1.800 12.500-4.800c0-1.100-.7-2.200-2.100-3.300" />
  ),
  hand: (
    <path d="M9.5 17.5V9a2.2 2.2 0 0 1 4.4 0v6M13.9 14V6.2a2.2 2.2 0 0 1 4.4 0V14M18.3 14V7.8a2.2 2.2 0 0 1 4.4 0v7.7M22.7 15.5v-3.3a2.2 2.2 0 0 1 4.3 0V19c0 5.5-3.6 9-8.8 9-4 0-6-1.6-7.8-4.4L6 17.3c-1.2-2.4 1.7-4 3.3-2l.2.3" />
  ),
  undo: <path d="M10.5 6.5L5 12l5.5 5.5M5.5 12H18a6.5 6.5 0 0 1 0 13h-5" />,
  again: <path d="M25.5 10.5A11 11 0 1 0 27 16M26 5v6h-6" />,
  next: <path d="M12 6l10 10-10 10" />,
  back: <path d="M20 6L10 16l10 10" />,
  down: <path d="M16 5v21M9.5 20l6.5 6.5 6.5-6.5" />,
  drop: (
    <path d="M16 4c5 6.5 8 10.5 8 14.5a8 8 0 0 1-16 0C8 14.5 11 10.5 16 4z" />
  ),
  house: <path d="M5 15L16 6l11 9M8 13v13h16V13M13.5 26v-7h5v7" />,
  look: (
    <path d="M3.5 16C7 10 11 7.5 16 7.5S25 10 28.5 16C25 22 21 24.5 16 24.5S7 22 3.5 16zM16 12.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" />
  ),
  close: <path d="M8 8l16 16M24 8L8 24" />,
  flame: (
    <path d="M16.5 3.5c.8 5 7.5 7.5 7.5 14.5a8 8 0 0 1-16 0c0-3 1.5-5.200 3.200-7 .2 2.200 1 3.400 2.300 4-.6-4.5.5-8.5 3-11.5z" />
  ),
  // A wall with a crack down it.
  dam: (
    <path d="M4 9.5h24v14H4zM17.5 9.5l-3.5 5 4.5 3-3 6M4 16.5h5M23 16.5h5" />
  ),
  outhouse: (
    <path d="M9 27.5V11h14v16.5zM6.5 11.5L16 5l9.5 6.5M13 27.5V16h6v11.5M16 19.5v1.5" />
  ),
  // An island: water all the way round.
  ring: (
    <path d="M10.5 16.500c1.500-4 3-6 5.500-6s4 2 5.500 6M5 15.500c-2 5.500 4 10 11 10s13-4.500 11-10M9.500 19.500c2-1.500 4.300-1.500 6.500 0s4.500 1.500 6.500 0" />
  ),
  // A hill with a kite over it.
  hill: (
    <path d="M3.500 26.500c5-.5 7-9 12.500-9s7.500 8.500 12.500 9zM20.500 4l4 4-4 5-4-5zM20.500 13l-2 4" />
  ),
  rewind: <path d="M15 7.500L5 16l10 8.500zM27 7.500L17 16l10 8.500z" />,
  faster: <path d="M5 7.500L15 16 5 24.500zM17 7.500L27 16l-10 8.500z" />,
  slower: <path d="M10 6.500L24 16l-14 9.500z" />,
  // One curl of water.
  wave: (
    <path d="M3 25c6 0 7-15 15-15 5 0 7.500 3.500 7 7-.4 2.800-4.500 3.500-5 .8M14 25h15" />
  ),
  long: (
    <path d="M3 11c3.300-3 5.400-3 8.700 0s5.400 3 8.700 0 5.400-3 8.600 0M3 17.500c3.300-3 5.400-3 8.700 0s5.400 3 8.700 0 5.400-3 8.600 0M3 24c3.300-3 5.400-3 8.700 0s5.400 3 8.700 0 5.400-3 8.600 0" />
  ),
  two: (
    <path d="M2.500 24c4 0 4-12 9-12 3.500 0 4.500 2.800 4 5M15 24c4 0 4.500-12 9.500-12 3.500 0 5 2.800 4.500 5M10 24h19" />
  ),
  pond: (
    <path d="M16 4.500c2.800 3.600 4.200 5.700 4.200 7.700a4.200 4.200 0 0 1-8.400 0c0-2 1.400-4.100 4.200-7.700zM8 18.500c-2.800.9-4.500 2.200-4.500 3.700 0 3 5.600 5.300 12.500 5.300s12.500-2.300 12.500-5.300c0-1.500-1.700-2.800-4.500-3.700" />
  ),
  bridge: (
    <path d="M3 13c8-5.500 18-5.500 26 0M3 13v12M29 13v12M3 18.500h5.500c1-3.500 4-5.500 7.500-5.500s6.500 2 7.500 5.500H29" />
  ),
  basket: (
    <path d="M4 14h24l-2.500 12h-19zM9 14c0-5 3-8.500 7-8.500s7 3.500 7 8.500M12 18.500v3.500M16 18.500v3.500M20 18.500v3.500" />
  ),
  earth: (
    <path d="M3 26c4.500-.5 6-11 13-11s8.500 10.500 13 11zM12 21h.1M17 19h.1M19.500 23h.1" />
  ),
  // Off and away.
  out: <path d="M14 6H5.5v20H14M12.5 16h15M21.5 10l6 6-6 6" />,
} satisfies Record<string, ReactNode>;
export type MarkId = keyof typeof MARKS;

export const ToolIcon = ({
  tool,
  toy,
  className,
}: IconProps & { tool: Tool; toy: ToyId }) => (
  <Line className={className}>{tool === "toy" ? TOYS[toy] : TOOLS[tool]}</Line>
);
export const ToyIcon = ({ id, className }: IconProps & { id: ToyId }) => (
  <Line className={className}>{TOYS[id]}</Line>
);
export const GoalIcon = ({
  drawn,
  className,
}: IconProps & { drawn: Goal["drawn"] }) => (
  <Line className={className}>{GOALS[drawn]}</Line>
);
export const BoonIcon = ({ id, className }: IconProps & { id: BoonId }) => (
  <Line className={className}>{BOONS[id]}</Line>
);
export const LineIcon = ({ is, className }: IconProps & { is: MarkId }) => (
  <Line className={className}>{MARKS[is]}</Line>
);
export const FindIcon = ({ id, className }: IconProps & { id: FindId }) => (
  <Line className={className}>{FINDS[id]}</Line>
);

/** Somebody: small, so it is filled and not drawn in lines. */
export const PersonIcon = ({ className = "size-4" }: IconProps) => (
  <svg
    viewBox="0 0 32 32"
    aria-hidden="true"
    fill="currentColor"
    className={className}
  >
    <circle cx="16" cy="9.5" r="6" />
    <path d="M5 29c0-7.500 4.500-11.500 11-11.500S27 21.500 27 29z" />
  </svg>
);

/** One of a dare's three drops: water in it, or only its outline. */
export function DropIcon({
  isFull,
  className = "size-6",
}: IconProps & { isFull: boolean }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      fill={isFull ? "#7cc4dc" : "none"}
      stroke={isFull ? "#7cc4dc" : "currentColor"}
      strokeWidth="2"
      strokeLinejoin="round"
      className={`${className} ${isFull ? "" : "opacity-55"}`}
    >
      {MARKS.drop}
    </svg>
  );
}
