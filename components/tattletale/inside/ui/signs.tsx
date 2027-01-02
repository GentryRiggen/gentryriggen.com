/** The inside game's own drawings, by the same pen as ui/Glyphs.tsx. */

interface SignProps {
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

/** Her camera, with the flash up. */
export function CameraSign({ className }: SignProps) {
  return (
    <svg {...line} className={className}>
      <path d="M4 12.500h5l2.500-4h9l2.500 4h5v14H4Z" />
      <circle cx="16" cy="19" r="4.800" />
      <circle cx="16" cy="19" r="1.600" fill="currentColor" stroke="none" />
      <path d="M25.500 4.500v-2M28.500 6l1.700-1.300M22.500 6l-1.700-1.300" />
    </svg>
  );
}

/** Her spectacles: what she would see. */
export function PeekSign({ className }: SignProps) {
  return (
    <svg {...line} className={className}>
      <circle cx="9" cy="18" r="5.500" />
      <circle cx="23" cy="18" r="5.500" />
      <path d="M14.500 17c1-1 2-1 3 0M3.700 16.500L6 9.500M28.300 16.500L26 9.500" />
      <circle cx="10" cy="18" r="1.800" fill="currentColor" stroke="none" />
      <circle cx="24" cy="18" r="1.800" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** An album with a picture stuck in it. */
export function AlbumSign({ className }: SignProps) {
  return (
    <svg {...line} className={className}>
      <path d="M6 5h18a2 2 0 0 1 2 2v20H8a2 2 0 0 1-2-2Z" />
      <path d="M10.500 5v22M14.500 10.500h7.500v7h-7.500ZM14.500 22h7.500" />
    </svg>
  );
}

/** A noise, on purpose. */
export function NoiseSign({ className }: SignProps) {
  return (
    <svg {...line} className={className}>
      <path d="M5 13v7h4l7 5.500v-18L9 13ZM20.500 12.500c1.800 2.300 1.800 5.700 0 8M24.500 9c3.500 4.300 3.500 10.700 0 15" />
    </svg>
  );
}

/** The house with its front off: seen from outside. */
export function HouseSign({ className }: SignProps) {
  return (
    <svg {...line} className={className}>
      <path d="M4 14.500L16 5l12 9.500M7 12.500V27h18V12.500M7 19.500h18M16 12.500V27" />
    </svg>
  );
}

/** An eye: through your own. */
export function EyeSign({ className }: SignProps) {
  return (
    <svg {...line} className={className}>
      <path d="M3 16.500C7 10 11.500 7.500 16 7.500s9 2.500 13 9c-4 6.500-8.500 9-13 9s-9-2.500-13-9Z" />
      <circle cx="16" cy="16.500" r="4.500" />
      <circle cx="16" cy="16.500" r="1.600" fill="currentColor" stroke="none" />
    </svg>
  );
}
