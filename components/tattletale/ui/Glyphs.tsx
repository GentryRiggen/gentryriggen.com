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

export const MARKS: readonly {
  id: keyof Marks;
  name: string;
  Glyph: (p: GlyphProps) => React.ReactNode;
}[] = [
  { id: "never", name: "Never found", Glyph: NeverGlyph },
  { id: "fooled", name: "Fooled her", Glyph: FooledGlyph },
  { id: "home", name: "Home free", Glyph: HomeGlyph },
];
