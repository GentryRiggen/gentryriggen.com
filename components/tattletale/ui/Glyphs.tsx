import type { Marks } from "@/lib/tattletale/story";

/** The game's few drawings in line: the three marks, a kettle, spectacles. */

interface GlyphProps {
  className?: string;
}

const line = {
  viewBox: "0 0 32 32",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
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
      <circle cx="16" cy="11" r="8" />
      <path d="M16 6.5V11l3 2M11 18.5V29h10V18.5M16 22v3.5" />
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

export function KettleGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M8 26c-2.5-7 0-13 7-13s9.5 6 7 13ZM22 18l6-4M10 13.5C10 6 21 6 21 13.5M15 13v-1.5" />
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

/** You: the bobble hat. */
export function HatGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <circle cx="16" cy="6.5" r="3" />
      <path d="M6.5 21.5c-.6-7 3.2-12 9.500-12s10.100 5 9.500 12" />
      <path d="M5 21.500h22v5H5ZM12 21.700v4.600M20 21.700v4.600" />
    </svg>
  );
}

/** Look about: an open eye. */
export function LookGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M3 16c4-6.500 8.500-9 13-9s9 2.500 13 9c-4 6.500-8.500 9-13 9S7 22.500 3 16Z" />
      <circle cx="16" cy="16" r="4" />
    </svg>
  );
}

/** Pick it up. */
export function HandGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M10.500 17V8.200a2 2 0 0 1 4 0V15M14.500 14.500V5.700a2 2 0 0 1 4 0v8.800M18.500 15V7.700a2 2 0 0 1 4 0V19c0 5.500-3 9-7.300 9-3.700 0-5.400-1.700-7.300-5l-3.200-5.700a1.900 1.900 0 0 1 3.200-2L10.500 18.500" />
    </svg>
  );
}

/** Put it down. */
export function PutGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M16 4v14M10.500 13l5.500 5.500 5.500-5.500M5 22v5h22v-5" />
    </svg>
  );
}

/** One finger on the lips. */
export function ShhGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M5 20.500c3.500-4 7-5 11-3 4-2 7.500-1 11 3-3.500 4.300-7 6-11 6s-7.500-1.700-11-6Z" />
      <path d="M13.800 23V6.200a2.200 2.200 0 0 1 4.400 0V23" fill="#1b2036" />
    </svg>
  );
}

/** Out you come. */
export function HopGlyph({ className }: GlyphProps) {
  return (
    <svg {...line} className={className}>
      <path d="M4 27h24M8 22c1-8 7-13 14-12M17 5.500l5.500 4.500-4 6" />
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
