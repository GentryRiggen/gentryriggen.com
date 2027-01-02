import type { Marks } from "@/lib/tattletale/story";

/**
 * The game's few drawings in line: the three marks, a kettle, spectacles. One
 * pen for all of them, with a little lamplight laid in where it helps.
 */

interface GlyphProps {
  className?: string;
}

const line = {
  viewBox: "0 0 32 32",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.1,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

/** Her eyes, shut: never found. */
export function NeverGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M3 13c2.5 4.5 8.5 4.5 11 0M18 13c2.5 4.5 8.5 4.5 11 0" />
      <path d="M5 17l-1.5 2.6M8.5 18.2v3M12 17l1.5 2.6M20 17l-1.5 2.6M23.5 18.2v3M27 17l1.5 2.6" />
    </svg>
  );
}

/** What she thought, crossed out: fooled. */
export function FooledGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M9 22a5.5 5.5 0 0 1-1-10.9A7 7 0 0 1 21 8.5a6.5 6.5 0 0 1 2.5 13.3Z" />
      <path d="M12.5 12.5l6 6M18.5 12.5l-6 6" />
      <path d="M8.5 26.5h.01M5.5 29h.01" strokeWidth={3} />
    </svg>
  );
}

/** The clock: home free. */
export function HomeGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <circle cx="16" cy="16.5" r="10" />
      <path d="M16 11v5.500l3.8 2.300M9.5 25.500L7.5 28.500M22.5 25.500l2 3M12.8 3.500h6.400M16 3.500v2.5" />
    </svg>
  );
}

/** All of it, cut open: three floors, and a room on every side. */
export function WholeGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M4 13.5L16 4l12 9.5M6.500 12v16h19V12" />
      <path d="M6.500 20h19M6.500 13.200h19M14 13.200V20M19 20v8" />
    </svg>
  );
}

/** Two arrows, as on anything that plays. */
export function FastGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M5 8l9 8-9 8zM17 8l9 8-9 8z" fill="currentColor" />
    </svg>
  );
}

/** The kettle: the end of the evening. */
export function KettleGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M6.5 26.5h15.5l-2.2-11.5H8.700Z" />
      <path d="M21.2 21.500c3.3-.2 3.3-5 7.3-6.500M10 15c0-1.8 1.7-3 4.2-3s4.3 1.2 4.3 3M8 11.500C8 4.5 20.5 4.5 20.5 11.500M14.2 12v-.4" />
    </svg>
  );
}

/** Gran, when she is out of the picture. */
export function GlassesGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <circle cx="9.5" cy="17" r="5.5" />
      <circle cx="22.5" cy="17" r="5.5" />
      <path d="M15 16c.7-.8 1.3-.8 2 0M4 15.5L2 13M28 15.5l2-2.5" />
    </svg>
  );
}

/** A door that stands open, and a look in through it. */
export function DoorwayGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M8 28V4h16v24M4 28h24M8 4l8 4v23.500L8 28" />
      <path d="M13 17v2.500" />
    </svg>
  );
}

/** You: the red bobble hat, in its own colours wherever it is. */
export function HatGlyph({ className }: GlyphProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={`group/hat ${className ?? ""}`}
    >
      <path
        d="M5.6 22.500C5 14 9.5 9.5 16 9.500s11 4.5 10.4 13Z"
        className="fill-[#d1432f] group-data-[gone=true]/hat:fill-none group-data-[gone=true]/hat:stroke-current group-data-[gone=true]/hat:stroke-[1.8]"
      />
      <path
        d="M11.8 21c-.3-4.6.6-8 2.4-10.600M20.2 21c.3-4.6-.6-8-2.4-10.6"
        fill="none"
        stroke="#9c2b22"
        strokeWidth="1.3"
        strokeLinecap="round"
        className="group-data-[gone=true]/hat:hidden"
      />
      <rect
        x="4"
        y="20.5"
        width="24"
        height="6.6"
        rx="3.3"
        className="fill-[#fbf0d9] group-data-[gone=true]/hat:fill-none group-data-[gone=true]/hat:stroke-current group-data-[gone=true]/hat:stroke-[1.8]"
      />
      <circle
        cx="16"
        cy="6.8"
        r="4"
        className="fill-[#fbf0d9] group-data-[gone=true]/hat:fill-none group-data-[gone=true]/hat:stroke-current group-data-[gone=true]/hat:stroke-[1.8]"
      />
    </svg>
  );
}

/** Look about: an open eye. */
export function LookGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M3 17c4-6.3 8.5-9 13-9s9 2.7 13 9c-4 5.7-8.5 8-13 8S7 22.7 3 17Z" />
      <circle cx="16" cy="16.5" r="4.6" fill="currentColor" stroke="none" />
      <circle cx="17.7" cy="14.8" r="1.4" fill="#1b2036" stroke="none" />
    </svg>
  );
}

/** Hide: somebody looking over the edge of something. */
export function PeekGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M8.5 23V16c0-5 3-8.5 7.5-8.500s7.5 3.5 7.5 8.500v7" />
      <path
        d="M8.2 14.500C8.2 9.5 11.5 7 16 7s7.8 2.5 7.8 7.500Z"
        fill="currentColor"
      />
      <circle cx="16" cy="5" r="2" fill="currentColor" stroke="none" />
      <path d="M13 18.700v.8M19 18.700v.8" strokeWidth={3} />
      <path d="M1.5 23.500h29" />
      <path d="M4 23v3.500M6.5 23v3.500M25.5 23v3.500M28 23v3.5" />
    </svg>
  );
}

/** Pick it up. */
export function HandGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M10.5 17V8.200a2 2 0 0 1 4 0V15M14.5 14.500V5.700a2 2 0 0 1 4 0v8.800M18.5 15V7.700a2 2 0 0 1 4 0V19c0 5.5-3 9-7.3 9-3.7 0-5.4-1.7-7.3-5l-3.2-5.700a1.9 1.9 0 0 1 3.2-2L10.5 18.5" />
    </svg>
  );
}

/** Put it down. */
export function PutGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M16 4v14M10.5 13l5.5 5.5 5.5-5.500M5 25.500h22" />
    </svg>
  );
}

/** Out you come. */
export function HopGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M4.5 26.500h9M18.5 26.500h9M9 20.500C9 12 15 7.5 23.5 9.500M18.8 4.500l5 5.2-5.6 4.2" />
    </svg>
  );
}

/** The way out: a door left open, and an arrow through it. */
export function DoorGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M12.5 11V9.500C12.5 6 15.5 4 19.5 4s7 2 7 5.500V27.500h-14V23" />
      <path d="M21 17H4.500M9.5 12l-5 5 5 5" />
    </svg>
  );
}

/** One step that way. */
export function StepGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M19 8l-8 8 8 8" strokeWidth={2.6} />
    </svg>
  );
}

export const MARKS: readonly {
  id: keyof Marks;
  name: string;
  Glyph: (p: GlyphProps) => React.ReactNode;
}[] = [
  { id: "never", name: "Never found", Glyph: NeverGlyph },
  { id: "fooled", name: "Fooled her", Glyph: FooledGlyph },
  { id: "home", name: "Home free", Glyph: HomeGlyph },
];
