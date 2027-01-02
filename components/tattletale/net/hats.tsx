import type { PlayerId } from "@/lib/tattletale/net/types";

/** Who is who, when nobody has a name: a hat each. */
export const HATS: Readonly<
  Record<PlayerId, { name: string; wool: string; rib: string; color: string }>
> = {
  0: {
    name: "Red",
    wool: "fill-[#d8432f]",
    rib: "stroke-[#97281e]",
    color: "#d8432f",
  },
  1: {
    name: "Blue",
    wool: "fill-[#4a93e8]",
    rib: "stroke-[#245c9f]",
    color: "#4a93e8",
  },
  2: {
    name: "Yellow",
    wool: "fill-[#f0bb3a]",
    rib: "stroke-[#a87713]",
    color: "#f0bb3a",
  },
  3: {
    name: "Green",
    wool: "fill-[#55b06a]",
    rib: "stroke-[#2c7040]",
    color: "#55b06a",
  },
};

interface HatProps {
  player: PlayerId;
  className?: string;
  /** Only its outline: nobody is under it yet. */
  isEmpty?: boolean;
}

/** A bobble hat, in wool or in outline. */
export default function Hat({ player, className, isEmpty }: HatProps) {
  const { wool, rib } = HATS[player];
  const line = "fill-none stroke-[#fbf0d9]/55 stroke-[1.3]";
  const cream = isEmpty ? line : "fill-[#fbf0d9]";
  return (
    <svg
      viewBox="0 0 32 30"
      aria-hidden="true"
      strokeDasharray={isEmpty ? "2.4 2.6" : undefined}
      strokeLinecap="round"
      className={className}
    >
      <path
        d="M5.6 21.500C5 13 9.5 8.500 16 8.500s11 4.500 10.400 13Z"
        className={isEmpty ? line : wool}
      />
      {!isEmpty && (
        <path
          d="M11.800 20c-.3-4.600.6-8 2.400-10.600M20.200 20c.3-4.600-.6-8-2.400-10.600"
          className={`fill-none stroke-[1.3] ${rib}`}
        />
      )}
      <rect
        x="4"
        y="19.500"
        width="24"
        height="6.600"
        rx="3.300"
        className={cream}
      />
      <circle cx="16" cy="5.800" r="4" className={cream} />
    </svg>
  );
}
